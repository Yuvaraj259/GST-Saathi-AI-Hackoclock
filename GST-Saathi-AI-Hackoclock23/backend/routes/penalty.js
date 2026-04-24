const express = require('express');
const router = express.Router();
const Invoice = require('../models/Invoice');

// GST filing due dates (monthly)
const DUE_DATES = {
  'GSTR-1': 11,   // 11th of next month
  'GSTR-3B': 20,  // 20th of next month
  'GSTR-9': null, // 31st December of next FY
};

// Calculate late filing penalty
const calculatePenalty = (dueDate, unpaidTax = 0) => {
  const today = new Date();
  const due = new Date(dueDate);
  
  if (today <= due) {
    const daysLeft = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    return { daysLeft, penalty: 0, interest: 0, status: 'on_time' };
  }
  
  const daysLate = Math.ceil((today - due) / (1000 * 60 * 60 * 24));
  
  // Penalty: ₹50/day (₹25 CGST + ₹25 SGST), max ₹5000 per return
  const dailyPenalty = 50;
  const maxPenalty = 10000; // ₹5000 CGST + ₹5000 SGST
  const penalty = Math.min(daysLate * dailyPenalty, maxPenalty);
  
  // Interest: 18% per annum on unpaid tax
  const interest = unpaidTax > 0 ? (unpaidTax * 0.18 * daysLate) / 365 : 0;
  
  return {
    daysLate,
    penalty: Math.round(penalty),
    interest: Math.round(interest),
    total: Math.round(penalty + interest),
    status: 'late'
  };
};

// Get penalty prediction for user
router.get('/predict/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    // Get unfiled invoices this month
    const startOfMonth = new Date(currentYear, currentMonth, 1);
    const endOfMonth = new Date(currentYear, currentMonth + 1, 0);
    
    const monthInvoices = await Invoice.find({
      userId,
      date: { $gte: startOfMonth, $lte: endOfMonth },
      status: { $ne: 'Filed' }
    });
    
    const unpaidTax = monthInvoices
      .filter(i => i.type === 'Sales')
      .reduce((sum, i) => sum + (i.cgst + i.sgst + i.igst), 0);
    
    // Due dates for current month
    const nextMonth = new Date(currentYear, currentMonth + 1, 1);
    const gstr1Due = new Date(currentYear, currentMonth + 1, DUE_DATES['GSTR-1']);
    const gstr3bDue = new Date(currentYear, currentMonth + 1, DUE_DATES['GSTR-3B']);
    
    const month = today.toLocaleString('default', { month: 'long', year: 'numeric' });
    
    const predictions = {
      period: month,
      unpaidTax: Math.round(unpaidTax),
      gstr1: {
        form: 'GSTR-1',
        dueDate: gstr1Due.toISOString(),
        dueDateFormatted: gstr1Due.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
        ...calculatePenalty(gstr1Due, 0)
      },
      gstr3b: {
        form: 'GSTR-3B',
        dueDate: gstr3bDue.toISOString(),
        dueDateFormatted: gstr3bDue.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
        ...calculatePenalty(gstr3bDue, unpaidTax)
      }
    };
    
    res.json(predictions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Calculate penalty for given params
router.post('/calculate', (req, res) => {
  try {
    const { dueDate, unpaidTax = 0, returnType = 'GSTR-3B' } = req.body;
    
    if (!dueDate) return res.status(400).json({ message: 'Due date is required' });
    
    const result = calculatePenalty(new Date(dueDate), unpaidTax);
    res.json({ ...result, returnType, unpaidTax });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GST Calendar - all due dates for current year
router.get('/calendar', (req, res) => {
  const today = new Date();
  const year = today.getFullYear();
  const calendar = [];
  
  for (let month = 0; month < 12; month++) {
    const monthName = new Date(year, month, 1).toLocaleString('default', { month: 'long' });
    calendar.push({
      month: monthName,
      year,
      gstr1Due: new Date(year, month + 1, 11).toLocaleDateString('en-IN'),
      gstr3bDue: new Date(year, month + 1, 20).toLocaleDateString('en-IN'),
      isPast: month < today.getMonth()
    });
  }
  
  res.json(calendar);
});

module.exports = router;
