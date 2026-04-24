const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const Invoice = require('../models/Invoice');
const User = require('../models/User');

// Generate comprehensive GST PDF report
router.get('/generate/:userId', async (req, res) => {
  try {
    const { month, year } = req.query;
    const userId = req.params.userId;
    
    const user = await User.findById(userId).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    const startDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth() + 1) - 1, 1);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
    
    const invoices = await Invoice.find({
      userId,
      date: { $gte: startDate, $lte: endDate }
    });
    
    const sales = invoices.filter(i => i.type === 'Sales');
    const purchases = invoices.filter(i => i.type === 'Purchase');
    
    const totalSales = sales.reduce((s, i) => s + i.totalAmount, 0);
    const totalPurchases = purchases.reduce((s, i) => s + i.totalAmount, 0);
    const taxLiability = sales.reduce((s, i) => s + (i.cgst + i.sgst + i.igst), 0);
    const totalITC = purchases.reduce((s, i) => s + (i.cgst + i.sgst + i.igst), 0);
    const netPayable = Math.max(0, taxLiability - totalITC);
    const flagged = invoices.filter(i => i.isFraudulent || i.qualityCheck?.score < 60);
    
    // Create PDF
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    
    const filename = `GST_Report_${user.businessName.replace(/\s+/g, '_')}_${startDate.toLocaleString('default', { month: 'short', year: 'numeric' })}.pdf`;
    
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/pdf');
    doc.pipe(res);
    
    // ---- Header ----
    doc.rect(0, 0, doc.page.width, 120).fill('#1e3a5f');
    doc.fillColor('white').fontSize(24).font('Helvetica-Bold')
       .text('GST Saathi AI', 50, 35, { align: 'center' });
    doc.fontSize(13).font('Helvetica')
       .text('GST Compliance Report', 50, 65, { align: 'center' });
    doc.fontSize(10)
       .text(`Period: ${startDate.toLocaleString('default', { month: 'long', year: 'numeric' })} | Generated: ${new Date().toLocaleDateString('en-IN')}`, 50, 90, { align: 'center' });
    
    doc.fillColor('black').moveDown(2);
    let y = 135;
    
    // ---- Business Info ----
    doc.fontSize(14).font('Helvetica-Bold').fillColor('#1e3a5f').text('Business Information', 50, y);
    y += 20;
    doc.fontSize(9).font('Helvetica').fillColor('#333');
    
    const bizInfo = [
      ['Business Name', user.businessName],
      ['GSTIN', user.gstin],
      ['Business Type', user.businessType],
      ['State', user.state],
      ['Mobile', user.mobileNumber]
    ];
    
    bizInfo.forEach(([label, val]) => {
      doc.font('Helvetica-Bold').text(`${label}: `, 50, y, { continued: true });
      doc.font('Helvetica').text(val || 'N/A');
      y += 16;
    });
    
    y += 10;
    
    // ---- Summary Box ----
    doc.rect(50, y, doc.page.width - 100, 130).fill('#f0f4ff').stroke('#c7d7f7');
    doc.fontSize(13).font('Helvetica-Bold').fillColor('#1e3a5f').text('Financial Summary', 60, y + 10);
    y += 30;
    
    const summaryItems = [
      ['Total Sales', `₹ ${totalSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`],
      ['Total Purchases', `₹ ${totalPurchases.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`],
      ['GST Tax Liability', `₹ ${taxLiability.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`],
      ['Input Tax Credit (ITC)', `₹ ${totalITC.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`],
      ['Net Tax Payable', `₹ ${netPayable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`],
    ];
    
    summaryItems.forEach(([label, val], i) => {
      const col = i % 2 === 0 ? 60 : 330;
      if (i % 2 === 0 && i > 0) y += 20;
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#555').text(label, col, y);
      doc.fontSize(11).font('Helvetica-Bold').fillColor(label.includes('Payable') ? '#d00' : '#1e3a5f')
         .text(val, col, y + 12);
    });
    
    y += 50;
    
    // ---- Invoice Table ----
    y += 10;
    doc.rect(50, y, doc.page.width - 100, 20).fill('#1e3a5f');
    doc.fontSize(10).font('Helvetica-Bold').fillColor('white')
       .text('Invoice Details', 50, y + 5, { align: 'center', width: doc.page.width - 100 });
    y += 25;
    
    // Table headers
    const cols = [50, 110, 200, 270, 340, 410, 480];
    const headers = ['#', 'Invoice No.', 'Type', 'Taxable', 'Tax', 'Total', 'Status'];
    
    doc.rect(50, y - 4, doc.page.width - 100, 18).fill('#e8eef8');
    headers.forEach((h, i) => {
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#1e3a5f').text(h, cols[i], y);
    });
    y += 18;
    
    doc.fillColor('#333');
    invoices.slice(0, 25).forEach((inv, idx) => {
      if (y > 700) { doc.addPage(); y = 50; }
      
      if (idx % 2 === 0) doc.rect(50, y - 3, doc.page.width - 100, 15).fill('#fafafa');
      
      doc.font('Helvetica').fontSize(7).fillColor('#333');
      doc.text(idx + 1, cols[0], y);
      doc.text(inv.invoiceNumber?.substring(0, 12) || '-', cols[1], y);
      doc.fillColor(inv.type === 'Sales' ? '#166534' : '#1e40af').text(inv.type, cols[2], y);
      doc.fillColor('#333');
      doc.text(`₹${(inv.taxableAmount || 0).toLocaleString('en-IN')}`, cols[3], y);
      doc.text(`₹${(inv.totalTax || inv.cgst + inv.sgst + inv.igst).toLocaleString('en-IN')}`, cols[4], y);
      doc.text(`₹${(inv.totalAmount || 0).toLocaleString('en-IN')}`, cols[5], y);
      doc.fillColor(inv.status === 'Filed' ? '#166534' : inv.isFraudulent ? '#dc2626' : '#d97706')
         .text(inv.status || 'Pending', cols[6], y);
      doc.fillColor('#333');
      y += 15;
    });
    
    if (invoices.length > 25) {
      doc.fontSize(8).fillColor('#666').text(`... and ${invoices.length - 25} more invoices`, 50, y + 5);
      y += 20;
    }
    
    // ---- Warnings ----
    if (flagged.length > 0) {
      y += 15;
      if (y > 680) { doc.addPage(); y = 50; }
      doc.rect(50, y, doc.page.width - 100, 20).fill('#fef2f2').stroke('#fca5a5');
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#dc2626').text(`⚠️ Flagged Invoices (${flagged.length})`, 60, y + 4);
      y += 25;
      flagged.slice(0, 5).forEach(inv => {
        doc.fontSize(8).font('Helvetica').fillColor('#333')
           .text(`• Invoice ${inv.invoiceNumber}: ${inv.fraudReasons?.join(', ') || 'Quality issues'}`, 60, y);
        y += 14;
      });
    }
    
    // ---- Footer ----
    doc.fontSize(8).fillColor('#888')
       .text('Generated by GST Saathi AI | gst-saathi.ai | For Official Use Only', 
             50, doc.page.height - 40, { align: 'center', width: doc.page.width - 100 });
    
    doc.end();
  } catch (err) {
    console.error('PDF generation error:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
