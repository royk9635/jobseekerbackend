const mongoose = require('mongoose');
require('dotenv').config();
const Recruiter = require('../models/Recruiter');

const sampleRecruiters = [
  // Technology
  { email: 'hiring@google.com', companyName: 'Google', recruiterName: 'Sarah Johnson', domain: 'technology', location: 'Mountain View, CA', companySize: 'enterprise' },
  { email: 'careers@microsoft.com', companyName: 'Microsoft', recruiterName: 'Mike Chen', domain: 'technology', location: 'Redmond, WA', companySize: 'enterprise' },
  { email: 'jobs@apple.com', companyName: 'Apple', recruiterName: 'Lisa Wang', domain: 'technology', location: 'Cupertino, CA', companySize: 'enterprise' },
  { email: 'talent@netflix.com', companyName: 'Netflix', recruiterName: 'David Rodriguez', domain: 'technology', location: 'Los Gatos, CA', companySize: 'large' },
  { email: 'recruiting@uber.com', companyName: 'Uber', recruiterName: 'Emma Thompson', domain: 'technology', location: 'San Francisco, CA', companySize: 'large' },
  { email: 'hr@spotify.com', companyName: 'Spotify', recruiterName: 'Alex Anderson', domain: 'technology', location: 'Stockholm, Sweden', companySize: 'large' },
  { email: 'careers@airbnb.com', companyName: 'Airbnb', recruiterName: 'Maria Garcia', domain: 'technology', location: 'San Francisco, CA', companySize: 'large' },
  { email: 'jobs@tesla.com', companyName: 'Tesla', recruiterName: 'John Smith', domain: 'technology', location: 'Austin, TX', companySize: 'large' },

  // Finance
  { email: 'careers@jpmorgan.com', companyName: 'JPMorgan Chase', recruiterName: 'Robert Brown', domain: 'finance', location: 'New York, NY', companySize: 'enterprise' },
  { email: 'hiring@goldmansachs.com', companyName: 'Goldman Sachs', recruiterName: 'Jennifer Lee', domain: 'finance', location: 'New York, NY', companySize: 'enterprise' },
  { email: 'jobs@bankofamerica.com', companyName: 'Bank of America', recruiterName: 'Michael Davis', domain: 'finance', location: 'Charlotte, NC', companySize: 'enterprise' },
  { email: 'talent@wellsfargo.com', companyName: 'Wells Fargo', recruiterName: 'Amanda Wilson', domain: 'finance', location: 'San Francisco, CA', companySize: 'enterprise' },
  { email: 'careers@citi.com', companyName: 'Citigroup', recruiterName: 'Kevin Martinez', domain: 'finance', location: 'New York, NY', companySize: 'enterprise' },

  // Healthcare
  { email: 'careers@pfizer.com', companyName: 'Pfizer', recruiterName: 'Dr. Susan Taylor', domain: 'healthcare', location: 'New York, NY', companySize: 'enterprise' },
  { email: 'jobs@jnj.com', companyName: 'Johnson & Johnson', recruiterName: 'Rachel Green', domain: 'healthcare', location: 'New Brunswick, NJ', companySize: 'enterprise' },
  { email: 'hiring@abbvie.com', companyName: 'AbbVie', recruiterName: 'Thomas Moore', domain: 'healthcare', location: 'North Chicago, IL', companySize: 'large' },
  { email: 'talent@merck.com', companyName: 'Merck', recruiterName: 'Laura Jackson', domain: 'healthcare', location: 'Kenilworth, NJ', companySize: 'enterprise' },

  // Marketing
  { email: 'careers@wpp.com', companyName: 'WPP', recruiterName: 'Chris Williams', domain: 'marketing', location: 'New York, NY', companySize: 'large' },
  { email: 'jobs@omnicom.com', companyName: 'Omnicom Group', recruiterName: 'Nicole Brown', domain: 'marketing', location: 'New York, NY', companySize: 'large' },
  { email: 'hiring@publicis.com', companyName: 'Publicis Groupe', recruiterName: 'Daniel Miller', domain: 'marketing', location: 'Paris, France', companySize: 'large' },

  // Consulting
  { email: 'careers@mckinsey.com', companyName: 'McKinsey & Company', recruiterName: 'Patricia Johnson', domain: 'consulting', location: 'New York, NY', companySize: 'large' },
  { email: 'jobs@bcg.com', companyName: 'Boston Consulting Group', recruiterName: 'James Wilson', domain: 'consulting', location: 'Boston, MA', companySize: 'large' },
  { email: 'talent@bain.com', companyName: 'Bain & Company', recruiterName: 'Elizabeth Davis', domain: 'consulting', location: 'Boston, MA', companySize: 'large' },
  { email: 'hiring@deloitte.com', companyName: 'Deloitte', recruiterName: 'Mark Thompson', domain: 'consulting', location: 'New York, NY', companySize: 'enterprise' },

  // Education
  { email: 'hr@harvard.edu', companyName: 'Harvard University', recruiterName: 'Dr. Mary Anderson', domain: 'education', location: 'Cambridge, MA', companySize: 'large' },
  { email: 'careers@stanford.edu', companyName: 'Stanford University', recruiterName: 'Dr. Peter Lee', domain: 'education', location: 'Stanford, CA', companySize: 'large' },
  { email: 'jobs@mit.edu', companyName: 'MIT', recruiterName: 'Dr. Sarah Chen', domain: 'education', location: 'Cambridge, MA', companySize: 'large' },

  // Retail
  { email: 'careers@amazon.com', companyName: 'Amazon', recruiterName: 'Jeff Rodriguez', domain: 'retail', location: 'Seattle, WA', companySize: 'enterprise' },
  { email: 'jobs@walmart.com', companyName: 'Walmart', recruiterName: 'Linda Martinez', domain: 'retail', location: 'Bentonville, AR', companySize: 'enterprise' },
  { email: 'hiring@target.com', companyName: 'Target', recruiterName: 'Steven Garcia', domain: 'retail', location: 'Minneapolis, MN', companySize: 'large' },

  // Manufacturing
  { email: 'careers@ge.com', companyName: 'General Electric', recruiterName: 'Robert Taylor', domain: 'manufacturing', location: 'Boston, MA', companySize: 'enterprise' },
  { email: 'jobs@boeing.com', companyName: 'Boeing', recruiterName: 'Michelle White', domain: 'manufacturing', location: 'Chicago, IL', companySize: 'enterprise' },
  { email: 'talent@3m.com', companyName: '3M', recruiterName: 'David Clark', domain: 'manufacturing', location: 'St. Paul, MN', companySize: 'enterprise' }
];

const seedRecruiters = async () => {
  try {
    // Connect to MongoDB
    const mongoURI = process.env.MONGODB_URI || 'mongodb+srv://royk9635_db_user:CbuX14idQqmTKWNo@cluster0.hpyr93l.mongodb.net/jobseeker?retryWrites=true&w=majority&appName=Cluster0';
    await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Clear existing recruiters
    await Recruiter.deleteMany({});
    console.log('Cleared existing recruiters');

    // Insert sample recruiters
    const result = await Recruiter.insertMany(sampleRecruiters);
    console.log(`Inserted ${result.length} recruiters`);

    // Display summary by domain
    const domainCounts = await Recruiter.aggregate([
      { $group: { _id: '$domain', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    console.log('\nRecruiters by domain:');
    domainCounts.forEach(({ _id, count }) => {
      console.log(`${_id}: ${count} recruiters`);
    });

    console.log('\nSeed completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedRecruiters();
