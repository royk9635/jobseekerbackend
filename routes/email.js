const express = require('express');
const { google } = require('googleapis');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Recruiter = require('../models/Recruiter');
const UserSubscription = require('../models/UserSubscription');
const auth = require('../middleware/auth');
const checkEmailLimit = require('../middleware/checkEmailLimit');
const gmailConfig = require('../config/gmail');

const router = express.Router();

// Helper function to refresh Gmail tokens
const refreshGmailTokens = async (user) => {
  try {
    const oauth2Client = new google.auth.OAuth2(
      gmailConfig.clientId,
      gmailConfig.clientSecret,
      gmailConfig.redirectUri
    );

    oauth2Client.setCredentials(user.gmailTokens);

    // Refresh the token if needed
    const { credentials } = await oauth2Client.refreshAccessToken();
    
    // Update user tokens
    user.gmailTokens = credentials;
    await user.save();

    return oauth2Client;
  } catch (error) {
    console.error('Token refresh error:', error);
    throw new Error('Failed to refresh Gmail tokens');
  }
};

// Helper function to create email message
const createEmailMessage = (to, subject, body, attachments = []) => {
  const boundary = 'boundary_string';
  let message = [
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    '',
    body,
    ''
  ];

  // Add attachments if any
  attachments.forEach(attachment => {
    message.push(`--${boundary}`);
    message.push(`Content-Type: ${attachment.mimeType}; name="${attachment.filename}"`);
    message.push('Content-Transfer-Encoding: base64');
    message.push(`Content-Disposition: attachment; filename="${attachment.filename}"`);
    message.push('');
    message.push(attachment.data);
    message.push('');
  });

  message.push(`--${boundary}--`);

  return Buffer.from(message.join('\n')).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

// @route   POST /api/email/send
// @desc    Send email to a single recruiter
// @access  Private
router.post('/send', [
  auth,
  checkEmailLimit,
  body('to')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid recipient email'),
  body('subject')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Subject is required'),
  body('body')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Email body is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { to, subject, body, includeResume = false } = req.body;

    // Check if user has Gmail connected
    if (!req.user.gmailConnected || !req.user.gmailTokens) {
      return res.status(400).json({ message: 'Gmail account not connected' });
    }

    // Get OAuth2 client with refreshed tokens
    const oauth2Client = await refreshGmailTokens(req.user);
    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

    // Prepare attachments
    const attachments = [];
    if (includeResume && req.user.resume && req.user.resume.path) {
      const fs = require('fs');
      const path = require('path');
      
      if (fs.existsSync(req.user.resume.path)) {
        const fileData = fs.readFileSync(req.user.resume.path);
        const base64Data = fileData.toString('base64');
        
        attachments.push({
          filename: req.user.resume.originalName,
          mimeType: 'application/pdf', // You might want to detect this based on file extension
          data: base64Data
        });
      }
    }

    // Create and send email
    const rawMessage = createEmailMessage(to, subject, body, attachments);

    const result = await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: rawMessage
      }
    });

    // Update user's email history
    req.user.emailsSent.push({
      recipientEmail: to,
      subject,
      sentAt: new Date(),
      status: 'sent'
    });

    // Update subscription email count if user has active subscription
    if (req.subscription.userSubscription) {
      req.subscription.userSubscription.incrementEmailCount(1);
      await req.subscription.userSubscription.save();
    }

    // Update recruiter's last contacted info
    await Recruiter.findOneAndUpdate(
      { email: to },
      {
        $push: {
          lastContactedBy: {
            userId: req.user._id,
            contactedAt: new Date()
          }
        }
      }
    );

    await req.user.save();

    res.json({
      message: 'Email sent successfully',
      messageId: result.data.id
    });
  } catch (error) {
    console.error('Send email error:', error);
    
    // Log failed email attempt
    if (req.user && req.body.to) {
      req.user.emailsSent.push({
        recipientEmail: req.body.to,
        subject: req.body.subject || 'Failed to send',
        sentAt: new Date(),
        status: 'failed'
      });
      await req.user.save();
    }

    res.status(500).json({ message: 'Error sending email' });
  }
});

