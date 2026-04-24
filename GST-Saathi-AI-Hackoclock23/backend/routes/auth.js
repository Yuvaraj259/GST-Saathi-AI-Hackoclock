const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Validate GSTIN format
const validateGSTIN = (gstin) => {
  return /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/.test(gstin);
};

// Register
router.post('/register', async (req, res) => {
  try {
    const { fullName, mobileNumber, email, businessName, gstin, businessType, state, languagePreference, password } = req.body;

    // Validation
    if (!fullName || !mobileNumber || !businessName || !gstin || !businessType || !state || !password) {
      return res.status(400).json({ message: 'All required fields must be filled' });
    }

    if (!validateGSTIN(gstin)) {
      return res.status(400).json({ message: 'Invalid GSTIN format. Please check and try again.' });
    }

    let user = await User.findOne({ mobileNumber });
    if (user) return res.status(400).json({ message: 'User with this mobile number already exists' });

    const hashedPassword = await bcrypt.hash(password, 12);

    user = new User({
      fullName,
      mobileNumber,
      email: email || '',
      businessName,
      gstin: gstin.toUpperCase(),
      businessType,
      state,
      languagePreference: languagePreference || 'English',
      password: hashedPassword,
      isVerified: true, // Auto-verify for now (OTP can be added)
      profileComplete: true
    });

    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    
    res.status(201).json({ 
      token, 
      user: { 
        id: user._id, 
        fullName, 
        businessName, 
        gstin: user.gstin,
        businessType,
        state,
        languagePreference: user.languagePreference
      },
      message: 'Registration successful! Welcome to GST Saathi AI.'
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { mobileNumber, password } = req.body;

    if (!mobileNumber || !password) {
      return res.status(400).json({ message: 'Mobile number and password are required' });
    }

    const user = await User.findOne({ mobileNumber });
    if (!user) return res.status(400).json({ message: 'No account found with this mobile number' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Incorrect password. Please try again.' });

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    
    res.json({ 
      token, 
      user: { 
        id: user._id, 
        fullName: user.fullName, 
        businessName: user.businessName,
        gstin: user.gstin,
        businessType: user.businessType,
        state: user.state,
        languagePreference: user.languagePreference
      },
      message: 'Login successful!'
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: err.message });
  }
});

// Get Profile
router.get('/profile/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select('-password -otp');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Validate GSTIN endpoint
router.get('/validate-gstin/:gstin', (req, res) => {
  const { gstin } = req.params;
  const isValid = validateGSTIN(gstin.toUpperCase());
  
  if (isValid) {
    const stateCode = gstin.substring(0, 2);
    const states = {
      '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh',
      '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh',
      '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur',
      '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal',
      '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh',
      '24': 'Gujarat', '27': 'Maharashtra', '28': 'Andhra Pradesh', '29': 'Karnataka',
      '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry',
      '36': 'Telangana', '37': 'Andhra Pradesh (New)'
    };
    res.json({ valid: true, state: states[stateCode] || 'Unknown State', stateCode });
  } else {
    res.json({ valid: false, message: 'Invalid GSTIN format' });
  }
});

module.exports = router;
