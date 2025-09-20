const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb+srv://royk9635_db_user:CbuX14idQqmTKWNo@cluster0.hpyr93l.mongodb.net/jobseeker?retryWrites=true&w=majority&appName=Cluster0';
    
    const conn = await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
    });

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('Database connection error:', error.message);
    console.error('Please check:');
    console.error('1. Your IP address is whitelisted in MongoDB Atlas');
    console.error('2. Your network connection is stable');
    console.error('3. MongoDB Atlas cluster is running');
    
    // Don't exit the process, just log the error and continue
    // This allows the server to run even without database connection
    console.log('Server will continue running without database connection...');
  }
};

module.exports = connectDB;
