const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:3000'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/invoices', require('./routes/invoices'));
app.use('/api/chatbot', require('./routes/chatbot'));
app.use('/api/reminders', require('./routes/reminders'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/penalty', require('./routes/penalty'));
app.use('/api/vendors', require('./routes/vendors'));

app.get('/', (req, res) => {
  res.json({ 
    message: 'GST Saathi AI Backend v2.0 is running!',
    version: '2.0.0',
    features: ['OCR Invoice Processing', 'AI Chatbot (Groq)', 'Penalty Predictor', 'Vendor Reminders', 'PDF Reports', 'Fraud Detection']
  });
});

app.listen(PORT, () => {
  console.log(`🚀 GST Saathi AI Server running on port ${PORT}`);
});
