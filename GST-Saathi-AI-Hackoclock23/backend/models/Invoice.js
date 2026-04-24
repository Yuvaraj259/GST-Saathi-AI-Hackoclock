const mongoose = require('mongoose');

const InvoiceItemSchema = new mongoose.Schema({
  description: { type: String },
  quantity: { type: Number, default: 1 },
  unitPrice: { type: Number, default: 0 },
  taxableValue: { type: Number, default: 0 },
  cgstRate: { type: Number, default: 0 },
  sgstRate: { type: Number, default: 0 },
  igstRate: { type: Number, default: 0 },
  cgstAmount: { type: Number, default: 0 },
  sgstAmount: { type: Number, default: 0 },
  igstAmount: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 }
});

const QualityCheckSchema = new mongoose.Schema({
  isGSTINValid: { type: Boolean, default: false },
  hasMissingFields: { type: Boolean, default: false },
  hasTaxMismatch: { type: Boolean, default: false },
  isDuplicate: { type: Boolean, default: false },
  isSuspicious: { type: Boolean, default: false },
  warnings: [{ type: String }],
  suggestions: [{ type: String }],
  score: { type: Number, default: 100 }, // Quality score 0-100
});

const InvoiceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  invoiceNumber: { type: String, required: true },
  vendorName: { type: String, default: '' },
  vendorGSTIN: { type: String, default: '' },
  buyerName: { type: String, default: '' },
  buyerGSTIN: { type: String, default: '' },
  date: { type: Date, default: Date.now },
  dueDate: { type: Date },
  type: { type: String, enum: ['Sales', 'Purchase'], required: true },
  items: [InvoiceItemSchema],
  taxableAmount: { type: Number, default: 0 },
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  igst: { type: Number, default: 0 },
  totalTax: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  status: { type: String, enum: ['Pending', 'Filed', 'Verified', 'Flagged'], default: 'Pending' },
  imageUrl: { type: String, default: '' },
  rawOCRText: { type: String, default: '' },
  isOCRProcessed: { type: Boolean, default: false },
  qualityCheck: { type: QualityCheckSchema, default: () => ({}) },
  isFraudulent: { type: Boolean, default: false },
  fraudReasons: [{ type: String }],
  place: { type: String, default: '' },
  hsn: { type: String, default: '' },
  notes: { type: String, default: '' }
}, { timestamps: true });

// Index for fraud detection queries
InvoiceSchema.index({ userId: 1, invoiceNumber: 1 });
InvoiceSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('Invoice', InvoiceSchema);
