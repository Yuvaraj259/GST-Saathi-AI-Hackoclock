const express = require('express');
const router = express.Router();
const multer = require('multer');
const Tesseract = require('tesseract.js');
const path = require('path');
const fs = require('fs');
const Invoice = require('../models/Invoice');

// Ensure uploads dir exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, `inv_${Date.now()}${path.extname(file.originalname)}`)
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only images (JPG, PNG) and PDF files are allowed'));
  }
});

// Validate GSTIN
const validateGSTIN = (g) => g && /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/.test(g);

// Parse OCR text to extract invoice fields
const parseOCRText = (text) => {
  const upperText = text.toUpperCase();
  
  // GSTIN extraction (15-digit pattern)
  const gstinMatches = text.match(/\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}/g) || [];
  
  // Invoice Number
  const invNum = (text.match(/(?:Invoice\s*(?:No|Number|#)?|Inv\.?\s*No\.?)\s*[:\-]?\s*([A-Z0-9\-\/]+)/i) || [])[1] 
    || (text.match(/(?:Bill\s*No\.?)\s*[:\-]?\s*([A-Z0-9\-\/]+)/i) || [])[1]
    || `INV-${Date.now()}`;

  // Date extraction
  const dateMatch = text.match(/(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/);
  
  // Amount extraction
  const totalMatch = text.match(/(?:Total\s*(?:Amount)?|Grand\s*Total|Amount\s*Due)\s*[:\-]?\s*(?:Rs\.?|₹|INR)?\s*([\d,]+(?:\.\d{2})?)/i);
  const taxableMatch = text.match(/(?:Taxable\s*(?:Value|Amount))\s*[:\-]?\s*(?:Rs\.?|₹|INR)?\s*([\d,]+(?:\.\d{2})?)/i);
  
  // GST amounts
  const cgstMatch = text.match(/CGST\s*(?:@\s*\d+%?)?\s*[:\-]?\s*(?:Rs\.?|₹|INR)?\s*([\d,]+(?:\.\d{2})?)/i);
  const sgstMatch = text.match(/SGST\s*(?:@\s*\d+%?)?\s*[:\-]?\s*(?:Rs\.?|₹|INR)?\s*([\d,]+(?:\.\d{2})?)/i);
  const igstMatch = text.match(/IGST\s*(?:@\s*\d+%?)?\s*[:\-]?\s*(?:Rs\.?|₹|INR)?\s*([\d,]+(?:\.\d{2})?)/i);
  
  // Vendor/Buyer name
  const vendorMatch = text.match(/(?:From|Seller|Vendor|Supplier)\s*[:\-]?\s*([A-Za-z][A-Za-z\s&\.]{2,40})/i);
  const buyerMatch = text.match(/(?:To|Buyer|Customer|Bill\s*To)\s*[:\-]?\s*([A-Za-z][A-Za-z\s&\.]{2,40})/i);

  const parseAmount = (match) => parseFloat((match || [])[1]?.replace(/,/g, '') || 0);
  
  return {
    invoiceNumber: invNum.trim(),
    vendorGSTIN: gstinMatches[0] || '',
    buyerGSTIN: gstinMatches[1] || '',
    vendorName: vendorMatch ? vendorMatch[1].trim() : '',
    buyerName: buyerMatch ? buyerMatch[1].trim() : '',
    date: dateMatch ? new Date(dateMatch[1]) : new Date(),
    taxableAmount: parseAmount(taxableMatch),
    cgst: parseAmount(cgstMatch),
    sgst: parseAmount(sgstMatch),
    igst: parseAmount(igstMatch),
    totalAmount: parseAmount(totalMatch),
    rawText: text
  };
};

// Quality check function
const performQualityCheck = (invoiceData) => {
  const warnings = [];
  const suggestions = [];
  let score = 100;

  if (!validateGSTIN(invoiceData.vendorGSTIN)) {
    warnings.push('Vendor GSTIN is missing or invalid');
    suggestions.push('Enter a valid 15-digit GSTIN for the vendor');
    score -= 20;
  }
  if (!invoiceData.invoiceNumber || invoiceData.invoiceNumber.startsWith('INV-1')) {
    warnings.push('Invoice number may be auto-generated or missing');
    score -= 10;
  }
  if (!invoiceData.totalAmount) {
    warnings.push('Total amount not found — check the invoice');
    score -= 15;
  }
  if (!invoiceData.date || invoiceData.date > new Date()) {
    warnings.push('Invoice date is missing or in the future');
    score -= 10;
  }
  
  // Tax mismatch check
  const computedTax = invoiceData.cgst + invoiceData.sgst + invoiceData.igst;
  const declaredTotal = invoiceData.totalAmount;
  if (computedTax > 0 && declaredTotal > 0) {
    const expectedTotal = invoiceData.taxableAmount + computedTax;
    if (Math.abs(expectedTotal - declaredTotal) > 1) {
      warnings.push('Tax amount mismatch — total doesn\'t match taxable + tax');
      suggestions.push('Verify CGST + SGST + IGST = Total Tax amount');
      score -= 20;
    }
  }

  return {
    isGSTINValid: validateGSTIN(invoiceData.vendorGSTIN),
    hasMissingFields: warnings.length > 0,
    hasTaxMismatch: warnings.some(w => w.includes('mismatch')),
    warnings,
    suggestions,
    score: Math.max(0, score)
  };
};

// OCR Upload & Process
router.post('/upload', upload.single('invoice'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    console.log('Processing OCR for:', req.file.filename);
    
    const { data: { text } } = await Tesseract.recognize(
      req.file.path, 
      'eng',
      { logger: m => process.stdout.write('.') }
    );
    
    console.log('\nOCR Complete. Parsing...');
    
    const extractedData = parseOCRText(text);
    const qualityCheck = performQualityCheck(extractedData);
    
    res.json({ 
      message: 'OCR processed successfully', 
      extractedData: {
        ...extractedData,
        imageUrl: `/uploads/${req.file.filename}`,
        qualityCheck
      }
    });
  } catch (err) {
    console.error('OCR Error:', err);
    res.status(500).json({ message: 'OCR processing failed: ' + err.message });
  }
});

// Save Invoice with fraud detection
router.post('/save', async (req, res) => {
  try {
    const { userId, ...invoiceData } = req.body;
    
    // Check for duplicate invoice number
    const existing = await Invoice.findOne({ 
      userId, 
      invoiceNumber: invoiceData.invoiceNumber 
    });
    
    const fraudReasons = [];
    if (existing) fraudReasons.push('Duplicate invoice number detected');
    if (!validateGSTIN(invoiceData.vendorGSTIN)) fraudReasons.push('Invalid vendor GSTIN');
    
    // Suspicious tax patterns
    const taxRate = invoiceData.totalAmount > 0 
      ? ((invoiceData.cgst + invoiceData.sgst + invoiceData.igst) / invoiceData.taxableAmount) * 100
      : 0;
    if (taxRate > 30) fraudReasons.push('Unusually high tax rate detected');
    
    const qualityCheck = performQualityCheck(invoiceData);
    
    const invoice = new Invoice({
      userId,
      ...invoiceData,
      qualityCheck,
      isFraudulent: fraudReasons.length > 0,
      fraudReasons
    });
    
    await invoice.save();
    res.status(201).json({ 
      invoice, 
      message: fraudReasons.length > 0 ? '⚠️ Invoice saved with warnings' : '✅ Invoice saved successfully'
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get invoices for user
router.get('/user/:userId', async (req, res) => {
  try {
    const { page = 1, limit = 20, type, status, search } = req.query;
    let query = { userId: req.params.userId };
    
    if (type) query.type = type;
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { vendorName: { $regex: search, $options: 'i' } },
        { vendorGSTIN: { $regex: search, $options: 'i' } }
      ];
    }
    
    const invoices = await Invoice.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Invoice.countDocuments(query);
    
    res.json({ invoices, total, pages: Math.ceil(total / limit), page: Number(page) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update invoice
router.put('/:id', async (req, res) => {
  try {
    const invoice = await Invoice.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete invoice
router.delete('/:id', async (req, res) => {
  try {
    await Invoice.findByIdAndDelete(req.params.id);
    res.json({ message: 'Invoice deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Fraud detection scan
router.get('/fraud-scan/:userId', async (req, res) => {
  try {
    const invoices = await Invoice.find({ userId: req.params.userId });
    
    // Find duplicates
    const invNumbers = invoices.map(i => i.invoiceNumber);
    const duplicates = invNumbers.filter((v, i) => invNumbers.indexOf(v) !== i);
    
    const fraudulent = invoices.filter(i => i.isFraudulent || duplicates.includes(i.invoiceNumber));
    
    res.json({
      total: invoices.length,
      flagged: fraudulent.length,
      duplicateNumbers: [...new Set(duplicates)],
      fraudulentInvoices: fraudulent.map(i => ({
        id: i._id,
        invoiceNumber: i.invoiceNumber,
        reasons: i.fraudReasons,
        amount: i.totalAmount
      }))
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
