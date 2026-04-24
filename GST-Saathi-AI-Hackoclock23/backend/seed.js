const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');
const User = require('./models/User');

dotenv.config();

const seedUser = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const mobileNumber = '9876543210';
    const existing = await User.findOne({ mobileNumber });

    if (existing) {
      console.log('User already exists, skipping...');
    } else {
      const hashedPassword = await bcrypt.hash('Demo@1234', 12);
      const demoUser = new User({
        fullName: 'Demo Business Owner',
        mobileNumber: mobileNumber,
        email: 'demo@gstsaathi.ai',
        businessName: 'Saathi Enterprises Ltd',
        gstin: '29ABCDE1234F1Z5',
        businessType: 'Retailer',
        state: 'Karnataka',
        languagePreference: 'English',
        password: hashedPassword,
        isVerified: true,
        profileComplete: true
      });

      await demoUser.save();
      console.log('Demo user created successfully!');
    }
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seedUser();
