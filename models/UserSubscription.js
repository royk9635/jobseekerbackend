const mongoose = require('mongoose');

const userSubscriptionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subscriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subscription',
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'cancelled', 'pending'],
    default: 'active'
  },
  startDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  endDate: {
    type: Date,
    required: true
  },
  paymentId: {
    type: String, // Payment gateway transaction ID
    sparse: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'completed'
  },
  autoRenew: {
    type: Boolean,
    default: false
  },
  dailyEmailsUsed: {
    type: Number,
    default: 0
  },
  lastResetDate: {
    type: Date,
    default: Date.now
  },
  totalEmailsSent: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for efficient queries
userSubscriptionSchema.index({ userId: 1, status: 1 });
userSubscriptionSchema.index({ endDate: 1, status: 1 });

// Method to check if subscription is active
userSubscriptionSchema.methods.isActive = function() {
  return this.status === 'active' && this.endDate > new Date();
};

// Method to reset daily email count
userSubscriptionSchema.methods.resetDailyEmails = function() {
  const today = new Date();
  const lastReset = new Date(this.lastResetDate);
  
  // Reset if it's a new day
  if (today.toDateString() !== lastReset.toDateString()) {
    this.dailyEmailsUsed = 0;
    this.lastResetDate = today;
    return true;
  }
  return false;
};

// Method to check if user can send more emails
userSubscriptionSchema.methods.canSendEmail = async function() {
  await this.populate('subscriptionId');
  this.resetDailyEmails();
  
  return this.isActive() && this.dailyEmailsUsed < this.subscriptionId.dailyEmailLimit;
};

// Method to increment email count
userSubscriptionSchema.methods.incrementEmailCount = function(count = 1) {
  this.dailyEmailsUsed += count;
  this.totalEmailsSent += count;
};

module.exports = mongoose.model('UserSubscription', userSubscriptionSchema);
