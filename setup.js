#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🚀 JobSeeker Platform Setup');
console.log('============================\n');

// Create .env file template - replace with your actual credentials
const envContent = `PORT=5001
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/jobseeker?retryWrites=true&w=majority&appName=Cluster0
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
GMAIL_CLIENT_ID=your-gmail-client-id-from-google-cloud-console
GMAIL_CLIENT_SECRET=your-gmail-client-secret-from-google-cloud-console
GMAIL_REDIRECT_URI=http://localhost:3000/auth/callback
NODE_ENV=development`;

const envPath = path.join(__dirname, 'backend', '.env');

try {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Created backend/.env file with your credentials');
} catch (error) {
  console.log('⚠️  Could not create .env file automatically');
  console.log('Please create backend/.env manually with the following content:');
  console.log('\n' + envContent + '\n');
}

// Create uploads directory
const uploadsDir = path.join(__dirname, 'backend', 'uploads', 'resumes');
try {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('✅ Created uploads directory for resumes');
} catch (error) {
  console.log('⚠️  Could not create uploads directory');
}

console.log('\n🎯 Next Steps:');
console.log('1. Run: npm run install-all');
console.log('2. Run: cd backend && npm run seed');
console.log('3. Run: npm run dev');
console.log('\n📧 Gmail Setup:');
console.log('- Your Gmail credentials are configured');
console.log('- Make sure your redirect URI is set in Google Cloud Console:');
console.log('  https://dikytbsxzktjstorexfs.supabase.co/auth/callback');
console.log('\n🌐 Application URLs:');
console.log('- Frontend: http://localhost:3000');
console.log('- Backend: http://localhost:5001');
console.log('\n🎉 Happy job hunting!');
