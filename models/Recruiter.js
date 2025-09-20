const mongoose = require('mongoose');

const recruiterSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true
  },
  companyName: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true
  },
  recruiterName: {
    type: String,
    trim: true
  },
  domain: {
    type: String,
    required: [true, 'Domain is required'],
    enum: ['technology', 'finance', 'healthcare', 'education', 'marketing', 'sales', 'hr', 'consulting', 'manufacturing', 'retail', 'other']
  },
  location: {
    type: String,
    trim: true
  },
  companySize: {
    type: String,
    enum: ['startup', 'small', 'medium', 'large', 'enterprise']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastContactedBy: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    contactedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

// Index for efficient domain-based queries
recruiterSchema.index({ domain: 1, isActive: 1 });

module.exports = mongoose.model('Recruiter', recruiterSchema);
