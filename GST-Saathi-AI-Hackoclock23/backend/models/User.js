const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  mobileNumber: { type: String, required: true, unique: true },
  email: { type: String, default: '' },
  businessName: { type: String, required: true },
  gstin: { 
    type: String, 
    required: true,
    validate: {
      validator: (v) => /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/.test(v),
      message: 'Invalid GSTIN format'
    }
  },
  businessType: { type: String, enum: ['Retailer', 'Wholesaler', 'Service', 'Manufacturer'], required: true },
  state: { type: String, required: true },
  languagePreference: { type: String, enum: ['English', 'Kannada'], default: 'English' },
  password: { type: String, required: true },
  isVerified: { type: Boolean, default: false },
  otp: { type: String },
  otpExpiry: { type: Date },
  profileComplete: { type: Boolean, default: false },
  lastLogin: { type: Date },
  totalInvoices: { type: Number, default: 0 },
  planType: { type: String, enum: ['free', 'pro'], default: 'free' }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
