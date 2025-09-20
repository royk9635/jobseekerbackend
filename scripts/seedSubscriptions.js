const mongoose = require('mongoose');
require('dotenv').config();
const Subscription = require('../models/Subscription');

const subscriptionPlans = [
  {
    name: 'Free',
    price: 0,
    currency: 'INR',
    dailyEmailLimit: 5,
    duration: 365, // 1 year for free plan
    features: [
      '5 emails per day',
      'Basic email templates',
      'Resume attachment',
      'Job domain filtering',
      'Email history tracking'
    ],
    description: 'Perfect for getting started with job applications',
    isActive: true
  },
  {
    name: 'Pro',
    price: 599,
    currency: 'INR',
    dailyEmailLimit: 50,
    duration: 30, // 1 month
    features: [
      '50 emails per day',
      'Advanced email templates',
      'Resume attachment',
      'Priority job domain filtering',
      'Email history tracking',
      'Email analytics',
      'Bulk email scheduling',
      'Priority customer support'
    ],
    description: 'Ideal for active job seekers with higher volume needs',
    isActive: true
  },
  {
    name: 'Pro Max',
    price: 999,
    currency: 'INR',
    dailyEmailLimit: 100,
    duration: 30, // 1 month
    features: [
      '100 emails per day',
      'Premium email templates',
      'Resume attachment',
      'Advanced job domain filtering',
      'Email history tracking',
      'Advanced email analytics',
      'Bulk email scheduling',
      'Email automation',
      'A/B testing for emails',
      'Dedicated customer support',
      'Early access to new features'
    ],
    description: 'Maximum power for serious job seekers and career professionals',
    isActive: true
  }
];

const seedSubscriptions = async () => {
  try {
    // Connect to MongoDB
    const mongoURI = process.env.MONGODB_URI || 'mongodb+srv://royk9635_db_user:CbuX14idQqmTKWNo@cluster0.hpyr93l.mongodb.net/jobseeker?retryWrites=true&w=majority&appName=Cluster0';
    await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Clear existing subscriptions
    await Subscription.deleteMany({});
    console.log('Cleared existing subscription plans');

    // Insert subscription plans
    const result = await Subscription.insertMany(subscriptionPlans);
    console.log(`Inserted ${result.length} subscription plans`);

    // Display created plans
    console.log('\nCreated subscription plans:');
    result.forEach(plan => {
      console.log(`- ${plan.name}: ₹${plan.price}/month - ${plan.dailyEmailLimit} emails/day`);
    });

    console.log('\nSubscription seed completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Subscription seed error:', error);
    process.exit(1);
  }
};

seedSubscriptions();
