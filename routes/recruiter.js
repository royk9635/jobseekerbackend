const express = require('express');
const { body, validationResult } = require('express-validator');
const Recruiter = require('../models/Recruiter');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/recruiters
// @desc    Get recruiters with filtering options
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { domain, page = 1, limit = 20, search } = req.query;
    const skip = (page - 1) * limit;

    // Build query
    let query = { isActive: true };
    
    if (domain && domain !== 'all') {
      query.domain = domain;
    }

    if (search) {
      query.$or = [
        { email: { $regex: search, $options: 'i' } },
        { companyName: { $regex: search, $options: 'i' } },
        { recruiterName: { $regex: search, $options: 'i' } }
      ];
    }

    const recruiters = await Recruiter.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Recruiter.countDocuments(query);

    res.json({
      recruiters,
      totalRecruiters: total,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Get recruiters error:', error);
    res.status(500).json({ message: 'Error fetching recruiters' });
  }
});

// @route   GET /api/recruiters/domains
// @desc    Get available domains with counts
// @access  Private
router.get('/domains', auth, async (req, res) => {
  try {
    const domains = await Recruiter.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$domain', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({ domains });
  } catch (error) {
    console.error('Get domains error:', error);
    res.status(500).json({ message: 'Error fetching domains' });
  }
});

// @route   POST /api/recruiters
// @desc    Add new recruiter (Admin functionality)
// @access  Private
router.post('/', [
  auth,
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('companyName')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Company name must be at least 2 characters long'),
  body('domain')
    .isIn(['technology', 'finance', 'healthcare', 'education', 'marketing', 'sales', 'hr', 'consulting', 'manufacturing', 'retail', 'other'])
    .withMessage('Please provide a valid domain')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, companyName, recruiterName, domain, location, companySize } = req.body;

    // Check if recruiter already exists
    const existingRecruiter = await Recruiter.findOne({ email });
    if (existingRecruiter) {
      return res.status(400).json({ message: 'Recruiter with this email already exists' });
    }

    const recruiter = new Recruiter({
      email,
      companyName,
      recruiterName,
      domain,
      location,
      companySize
    });

    await recruiter.save();

    res.status(201).json({
      message: 'Recruiter added successfully',
      recruiter
    });
  } catch (error) {
    console.error('Add recruiter error:', error);
    res.status(500).json({ message: 'Error adding recruiter' });
  }
});

// @route   POST /api/recruiters/bulk
// @desc    Add multiple recruiters
// @access  Private
router.post('/bulk', auth, async (req, res) => {
  try {
    const { recruiters } = req.body;

    if (!Array.isArray(recruiters) || recruiters.length === 0) {
      return res.status(400).json({ message: 'Please provide an array of recruiters' });
    }

    const results = {
      successful: [],
      failed: [],
      duplicates: []
    };

    for (const recruiterData of recruiters) {
      try {
        // Check if recruiter already exists
        const existingRecruiter = await Recruiter.findOne({ email: recruiterData.email });
        if (existingRecruiter) {
          results.duplicates.push({
            email: recruiterData.email,
            reason: 'Email already exists'
          });
          continue;
        }

        const recruiter = new Recruiter(recruiterData);
        await recruiter.save();
        results.successful.push(recruiter);
      } catch (error) {
        results.failed.push({
          email: recruiterData.email,
          reason: error.message
        });
      }
    }

    res.json({
      message: 'Bulk upload completed',
      results
    });
  } catch (error) {
    console.error('Bulk add recruiters error:', error);
    res.status(500).json({ message: 'Error processing bulk upload' });
  }
});

// @route   PUT /api/recruiters/:id
// @desc    Update recruiter
// @access  Private
router.put('/:id', [
  auth,
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('companyName')
    .optional()
    .trim()
    .isLength({ min: 2 })
    .withMessage('Company name must be at least 2 characters long'),
  body('domain')
    .optional()
    .isIn(['technology', 'finance', 'healthcare', 'education', 'marketing', 'sales', 'hr', 'consulting', 'manufacturing', 'retail', 'other'])
    .withMessage('Please provide a valid domain')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const recruiter = await Recruiter.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!recruiter) {
      return res.status(404).json({ message: 'Recruiter not found' });
    }

    res.json({
      message: 'Recruiter updated successfully',
      recruiter
    });
  } catch (error) {
    console.error('Update recruiter error:', error);
    res.status(500).json({ message: 'Error updating recruiter' });
  }
});

// @route   DELETE /api/recruiters/:id
// @desc    Delete recruiter (soft delete)
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const recruiter = await Recruiter.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!recruiter) {
      return res.status(404).json({ message: 'Recruiter not found' });
    }

    res.json({ message: 'Recruiter deleted successfully' });
  } catch (error) {
    console.error('Delete recruiter error:', error);
    res.status(500).json({ message: 'Error deleting recruiter' });
  }
});

module.exports = router;
