const express = require('express');
const router = express.Router();
const twilio = require('twilio');
const Vendor = require('../models/Vendor');
const User = require('../models/User');

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

// Add vendor
router.post('/add', async (req, res) => {
  try {
    const vendor = new Vendor(req.body);
    await vendor.save();
    res.status(201).json(vendor);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all vendors for user
router.get('/user/:userId', async (req, res) => {
  try {
    const vendors = await Vendor.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(vendors);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update vendor
router.put('/:id', async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(vendor);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete vendor
router.delete('/:id', async (req, res) => {
  try {
    await Vendor.findByIdAndDelete(req.params.id);
    res.json({ message: 'Vendor deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Send individual reminder
router.post('/remind/:vendorId', async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.vendorId);
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    const customMessage = req.body.message || 
      `Dear ${vendor.name}, this is a gentle reminder from GST Saathi AI. Please share your pending invoices for this month to help us complete GST reconciliation. Thank you! - GST Saathi`;

    const msg = await client.messages.create({
      body: customMessage,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: vendor.mobileNumber
    });

    // Update reminder count
    vendor.lastReminderSent = new Date();
    vendor.reminderCount += 1;
    await vendor.save();

    res.json({ 
      message: 'Reminder sent successfully!',
      twilioSid: msg.sid,
      sentTo: vendor.mobileNumber
    });
  } catch (err) {
    console.error('Twilio error:', err);
    res.status(500).json({ message: 'Failed to send SMS: ' + err.message });
  }
});

// Bulk send reminders to all vendors with pending invoices
router.post('/remind-all/:userId', async (req, res) => {
  try {
    const vendors = await Vendor.find({ 
      userId: req.params.userId, 
      pendingInvoices: { $gt: 0 },
      status: 'Active'
    });

    const results = [];
    
    for (const vendor of vendors) {
      try {
        const msg = `Dear ${vendor.name}, you have ${vendor.pendingInvoices} pending invoice(s). Please share them for GST reconciliation. - GST Saathi AI`;
        
        await client.messages.create({
          body: msg,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: vendor.mobileNumber
        });
        
        vendor.lastReminderSent = new Date();
        vendor.reminderCount += 1;
        await vendor.save();
        
        results.push({ vendor: vendor.name, status: 'sent' });
      } catch (e) {
        results.push({ vendor: vendor.name, status: 'failed', error: e.message });
      }
    }

    res.json({ 
      message: `Reminders sent to ${results.filter(r => r.status === 'sent').length}/${vendors.length} vendors`,
      results 
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Send GST filing reminder to user
router.post('/filing-reminder/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { returnType, dueDate } = req.body;
    const msg = `GST Saathi AI Alert: Your ${returnType || 'GST'} return is due on ${dueDate || 'soon'}. File now at gst.gov.in to avoid penalty of ₹50/day. - GST Saathi AI`;

    await client.messages.create({
      body: msg,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: user.mobileNumber
    });

    res.json({ message: 'Filing reminder sent to your mobile number' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
