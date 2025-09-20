const express = require('express');
const { body, validationResult } = require('express-validator');
const Subscription = require('../models/Subscription');
const UserSubscription = require('../models/UserSubscription');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/subscriptions/plans
// @desc    Get all subscription plans
// @access  Public
router.get('/plans', async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ isActive: true }).sort({ price: 1 });
    res.json({ subscriptions });
  } catch (error) {
    console.error('Get subscription plans error:', error);
    res.status(500).json({ message: 'Error fetching subscription plans' });
  }
});

// @route   GET /api/subscriptions/current
// @desc    Get user's current subscription
// @access  Private
router.get('/current', auth, async (req, res) => {
  try {
    const userSubscription = await UserSubscription.findOne({
      userId: req.user._id,
      status: 'active'
    }).populate('subscriptionId');

    if (!userSubscription) {
      // Return free plan details
      const freePlan = await Subscription.findOne({ name: 'Free' });
      return res.json({
        subscription: null,
        plan: freePlan,
        dailyEmailsUsed: 0,
        dailyEmailLimit: freePlan?.dailyEmailLimit || 5,
        isActive: true,
        remainingEmails: freePlan?.dailyEmailLimit || 5
      });
    }

    // Reset daily emails if needed
    userSubscription.resetDailyEmails();
    await userSubscription.save();

    const remainingEmails = Math.max(0, userSubscription.subscriptionId.dailyEmailLimit - userSubscription.dailyEmailsUsed);

    res.json({
      subscription: userSubscription,
      plan: userSubscription.subscriptionId,
      dailyEmailsUsed: userSubscription.dailyEmailsUsed,
      dailyEmailLimit: userSubscription.subscriptionId.dailyEmailLimit,
      isActive: userSubscription.isActive(),
      remainingEmails,
      endDate: userSubscription.endDate
    });
  } catch (error) {
    console.error('Get current subscription error:', error);
    res.status(500).json({ message: 'Error fetching subscription' });
  }
});

// @route   POST /api/subscriptions/subscribe
// @desc    Subscribe to a plan
// @access  Private
router.post('/subscribe', [
  auth,
  body('subscriptionId').isMongoId().withMessage('Valid subscription ID required'),
  body('paymentId').optional().isString().withMessage('Payment ID must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { subscriptionId, paymentId } = req.body;

    // Get the subscription plan
    const subscription = await Subscription.findById(subscriptionId);
    if (!subscription) {
      return res.status(404).json({ message: 'Subscription plan not found' });
    }

    // Check if user already has an active subscription
    const existingSubscription = await UserSubscription.findOne({
      userId: req.user._id,
      status: 'active'
    });

    if (existingSubscription) {
      // Cancel existing subscription
      existingSubscription.status = 'cancelled';
      await existingSubscription.save();
    }

    // Calculate end date
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + subscription.duration);

    // Create new subscription
    const userSubscription = new UserSubscription({
      userId: req.user._id,
      subscriptionId: subscription._id,
      startDate,
      endDate,
      paymentId,
      paymentStatus: subscription.price === 0 ? 'completed' : 'completed', // Assume payment completed for now
      status: 'active'
    });

    await userSubscription.save();

    // Update user's current subscription
    req.user.currentSubscription = userSubscription._id;
    await req.user.save();

    await userSubscription.populate('subscriptionId');

    res.status(201).json({
      message: 'Subscription activated successfully',
      subscription: userSubscription
    });
  } catch (error) {
    console.error('Subscribe error:', error);
    res.status(500).json({ message: 'Error creating subscription' });
  }
});

// @route   POST /api/subscriptions/cancel
// @desc    Cancel current subscription
// @access  Private
router.post('/cancel', auth, async (req, res) => {
  try {
    const userSubscription = await UserSubscription.findOne({
      userId: req.user._id,
      status: 'active'
    });

    if (!userSubscription) {
      return res.status(404).json({ message: 'No active subscription found' });
    }

    userSubscription.status = 'cancelled';
    userSubscription.autoRenew = false;
    await userSubscription.save();

    // Update user's current subscription
    req.user.currentSubscription = null;
    await req.user.save();

    res.json({ message: 'Subscription cancelled successfully' });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ message: 'Error cancelling subscription' });
  }
});

// @route   GET /api/subscriptions/history
// @desc    Get user's subscription history
// @access  Private
router.get('/history', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const subscriptions = await UserSubscription.find({ userId: req.user._id })
      .populate('subscriptionId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await UserSubscription.countDocuments({ userId: req.user._id });

    res.json({
      subscriptions,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalSubscriptions: total
    });
  } catch (error) {
    console.error('Get subscription history error:', error);
    res.status(500).json({ message: 'Error fetching subscription history' });
  }
});

// @route   GET /api/subscriptions/usage
// @desc    Get user's email usage statistics
// @access  Private
router.get('/usage', auth, async (req, res) => {
  try {
    const userSubscription = await UserSubscription.findOne({
      userId: req.user._id,
      status: 'active'
    }).populate('subscriptionId');

    let dailyLimit = 5; // Free plan default
    let dailyUsed = 0;
    let totalSent = req.user.emailsSent?.length || 0;

    if (userSubscription) {
      userSubscription.resetDailyEmails();
      await userSubscription.save();
      
      dailyLimit = userSubscription.subscriptionId.dailyEmailLimit;
      dailyUsed = userSubscription.dailyEmailsUsed;
      totalSent = userSubscription.totalEmailsSent;
    } else {
      // Calculate daily usage for free users
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      dailyUsed = req.user.emailsSent?.filter(email => 
        new Date(email.sentAt) >= today && email.status === 'sent'
      ).length || 0;
    }

    const remainingEmails = Math.max(0, dailyLimit - dailyUsed);
    const usagePercentage = dailyLimit > 0 ? Math.round((dailyUsed / dailyLimit) * 100) : 0;

    res.json({
      dailyLimit,
      dailyUsed,
      remainingEmails,
      totalSent,
      usagePercentage,
      canSendMore: remainingEmails > 0
    });
  } catch (error) {
    console.error('Get usage statistics error:', error);
    res.status(500).json({ message: 'Error fetching usage statistics' });
  }
});

module.exports = router;
