<h1 align="center">GST Saathi AI 🚀</h1>

<p align="center">
  <strong>An Intelligent, End-to-End GST Compliance & Reconciliation Platform for Indian Businesses.</strong><br>
  Built for the AI Hack-o-Clock Hackathon.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/Twilio-F22F46?style=for-the-badge&logo=Twilio&logoColor=white" />
</p>

---

## 📌 Problem Statement
Small and medium-sized businesses (SMBs) in India struggle with complex GST compliance, delayed vendor invoice reconciliations, and unpredictable penalties due to filing errors. 

**GST Saathi AI** solves this by completely automating the invoice ingestion pipeline, running dynamic AI fraud detection, predicting potential tax penalties, and enabling 1-click professional tax return generation.

---

## ✨ Key Features

* **🧠 Smart Invoice Processing (OCR & CSV)**
  * Upload bulk CSVs, digital PDFs, or handwritten image receipts.
  * *AI Fraud Engine:* Dynamically flags Invalid GSTINs, mathematical tax mismatches, unusually high transaction amounts, and duplicate invoices in real-time.
* **📱 Automated Vendor Reminders**
  * Seamless Twilio integration.
  * Send instant or scheduled SMS reminders to vendors to upload their pending invoices directly to their phones.
* **📄 1-Click Tax Return Generation**
  * Instantly calculate total Input Tax Credit (ITC) and Net Tax Payable.
  * Generate and download professional, highly-detailed Draft PDF Reports for **GSTR-1** and **GSTR-3B** in official government formats.
* **📉 AI Penalty Predictor**
  * Machine learning algorithms estimate your risk of receiving a GST notice based on late filings, ITC mismatches, and historical compliance scores.
* **💬 Multilingual AI Chat Assistant**
  * Powered by **Groq API** for hyper-fast inference.
  * Supports localized queries in both **English** and **Kannada**, giving users direct tax advice and compliance guidance.

---

## 🛠️ Tech Stack

### Frontend
* **Framework:** React.js (Vite)
* **Styling:** Vanilla CSS & Tailwind CSS
* **PDF Generation:** jsPDF & jspdf-autotable
* **Icons:** Lucide-React

### Backend
* **Server:** Node.js with Express.js
* **Database:** MongoDB (Mongoose)
* **Authentication:** JWT (JSON Web Tokens)
* **SMS Gateway:** Twilio API
* **AI Integration:** Groq SDK 

---

## 🚀 Installation & Local Setup

### 1. Clone the repository
```bash
git clone https://github.com/Yuvaraj259/GST-Saathi-AI-Hackoclock.git
cd GST-Saathi-AI-Hackoclock
```

### 2. Setup the Backend
```bash
cd backend
npm install
```
Create a `.env` file in the `backend` directory and add your credentials:
```env
PORT=5001
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_phone
GROQ_API_KEY=your_groq_api_key
```
Start the backend server:
```bash
npm start
```

### 3. Setup the Frontend
Open a new terminal window:
```bash
cd frontend
npm install
```
Create a `.env` file in the `frontend` directory:
```env
VITE_API_URL=http://localhost:5001
```
Start the development server:
```bash
npm run dev
```

---

## 🌐 Live Demo
* **Frontend (Vercel):** *[Insert your Vercel URL here]*
* **Backend (Render):** *[Insert your Render URL here]*

---

<p align="center">
  <i>Built with ❤️ for the Hack-o-Clock Hackathon</i>
</p>
