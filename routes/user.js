const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { google } = require('googleapis');
const gmailConfig = require('../config/gmail');

const router = express.Router();

// Configure multer for resume uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads/resumes');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${req.user._id}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only PDF, DOC, and DOCX files are allowed'));
    }
  }
});

// @route   POST /api/user/upload-resume
// @desc    Upload user resume
// @access  Private
router.post('/upload-resume', auth, upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Delete old resume if exists
    if (req.user.resume && req.user.resume.path) {
      const oldPath = req.user.resume.path;
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    // Update user with new resume info
    req.user.resume = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: req.file.path,
      uploadDate: new Date()
    };

    await req.user.save();

    res.json({
      message: 'Resume uploaded successfully',
      resume: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        uploadDate: req.user.resume.uploadDate
      }
    });
  } catch (error) {
    console.error('Resume upload error:', error);
    res.status(500).json({ message: 'Error uploading resume' });
  }
});

// @route   PUT /api/user/preferences
// @desc    Update user job domain preferences
// @access  Private
router.put('/preferences', [
  auth,
  body('jobDomainPreferences')
    .isArray()
    .withMessage('Job domain preferences must be an array')
    .custom((value) => {
      const validDomains = ['technology', 'finance', 'healthcare', 'education', 'marketing', 'sales', 'hr', 'consulting', 'manufacturing', 'retail', 'other'];
      return value.every(domain => validDomains.includes(domain));
    })
    .withMessage('Invalid job domain preference')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { jobDomainPreferences } = req.body;

    req.user.jobDomainPreferences = jobDomainPreferences;
    await req.user.save();

    res.json({
      message: 'Preferences updated successfully',
      jobDomainPreferences: req.user.jobDomainPreferences
    });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ message: 'Error updating preferences' });
  }
});

// @route   POST /api/user/connect-gmail
// @desc    Start Gmail OAuth process
// @access  Private
router.post('/connect-gmail', auth, async (req, res) => {
  try {
    const oauth2Client = new google.auth.OAuth2(
      gmailConfig.clientId,
      gmailConfig.clientSecret,
      gmailConfig.redirectUri
    );

    const scopes = [
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/userinfo.email'
    ];

    const url = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      state: req.user._id.toString(), // Pass user ID in state
    });

    res.json({ authUrl: url });
  } catch (error) {
    console.error('Gmail connect error:', error);
    res.status(500).json({ message: 'Error connecting to Gmail' });
  }
});

// @route   POST /api/user/gmail-callback
// @desc    Handle Gmail OAuth callback
// @access  Private
router.post('/gmail-callback', auth, async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ message: 'Authorization code is required' });
    }

    const oauth2Client = new google.auth.OAuth2(
      gmailConfig.clientId,
      gmailConfig.clientSecret,
      gmailConfig.redirectUri
    );

    const { tokens } = await oauth2Client.getToken(code);

    // Save tokens to user
    req.user.gmailTokens = tokens;
    req.user.gmailConnected = true;
    await req.user.save();

    res.json({ 
      message: 'Gmail connected successfully',
      gmailConnected: true 
    });
  } catch (error) {
    console.error('Gmail callback error:', error);
    res.status(500).json({ message: 'Error processing Gmail authorization' });
  }
});

// @route   POST /api/user/disconnect-gmail
// @desc    Disconnect Gmail account
// @access  Private
router.post('/disconnect-gmail', auth, async (req, res) => {
  try {
    req.user.gmailTokens = {};
    req.user.gmailConnected = false;
    await req.user.save();

    res.json({ 
      message: 'Gmail disconnected successfully',
      gmailConnected: false 
    });
  } catch (error) {
    console.error('Gmail disconnect error:', error);
    res.status(500).json({ message: 'Error disconnecting Gmail' });
  }
});

// @route   GET /api/user/email-history
// @desc    Get user's email sending history
// @access  Private
router.get('/email-history', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const user = await User.findById(req.user._id);
    const totalEmails = user.emailsSent.length;
    const emails = user.emailsSent
      .sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt))
      .slice(skip, skip + limit);

    res.json({
      emails,
      totalEmails,
      currentPage: page,
      totalPages: Math.ceil(totalEmails / limit)
    });
  } catch (error) {
    console.error('Email history error:', error);
    res.status(500).json({ message: 'Error fetching email history' });
  }
});

module.exports = router;
