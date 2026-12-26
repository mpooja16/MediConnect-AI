import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Sparkles, AlertTriangle } from 'lucide-react';
import aiApi from '../../api/aiApi';

/**
 * mode: 'health-assistant' | 'faq' — determines which backend endpoint (and
 * therefore which system prompt/safety boundary from Part 9) this widget talks to.
 */
const ChatWidget = ({ mode = 'health-assistant' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        mode === 'health-assistant'
          ? "Hi! I'm your MediConnect AI Health Assistant. I can help with general health questions and guide you to book with the right specialist. For anything urgent, please contact a doctor directly or call emergency services."
          : "Hi! I'm here to help with questions about using MediConnect AI — booking, records, prescriptions, and more.",
      isAiGenerated: true,
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isSending) return;

    const userMessage = { role: 'user', content: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsSending(true);

    try {
      let response;
      if (mode === 'health-assistant') {
        // Send recent history for conversational context (Part 9's build()
        // function slices to the last 6 turns server-side regardless)
        const history = [...messages, userMessage].map((m) => ({ role: m.role, content: m.content }));
        const { data } = await aiApi.chatWithAssistant(trimmed, history);
        response = data.data;
      } else {
        const { data } = await aiApi.askFAQ(trimmed);
        response = data.data;
      }

      setMessages((prev) => [...prev, { role: 'assistant', content: response.response, isAiGenerated: response.isAiGenerated }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: "I'm having trouble connecting right now. Please try again in a moment.",
          isAiGenerated: false,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Floating trigger button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-primary-600 hover:bg-primary-700 text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105 z-40"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>

      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 max-w-[calc(100vw-3rem)] h-[520px] bg-white rounded-2xl shadow-card-hover border border-neutral-200 flex flex-col z-40 animate-slide-up">
          {/* Header */}
          <div className="px-4 py-3 border-b border-neutral-100 flex items-center gap-2 bg-primary-600 rounded-t-2xl">
            <Sparkles className="w-4 h-4 text-white" />
            <p className="text-sm font-semibold text-white">
              {mode === 'health-assistant' ? 'Health Assistant' : 'Help Center'}
            </p>
          </div>

          {/* Emergency disclaimer banner — always visible for health assistant mode, not
              just mentioned in the first message, since users may not scroll back up to see it */}
          {mode === 'health-assistant' && (
            <div className="px-3 py-2 bg-amber-50 border-b border-amber-100 flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-700 leading-tight">
                Not a substitute for professional medical advice. For emergencies, call emergency services immediately.
              </p>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm ${
                    msg.role === 'user'
                      ? 'bg-primary-600 text-white rounded-br-sm'
                      : 'bg-neutral-100 text-neutral-800 rounded-bl-sm'
                  }`}
                >
                  {msg.content}
                  {msg.role === 'assistant' && msg.isAiGenerated === false && (
                    <p className="text-[10px] mt-1 opacity-60 italic">Automated response</p>
                  )}
                </div>
              </div>
            ))}
            {isSending && (
              <div className="flex justify-start">
                <div className="bg-neutral-100 rounded-2xl rounded-bl-sm px-3.5 py-2.5 flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-1.5 h-1.5 bg-neutral-400 rounded-full animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-neutral-100 flex gap-2">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message..."
              className="flex-1 resize-none rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isSending}
              className="w-9 h-9 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatWidget;