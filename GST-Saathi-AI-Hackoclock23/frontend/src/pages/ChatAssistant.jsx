import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { MessageSquare, Send, RotateCcw, Globe, Bot, HelpCircle, ChevronDown } from 'lucide-react';

const FAQ_QUESTIONS = [
  'How to file GSTR-3B?',
  'What is Input Tax Credit (ITC)?',
  'What are GST late filing penalties?',
  'How to calculate CGST and SGST?',
  'What is the GST registration limit?',
  'What is Reverse Charge Mechanism?',
];

const formatMessage = (text) => {
  // Simple markdown-to-JSX (bold, bullets)
  return text.split('\n').map((line, i) => (
    <span key={i}>
      {line.startsWith('**') ? <strong>{line.replace(/\*\*/g, '')}</strong> : 
       line.startsWith('- ') ? <span>• {line.slice(2)}</span> : 
       line}
      {i < text.split('\n').length - 1 && <br />}
    </span>
  ));
};

const ChatAssistant = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    {
      id: 1, role: 'bot',
      text: user?.languagePreference === 'Kannada'
        ? `ನಮಸ್ಕಾರ ${user?.fullName?.split(' ')[0] || 'ನಿಮಗೆ'}! 🙏 ನಾನು GST ಸಾಥಿ AI. GST ಬಗ್ಗೆ ಏನಾದರೂ ಕೇಳಿ!`
        : `Hi ${user?.fullName?.split(' ')[0] || 'there'}! 👋 I'm GST Saathi AI. Ask me anything about GST — filing, ITC, penalties, GSTR-1, GSTR-3B, and more!`,
      time: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState(user?.languagePreference || 'English');
  const [sessionId] = useState(() => `session_${Date.now()}`);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (messageText = input.trim()) => {
    if (!messageText || loading) return;
    
    const userMsg = { id: Date.now(), role: 'user', text: messageText, time: new Date() };
    setMessages(m => [...m, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/chatbot/ask', {
        message: messageText,
        language,
        sessionId,
        userId: user?.id
      });
      
      const botMsg = { id: Date.now() + 1, role: 'bot', text: data.reply, time: new Date() };
      setMessages(m => [...m, botMsg]);
    } catch (err) {
      const errMsg = { id: Date.now() + 1, role: 'bot', text: '❌ Unable to connect. Please check your connection and try again.', time: new Date(), isError: true };
      setMessages(m => [...m, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([{
      id: Date.now(), role: 'bot',
      text: 'Conversation cleared. How can I help you with GST?',
      time: new Date()
    }]);
  };

  return (
    <div className="flex flex-col h-full p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center shadow-lg">
            <Bot size={20} className="text-white" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-800">GST AI Assistant</h2>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-xs text-slate-400">Online · Powered by Llama 3</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLanguage(l => l === 'English' ? 'Kannada' : 'English')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-all"
          >
            <Globe size={13} />
            {language === 'English' ? 'Switch to ಕನ್ನಡ' : 'Switch to English'}
          </button>
          <button onClick={clearChat} className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all" title="Clear chat">
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* FAQ Quick prompts */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-hide">
        {FAQ_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => sendMessage(q)}
            className="flex-shrink-0 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-600 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-all font-medium"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4 rounded-2xl">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-end gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-fade-in`}>
            {/* Avatar */}
            <div className={`w-8 h-8 rounded-2xl flex-shrink-0 flex items-center justify-center text-white text-xs font-bold
              ${msg.role === 'user' 
                ? 'bg-gradient-to-br from-blue-500 to-indigo-600' 
                : 'bg-gradient-to-br from-purple-500 to-blue-600'}`}
            >
              {msg.role === 'user' ? (user?.fullName?.[0] || 'U') : <Bot size={14} />}
            </div>

            {/* Bubble */}
            <div className={`max-w-lg rounded-2xl px-4 py-3 text-sm leading-relaxed
              ${msg.role === 'user'
                ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-br-sm'
                : msg.isError
                  ? 'bg-red-50 border border-red-200 text-red-700 rounded-bl-sm'
                  : 'bg-white border border-slate-100 shadow-card text-slate-700 rounded-bl-sm'
              }`}
            >
              {msg.role === 'bot' ? formatMessage(msg.text) : msg.text}
              <div className={`text-[10px] mt-1.5 ${msg.role === 'user' ? 'text-blue-200' : 'text-slate-400'}`}>
                {msg.time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {loading && (
          <div className="flex items-end gap-3">
            <div className="w-8 h-8 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center text-white">
              <Bot size={14} />
            </div>
            <div className="bg-white border border-slate-100 shadow-card rounded-2xl rounded-bl-sm px-5 py-3.5">
              <div className="flex gap-1.5">
                {[0, 1, 2].map(i => (
                  <div key={i} className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: `${i * 0.2}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
        <div className="flex items-end gap-3 p-3">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={language === 'Kannada' ? 'GST ಬಗ್ಗೆ ಏನಾದರೂ ಕೇಳಿ...' : 'Ask about GST filing, ITC, penalties, GSTR forms...'}
            rows={1}
            className="flex-1 resize-none border-none outline-none text-sm text-slate-700 placeholder:text-slate-400 bg-transparent py-2 max-h-24"
            style={{ lineHeight: '1.5' }}
          />
          <button
            id="send-chat-btn"
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all flex-shrink-0
              ${input.trim() && !loading
                ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md hover:shadow-lg'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
          >
            <Send size={16} />
          </button>
        </div>
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400">
          Press <kbd className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-500 font-mono text-[9px]">Enter</kbd> to send · <kbd className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-500 font-mono text-[9px]">Shift+Enter</kbd> for new line · AI may make mistakes, verify important information
        </div>
      </div>
    </div>
  );
};

export default ChatAssistant;
