const express = require('express');
const router = express.Router();
const Invoice = require('../models/Invoice');

router.get('/summary/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const { startDate, endDate } = req.query;
    
    let query = { userId };
    if (startDate && endDate) {
      query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    
    const invoices = await Invoice.find(query);

    const salesInvoices = invoices.filter(inv => inv.type === 'Sales');
    const purchaseInvoices = invoices.filter(inv => inv.type === 'Purchase');
    
    const totalSales = salesInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const totalPurchases = purchaseInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const totalITC = purchaseInvoices.reduce((sum, inv) => sum + (inv.cgst + inv.sgst + inv.igst), 0);
    const taxLiability = salesInvoices.reduce((sum, inv) => sum + (inv.cgst + inv.sgst + inv.igst), 0);
    const netTaxPayable = Math.max(0, taxLiability - totalITC);
    
    // Monthly trends (Last 6 months)
    const trends = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const monthStr = d.toLocaleString('default', { month: 'short', year: '2-digit' });
      
      const monthInvoices = invoices.filter(inv => {
        const invDate = new Date(inv.date);
        return invDate.getMonth() === d.getMonth() && invDate.getFullYear() === d.getFullYear();
      });

      trends.push({
        name: monthStr,
        sales: monthInvoices.filter(inv => inv.type === 'Sales').reduce((sum, inv) => sum + inv.totalAmount, 0),
        purchases: monthInvoices.filter(inv => inv.type === 'Purchase').reduce((sum, inv) => sum + inv.totalAmount, 0),
        tax: monthInvoices.filter(inv => inv.type === 'Sales').reduce((sum, inv) => sum + (inv.cgst + inv.sgst + inv.igst), 0),
        itc: monthInvoices.filter(inv => inv.type === 'Purchase').reduce((sum, inv) => sum + (inv.cgst + inv.sgst + inv.igst), 0),
        count: monthInvoices.length
      });
    }

    // Tax breakdown
    const cgstTotal = salesInvoices.reduce((sum, i) => sum + i.cgst, 0);
    const sgstTotal = salesInvoices.reduce((sum, i) => sum + i.sgst, 0);
    const igstTotal = salesInvoices.reduce((sum, i) => sum + i.igst, 0);
    
    // ITC breakdown
    const cgstITC = purchaseInvoices.reduce((sum, i) => sum + i.cgst, 0);
    const sgstITC = purchaseInvoices.reduce((sum, i) => sum + i.sgst, 0);
    const igstITC = purchaseInvoices.reduce((sum, i) => sum + i.igst, 0);
    
    // Flagged invoices
    const flaggedCount = invoices.filter(i => i.isFraudulent || i.qualityCheck?.score < 60).length;
    
    // Filing readiness
    const pendingCount = invoices.filter(i => i.status === 'Pending').length;
    const filedCount = invoices.filter(i => i.status === 'Filed').length;
    const filingReadiness = invoices.length > 0 ? Math.round((filedCount / invoices.length) * 100) : 0;

    res.json({
      summary: {
        totalInvoices: invoices.length,
        salesInvoices: salesInvoices.length,
        purchaseInvoices: purchaseInvoices.length,
        totalSales: Math.round(totalSales),
        totalPurchases: Math.round(totalPurchases),
        totalITC: Math.round(totalITC),
        taxLiability: Math.round(taxLiability),
        netTaxPayable: Math.round(netTaxPayable),
        cgstPayable: Math.round(Math.max(0, cgstTotal - cgstITC)),
        sgstPayable: Math.round(Math.max(0, sgstTotal - sgstITC)),
        igstPayable: Math.round(Math.max(0, igstTotal - igstITC)),
        flaggedCount,
        pendingCount,
        filedCount,
        filingReadiness
      },
      trends,
      taxBreakdown: [
        { name: 'CGST', liability: Math.round(cgstTotal), itc: Math.round(cgstITC), payable: Math.round(Math.max(0, cgstTotal - cgstITC)) },
        { name: 'SGST', liability: Math.round(sgstTotal), itc: Math.round(sgstITC), payable: Math.round(Math.max(0, sgstTotal - sgstITC)) },
        { name: 'IGST', liability: Math.round(igstTotal), itc: Math.round(igstITC), payable: Math.round(Math.max(0, igstTotal - igstITC)) },
      ]
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GSTR-1 Summary
router.get('/gstr1/:userId', async (req, res) => {
  try {
    const { month, year } = req.query;
    const startDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth() + 1) - 1, 1);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
    
    const salesInvoices = await Invoice.find({
      userId: req.params.userId,
      type: 'Sales',
      date: { $gte: startDate, $lte: endDate }
    });
    
    const gstr1 = {
      period: startDate.toLocaleString('default', { month: 'long', year: 'numeric' }),
      b2b: salesInvoices.filter(i => i.buyerGSTIN),
      b2c: salesInvoices.filter(i => !i.buyerGSTIN),
      totals: {
        taxableValue: salesInvoices.reduce((s, i) => s + i.taxableAmount, 0),
        cgst: salesInvoices.reduce((s, i) => s + i.cgst, 0),
        sgst: salesInvoices.reduce((s, i) => s + i.sgst, 0),
        igst: salesInvoices.reduce((s, i) => s + i.igst, 0),
        total: salesInvoices.reduce((s, i) => s + i.totalAmount, 0)
      }
    };
    
    res.json(gstr1);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GSTR-3B Summary
router.get('/gstr3b/:userId', async (req, res) => {
  try {
    const { month, year } = req.query;
    const startDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth() + 1) - 1, 1);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
    
    const invoices = await Invoice.find({
      userId: req.params.userId,
      date: { $gte: startDate, $lte: endDate }
    });
    
    const sales = invoices.filter(i => i.type === 'Sales');
    const purchases = invoices.filter(i => i.type === 'Purchase');
    
    const outwardSupplies = {
      taxableValue: sales.reduce((s, i) => s + i.taxableAmount, 0),
      cgst: sales.reduce((s, i) => s + i.cgst, 0),
      sgst: sales.reduce((s, i) => s + i.sgst, 0),
      igst: sales.reduce((s, i) => s + i.igst, 0),
    };
    
    const itcAvailable = {
      cgst: purchases.reduce((s, i) => s + i.cgst, 0),
      sgst: purchases.reduce((s, i) => s + i.sgst, 0),
      igst: purchases.reduce((s, i) => s + i.igst, 0),
    };
    
    const netPayable = {
      cgst: Math.max(0, outwardSupplies.cgst - itcAvailable.cgst),
      sgst: Math.max(0, outwardSupplies.sgst - itcAvailable.sgst),
      igst: Math.max(0, outwardSupplies.igst - itcAvailable.igst),
    };
    
    res.json({
      period: startDate.toLocaleString('default', { month: 'long', year: 'numeric' }),
      outwardSupplies,
      itcAvailable,
      netPayable,
      totalPayable: netPayable.cgst + netPayable.sgst + netPayable.igst,
      filingReadiness: {
        hasAllInvoices: purchases.length > 0 && sales.length > 0,
        pendingInvoices: invoices.filter(i => i.status === 'Pending').length
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
