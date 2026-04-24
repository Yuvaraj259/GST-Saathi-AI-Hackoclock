# GST Saathi AI 🚀

GST Saathi AI is a full-stack AI-powered web application designed to automate GST compliance for micro-enterprises in India. It simplifies invoice processing, tax calculation, reconciliation, and filing preparation using cutting-edge AI.

## 🎯 Core Features

- **Handwritten Invoice AI**: OCR extraction using Tesseract.js for both printed and handwritten invoices.
- **Smart Penalty Predictor**: Predicts late filing penalties and interest charges.
- **AI Chat Assistant**: Multilingual (English & Kannada) chatbot powered by Groq (Llama 3).
- **Auto Vendor Reminder**: Twilio-integrated SMS reminders for missing invoices.
- **Ready-to-File Mode**: Instant GSTR-1 and GSTR-3B summaries.
- **Fraud Detection**: Rule-based detection for duplicate or suspicious invoices.
- **Business Dashboard**: Visual insights into sales, ITC, and tax liability.

## ⚙️ Tech Stack

- **Frontend**: React.js, Tailwind CSS, Recharts, Lucide Icons.
- **Backend**: Node.js, Express.js.
- **Database**: MongoDB Atlas.
- **AI/Services**: Tesseract OCR, Groq SDK (Llama 3), Twilio API, PDFKit.

## 🚀 Setup Instructions

### 1. Prerequisites
- Node.js (v18 or higher)
- MongoDB Atlas account
- Groq API Key
- Twilio Account SID & Auth Token

### 2. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure Environment Variables:
   Create a `.env` file in the `backend/` folder (already prepared with demo keys):
   ```env
   PORT=5000
   MONGODB_URI=your_mongodb_uri
   JWT_SECRET=your_secret
   TWILIO_ACCOUNT_SID=your_sid
   TWILIO_AUTH_TOKEN=your_token
   TWILIO_PHONE_NUMBER=your_twilio_number
   GROQ_API_KEY=your_groq_key
   ```
4. Start the server:
   ```bash
   npm run dev
   ```

### 3. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## 🧑‍💻 Usage
- **Register**: Create a new account with your GSTIN.
- **Dashboard**: View your business health at a glance.
- **Upload**: Drop any invoice (image/PDF) to extract tax data.
- **Chat**: Ask the AI about "How to claim ITC?" or "GSTR-3B deadline".
- **Penalty**: Check if you have any upcoming fines and send SMS reminders to yourself.

---
Built with ❤️ for Indian MSMEs.
