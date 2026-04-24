const mongoose = require('mongoose');

const VendorSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  businessName: { type: String, default: '' },
  gstin: { type: String, default: '' },
  mobileNumber: { type: String, required: true },
  email: { type: String, default: '' },
  address: { type: String, default: '' },
  state: { type: String, default: '' },
  pendingInvoices: { type: Number, default: 0 },
  totalBusiness: { type: Number, default: 0 },
  lastReminderSent: { type: Date },
  reminderCount: { type: Number, default: 0 },
  status: { type: String, enum: ['Active', 'Inactive', 'Pending'], default: 'Active' },
  tags: [{ type: String }],
  notes: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Vendor', VendorSchema);
