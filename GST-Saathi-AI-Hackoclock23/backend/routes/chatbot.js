const express = require('express');
const router = express.Router();
const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const GST_KNOWLEDGE_EN = `You are GST Saathi AI, an expert GST compliance assistant for Indian micro-enterprises. 
You have deep knowledge of:
- All GST forms: GSTR-1, GSTR-2A, GSTR-2B, GSTR-3B, GSTR-9, GSTR-9C
- Input Tax Credit (ITC) rules and reconciliation
- E-invoicing requirements and e-way bills
- RCM (Reverse Charge Mechanism)
- Composition scheme for small businesses
- GST rates for different goods and services (HSN/SAC codes)
- Late filing penalties and interest calculations
- GST registration process and threshold limits
- Invoice requirements under GST
- Tax filing deadlines and due dates

Always provide:
1. Clear, simple explanations suitable for small business owners
2. Specific actionable steps
3. Relevant deadlines and amounts where applicable
4. References to official GSTN portal when helpful

Keep responses concise and practical.`;

const GST_KNOWLEDGE_KN = `ನೀವು GST ಸಾಥಿ AI, ಭಾರತೀಯ ಸಣ್ಣ ಉದ್ಯಮಗಳಿಗಾಗಿ GST ಅನುಸರಣೆ ಸಹಾಯಕ.
ನಿಮಗೆ GST ಕಾಯ್ದೆ, ತೆರಿಗೆ ಗಣನೆ, GSTR ಫಾರ್ಮ್‌ಗಳು, ITC ಮತ್ತು ಪೆನಾಲ್ಟಿ ಬಗ್ಗೆ ತಿಳಿದಿದೆ.
ಯಾವಾಗಲೂ ಕನ್ನಡದಲ್ಲಿ ಸ್ಪಷ್ಟ ಮತ್ತು ಸರಳ ಉತ್ತರ ನೀಡಿ.`;

// Conversation history (in-memory, per session)
const conversationHistory = new Map();

router.post('/ask', async (req, res) => {
  try {
    const { message, language, sessionId, userId } = req.body;

    if (!message?.trim()) {
      return res.status(400).json({ message: 'Please enter a message' });
    }

    const key = sessionId || userId || 'default';
    if (!conversationHistory.has(key)) {
      conversationHistory.set(key, []);
    }

    const history = conversationHistory.get(key);

    const systemPrompt = language === 'Kannada' ? GST_KNOWLEDGE_KN : GST_KNOWLEDGE_EN;

    // Keep last 10 messages for context
    const recentHistory = history.slice(-10);

    const messages = [
      { role: 'system', content: systemPrompt },
      ...recentHistory,
      { role: 'user', content: message }
    ];

    const completion = await groq.chat.completions.create({
      messages,
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 1024,
    });

    const reply = completion.choices[0]?.message?.content || "I'm sorry, I couldn't process that.";

    // Save to history
    history.push({ role: 'user', content: message });
    history.push({ role: 'assistant', content: reply });

    // Limit history size
    if (history.length > 30) {
      conversationHistory.set(key, history.slice(-20));
    }

    res.json({
      reply,
      sessionId: key,
      tokensUsed: completion.usage?.total_tokens || 0
    });
  } catch (err) {
    console.error('Groq Error:', err);

    // Fallback responses for common GST questions
    const fallbacks = {
      'gstr': 'GSTR-1 is filed monthly/quarterly for outward supplies. GSTR-3B is the monthly return for tax payment. Both can be filed on the GSTN portal (gst.gov.in).',
      'itc': 'Input Tax Credit (ITC) allows you to claim tax paid on purchases against tax collected on sales. Use GSTR-2B for reconciliation.',
      'penalty': 'Late filing penalty is ₹50/day (₹25 CGST + ₹25 SGST) for regular returns, maximum ₹5000. Interest @18% p.a. applies on unpaid tax.',
      'due date': 'GSTR-1 is due by 11th of next month. GSTR-3B is due by 20th of next month.',
      default: 'I encountered a technical issue. Please try again. For detailed GST information, visit gst.gov.in or call 1800-103-4786.'
    };

    const lowerMsg = req.body.message?.toLowerCase() || '';
    let fallback = fallbacks.default;
    for (const [key, value] of Object.entries(fallbacks)) {
      if (lowerMsg.includes(key)) { fallback = value; break; }
    }

    res.json({ reply: fallback, isOffline: true });
  }
});

// Clear conversation history
router.delete('/history/:sessionId', (req, res) => {
  conversationHistory.delete(req.params.sessionId);
  res.json({ message: 'Conversation history cleared' });
});

// Pre-built FAQ answers
router.get('/faq', (req, res) => {
  const faqs = [
    { q: 'What is GSTR-3B?', a: 'GSTR-3B is a monthly self-declaration return that includes summary of outward supplies, ITC, and tax payment. It is due by 20th of next month.' },
    { q: 'How to file GSTR-1?', a: 'GSTR-1 contains details of all outward supplies (sales). File by 11th monthly or quarterly for QRMP scheme businesses.' },
    { q: 'What is ITC?', a: 'Input Tax Credit allows businesses to reduce tax liability by claiming credit for GST paid on purchases, provided the purchase is for business use.' },
    { q: 'What is HSN code?', a: 'Harmonised System of Nomenclature code classifies goods for tax purposes. Mandatory for turnover > ₹5 crore (6 digits) and > ₹1.5 crore (4 digits).' },
    { q: 'What is the GST registration limit?', a: 'Mandatory GST registration if annual turnover exceeds ₹40 lakh (goods) or ₹20 lakh (services). In special category states, limit is ₹20 lakh / ₹10 lakh.' },
    { q: 'What is RCM?', a: 'Under Reverse Charge Mechanism (RCM), the buyer pays GST instead of the seller. Applies for specific goods/services like legal services, transport, etc.' },
  ];
  res.json(faqs);
});

module.exports = router;
