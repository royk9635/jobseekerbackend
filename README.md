# JobSeeker Backend API

A powerful Node.js/Express backend API for the JobSeeker Bulk Email Platform, featuring user authentication, Gmail integration, subscription management, and recruiter database management.

## 🚀 Features

### Core Functionality
- **User Authentication** - JWT-based signup/login system
- **Gmail API Integration** - OAuth2 authentication and bulk email sending
- **Subscription Management** - Free, Pro, and Pro Max tiers with daily email limits
- **Recruiter Database** - CRUD operations for recruiter management
- **Resume Upload** - File upload handling with Multer
- **Email History** - Track sent emails and usage statistics

### Security & Performance
- **Rate Limiting** - Express rate limiter for API protection
- **CORS Configuration** - Cross-origin resource sharing setup
- **Helmet Security** - Security headers and CSP configuration
- **Input Validation** - Express validator for request validation
- **Error Handling** - Comprehensive error management
- **Database Connection Management** - MongoDB Atlas integration with connection pooling

## 📋 API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login

### User Management
- `GET /api/user/profile` - Get user profile
- `POST /api/user/upload-resume` - Upload resume file
- `POST /api/user/connect-gmail` - Connect Gmail account
- `GET /api/user/gmail-status` - Check Gmail connection status

### Email Operations
- `POST /api/email/send-bulk` - Send bulk emails to recruiters
- `GET /api/email/history` - Get email sending history
- `GET /api/email/recruiters` - Get filtered recruiters by domain

### Subscription Management
- `GET /api/subscription/plans` - Get available subscription plans
- `POST /api/subscription/subscribe` - Subscribe to a plan
- `GET /api/subscription/current` - Get current subscription
- `GET /api/subscription/usage` - Get email usage statistics

### Recruiter Management
- `GET /api/recruiters` - Get recruiters with filtering
- `POST /api/recruiters` - Add new recruiter
- `PUT /api/recruiters/:id` - Update recruiter
- `DELETE /api/recruiters/:id` - Delete recruiter

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 16+ 
- MongoDB Atlas account
- Gmail API credentials (Google Cloud Console)

### Environment Variables
Create a `.env` file in the root directory:

```env
# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/jobseeker

# JWT
JWT_SECRET=your-super-secret-jwt-key

# Gmail API
GMAIL_CLIENT_ID=your-gmail-client-id
GMAIL_CLIENT_SECRET=your-gmail-client-secret
GMAIL_REDIRECT_URI=http://localhost:3000/auth/callback

# Server
PORT=5001
NODE_ENV=development
```

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/royk9635/jobseekerbackend.git
   cd jobseekerbackend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your actual values
   ```

4. **Seed the database (optional)**
   ```bash
   npm run seed:subscriptions
   npm run seed:recruiters
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:5001`

## 📊 Database Schema

### User Model
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  jobPreferences: [String],
  resume: {
    filename: String,
    path: String,
    uploadedAt: Date
  },
  gmailTokens: {
    accessToken: String,
    refreshToken: String,
    expiryDate: Date
  },
  currentSubscription: ObjectId (ref: UserSubscription)
}
```

### Recruiter Model
```javascript
{
  email: String (unique),
  companyName: String,
  recruiterName: String,
  domain: String (enum),
  location: String,
  companySize: String,
  isActive: Boolean,
  lastContactedBy: [{
    userId: ObjectId,
    contactedAt: Date
  }]
}
```

### Subscription Models
```javascript
// Subscription Plan
{
  name: String,
  price: Number,
  dailyEmailLimit: Number,
  features: [String]
}

// User Subscription
{
  userId: ObjectId,
  subscriptionId: ObjectId,
  status: String,
  startDate: Date,
  endDate: Date,
  dailyEmailCount: Number,
  lastEmailDate: Date
}
```

## 🔧 Configuration

### Gmail API Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Gmail API
4. Create OAuth2 credentials
5. Add authorized redirect URIs:
   - `http://localhost:3000/auth/callback` (development)
   - `https://yourdomain.com/auth/callback` (production)

### MongoDB Atlas Setup
1. Create account at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a new cluster
3. Add your IP address to whitelist
4. Create database user
5. Get connection string

## 🚀 Deployment

### Environment-specific Configuration
- **Development**: Uses `http://localhost:3000` for CORS and redirects
- **Production**: Set `NODE_ENV=production` and update URLs accordingly

### Recommended Deployment Platforms
- **Heroku**: Easy deployment with MongoDB Atlas
- **Railway**: Modern deployment platform
- **DigitalOcean App Platform**: Scalable cloud hosting
- **AWS EC2**: Full control deployment

### Production Environment Variables
```env
NODE_ENV=production
PORT=5001
MONGODB_URI=your-production-mongodb-uri
JWT_SECRET=your-production-jwt-secret
GMAIL_CLIENT_ID=your-gmail-client-id
GMAIL_CLIENT_SECRET=your-gmail-client-secret
GMAIL_REDIRECT_URI=https://yourdomain.com/auth/callback
ALLOWED_ORIGINS=https://yourdomain.com,https://admin.yourdomain.com
```

## 📈 API Rate Limits

- **General API**: 100 requests per 15 minutes per IP
- **Auth endpoints**: 5 requests per 15 minutes per IP
- **Email sending**: Based on subscription tier

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcryptjs for password security
- **CORS Protection**: Configurable cross-origin policies
- **Rate Limiting**: Prevent API abuse
- **Input Validation**: Sanitize and validate all inputs
- **Helmet Security**: Security headers and CSP

## 🧪 Testing

```bash
# Run tests (when implemented)
npm test

# Check API health
curl http://localhost:5001/api/health
```

## 📝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Support

For support, email support@jobseeker.com or create an issue in this repository.

---

**Built with ❤️ for job seekers worldwide**