// @route   POST /api/email/send-bulk
// @desc    Send bulk emails to multiple recruiters
// @access  Private
router.post('/send-bulk', [
  auth,
  checkEmailLimit,
  body('subject')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Subject is required'),
  body('body')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Email body is required'),
  body('domains')
    .isArray()
    .withMessage('Domains must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { subject, body, domains, includeResume = false, maxEmails = 50 } = req.body;

    // Check if user has Gmail connected
    if (!req.user.gmailConnected || !req.user.gmailTokens) {
      return res.status(400).json({ message: 'Gmail account not connected' });
    }

    // Get recruiters based on domain preferences
    let query = { isActive: true };
    if (domains.length > 0 && !domains.includes('all')) {
      query.domain = { $in: domains };
    }

    // Get recruiters that haven't been contacted recently by this user
    const recruiters = await Recruiter.find(query)
      .limit(maxEmails)
      .lean();

    if (recruiters.length === 0) {
      return res.status(400).json({ message: 'No recruiters found for the selected domains' });
    }

    // Get OAuth2 client with refreshed tokens
    const oauth2Client = await refreshGmailTokens(req.user);
    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

    // Prepare attachments
    const attachments = [];
    if (includeResume && req.user.resume && req.user.resume.path) {
      const fs = require('fs');
      
      if (fs.existsSync(req.user.resume.path)) {
        const fileData = fs.readFileSync(req.user.resume.path);
        const base64Data = fileData.toString('base64');
        
        attachments.push({
          filename: req.user.resume.originalName,
          mimeType: 'application/pdf',
          data: base64Data
        });
      }
    }

    const results = {
      successful: [],
      failed: [],
      total: recruiters.length
    };

    // Send emails with delay to avoid rate limiting
    for (let i = 0; i < recruiters.length; i++) {
      const recruiter = recruiters[i];
      
      try {
        // Personalize email body with company name
        const personalizedBody = body.replace(/\{companyName\}/g, recruiter.companyName || 'your company');
        
        const rawMessage = createEmailMessage(recruiter.email, subject, personalizedBody, attachments);

        await gmail.users.messages.send({
          userId: 'me',
          requestBody: {
            raw: rawMessage
          }
        });

        results.successful.push({
          email: recruiter.email,
          companyName: recruiter.companyName
        });

        // Update user's email history
        req.user.emailsSent.push({
          recipientEmail: recruiter.email,
          subject,
          sentAt: new Date(),
          status: 'sent'
        });

        // Update recruiter's last contacted info
        await Recruiter.findByIdAndUpdate(recruiter._id, {
          $push: {
            lastContactedBy: {
              userId: req.user._id,
              contactedAt: new Date()
            }
          }
        });

        // Add delay between emails (1 second)
        if (i < recruiters.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }

      } catch (error) {
        console.error(`Failed to send email to ${recruiter.email}:`, error);
        
        results.failed.push({
          email: recruiter.email,
          companyName: recruiter.companyName,
          error: error.message
        });

        // Log failed email attempt
        req.user.emailsSent.push({
          recipientEmail: recruiter.email,
          subject,
          sentAt: new Date(),
          status: 'failed'
        });
      }
    }

    // Update subscription email count if user has active subscription
    if (req.subscription.userSubscription && results.successful.length > 0) {
      req.subscription.userSubscription.incrementEmailCount(results.successful.length);
      await req.subscription.userSubscription.save();
    }

    await req.user.save();

    res.json({
      message: 'Bulk email sending completed',
      results,
      emailsUsed: results.successful.length,
      remainingEmails: Math.max(0, req.subscription.remainingEmails - results.successful.length)
    });
  } catch (error) {
    console.error('Send bulk email error:', error);
    res.status(500).json({ message: 'Error sending bulk emails' });
  }
});

// @route   GET /api/email/templates
// @desc    Get email templates
// @access  Private
router.get('/templates', auth, async (req, res) => {
  try {
    const templates = [
      {
        id: 'job_inquiry',
        name: 'Job Inquiry',
        subject: 'Experienced Professional Seeking Opportunities at {companyName}',
        body: `Dear Hiring Manager,

I hope this email finds you well. I am writing to express my interest in potential opportunities at {companyName}.

With my background and experience, I believe I would be a valuable addition to your team. I have attached my resume for your review and would welcome the opportunity to discuss how my skills align with your current needs.

I would appreciate the chance to learn more about any suitable openings you may have, and I am available for a conversation at your convenience.

Thank you for your time and consideration.

Best regards,
${req.user.name}`
      },
      {
        id: 'follow_up',
        name: 'Follow Up',
        subject: 'Following Up on My Application - {companyName}',
        body: `Dear Hiring Manager,

I hope you're doing well. I wanted to follow up on my previous application and reiterate my strong interest in joining {companyName}.

I remain very enthusiastic about the possibility of contributing to your team and would welcome any updates you might have regarding suitable positions.

Please let me know if you need any additional information from my end.

Thank you for your continued consideration.

Best regards,
${req.user.name}`
      }
    ];

    res.json({ templates });
  } catch (error) {
    console.error('Get templates error:', error);
    res.status(500).json({ message: 'Error fetching templates' });
  }
});

module.exports = router;
