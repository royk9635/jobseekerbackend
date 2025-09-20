const UserSubscription = require('../models/UserSubscription');
const Subscription = require('../models/Subscription');

const checkEmailLimit = async (req, res, next) => {
  try {
    const userId = req.user._id;
    
    // Get user's current subscription
    const userSubscription = await UserSubscription.findOne({
      userId,
      status: 'active'
    }).populate('subscriptionId');

    let dailyLimit = 5; // Free plan default
    let dailyUsed = 0;

    if (userSubscription && userSubscription.isActive()) {
      // User has an active subscription
      userSubscription.resetDailyEmails();
      await userSubscription.save();
      
      dailyLimit = userSubscription.subscriptionId.dailyEmailLimit;
      dailyUsed = userSubscription.dailyEmailsUsed;
    } else {
      // Free plan user - check daily emails from user's emailsSent array
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      dailyUsed = req.user.emailsSent?.filter(email => 
        new Date(email.sentAt) >= today && email.status === 'sent'
      ).length || 0;
    }

    const remainingEmails = Math.max(0, dailyLimit - dailyUsed);
    
    // Check if user can send emails
    if (remainingEmails <= 0) {
      return res.status(429).json({
        message: 'Daily email limit reached',
        error: 'EMAIL_LIMIT_EXCEEDED',
        dailyLimit,
        dailyUsed,
        remainingEmails: 0,
        upgradeRequired: !userSubscription || userSubscription.subscriptionId.name === 'Free'
      });
    }

    // For bulk emails, check if the requested count exceeds limit
    const emailCount = req.body.maxEmails || req.body.emailCount || 1;
    if (emailCount > remainingEmails) {
      return res.status(429).json({
        message: `Cannot send ${emailCount} emails. Only ${remainingEmails} emails remaining today.`,
        error: 'EMAIL_LIMIT_EXCEEDED',
        dailyLimit,
        dailyUsed,
        remainingEmails,
        requestedCount: emailCount,
        upgradeRequired: !userSubscription || userSubscription.subscriptionId.name === 'Free'
      });
    }

    // Attach subscription info to request for use in email routes
    req.subscription = {
      userSubscription,
      dailyLimit,
      dailyUsed,
      remainingEmails
    };

    next();
  } catch (error) {
    console.error('Check email limit error:', error);
    res.status(500).json({ message: 'Error checking email limits' });
  }
};

module.exports = checkEmailLimit;
