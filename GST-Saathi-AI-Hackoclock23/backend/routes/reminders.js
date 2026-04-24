const express = require('express');
const router = express.Router();
const twilio = require('twilio');
const Vendor = require('../models/Vendor');

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

// Keep for backward compatibility
router.post('/send-vendor-reminder', async (req, res) => {
  try {
    const { vendorId, message, phoneNumber, vendorName } = req.body;
    let targetPhone = phoneNumber;
    let targetName = vendorName || 'Vendor';

    // Fallback to DB if vendorId is provided
    if (vendorId) {
      const vendor = await Vendor.findById(vendorId);
      if (!vendor && !phoneNumber) return res.status(404).json({ message: 'Vendor not found' });
      if (vendor) {
        targetPhone = targetPhone || vendor.mobileNumber;
        targetName = vendor.name;
      }
    }

    if (!targetPhone) {
      return res.status(400).json({ message: 'Phone number is required' });
    }

    await client.messages.create({
      body: message || `Hi ${targetName}, please share your pending invoices for GST reconciliation. - GST Saathi AI`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: targetPhone
    });

    res.json({ message: 'Reminder sent successfully' });
  } catch (err) {
    console.error('Twilio Error:', err);
    res.status(500).json({ message: err.message });
  }
});

router.get('/vendors/:userId', async (req, res) => {
  try {
    const vendors = await Vendor.find({ userId: req.params.userId });
    res.json(vendors);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
