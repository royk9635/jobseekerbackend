// Gmail API Configuration
const gmailConfig = {
  clientId: process.env.GMAIL_CLIENT_ID,
  clientSecret: process.env.GMAIL_CLIENT_SECRET,
  redirectUri: process.env.GMAIL_REDIRECT_URI || (
    process.env.NODE_ENV === 'production' 
      ? 'https://yourdomain.com/auth/callback'
      : 'http://localhost:3000/auth/callback'
  )
};

module.exports = gmailConfig;
