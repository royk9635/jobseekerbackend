const mongoose = require('mongoose');

const checkDB = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ 
      message: 'Database connection not available. Please whitelist your IP address in MongoDB Atlas.',
      error: 'DATABASE_NOT_CONNECTED',
      instructions: {
        currentIP: '223.184.143.205',
        steps: [
          '1. Go to https://cloud.mongodb.com/',
          '2. Navigate to Network Access',
          '3. Click "Add IP Address"',
          '4. Add your current IP: 223.184.143.205',
          '5. Wait for the changes to take effect (1-2 minutes)'
        ]
      }
    });
  }
  next();
};

module.exports = checkDB;
