import React, { useState, useRef, useEffect } from 'react';
import { Send, Phone, Info, MapPin, Search, AlertCircle, Menu, X, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { mboaService } from './services/geminiService';
import { cn } from './lib/utils';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Salut ! C'est Mboa Santé, ton docta du kwatt. Comment ça va aujourd'hui ? Si c'est chaud, dis-moi direct !",
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.sender === 'user' ? 'user' as const : 'model' as const,
        parts: [{ text: m.text }]
      }));

      const responseText = await mboaService.chat(input, history);

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: responseText,
        sender: 'bot',
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#f0f2f5] font-sans text-slate-900">
      {/* Header */}
      <header className="bg-[#00a884] text-white p-3 flex items-center justify-between shadow-md z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center overflow-hidden border-2 border-white/30">
            <User className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Mboa Santé</h1>
            <p className="text-xs text-emerald-100 italic">Le Docta du kwatt 🇨🇲</p>
          </div>
        </div>
        <div className="flex gap-4">
          <Phone className="w-5 h-5 cursor-pointer hover:text-emerald-100 transition-colors" />
          <Info className="w-5 h-5 cursor-pointer hover:text-emerald-100 transition-colors" />
        </div>
      </header>

      {/* Chat Area */}
      <main 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] bg-repeat"
      >
        <div className="max-w-2xl mx-auto space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={cn(
                  "flex w-full",
                  msg.sender === 'user' ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] px-3 py-2 rounded-lg shadow-sm relative text-sm md:text-base",
                    msg.sender === 'user' 
                      ? "bg-[#dcf8c6] text-slate-800 rounded-tr-none" 
                      : "bg-white text-slate-800 rounded-tl-none"
                  )}
                >
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                  </div>
                  <div className="text-[10px] text-slate-400 text-right mt-1">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="bg-white px-4 py-2 rounded-lg shadow-sm text-slate-400 text-sm italic">
                Mboa Santé réfléchit...
              </div>
            </motion.div>
          )}
        </div>
      </main>

      {/* Input Area */}
      <footer className="bg-[#f0f2f5] p-3 border-t border-slate-200">
        <div className="max-w-2xl mx-auto flex items-center gap-2">
          <div className="flex-1 bg-white rounded-full px-4 py-2 flex items-center shadow-sm border border-slate-200">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Écris ton souci ici..."
              className="flex-1 outline-none text-slate-800 placeholder:text-slate-400"
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={cn(
              "w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-md",
              input.trim() && !isLoading 
                ? "bg-[#00a884] text-white hover:bg-[#008f70] active:scale-95" 
                : "bg-slate-300 text-slate-500 cursor-not-allowed"
            )}
          >
            <Send className="w-5 h-5 ml-0.5" />
          </button>
        </div>
      </footer>

      {/* Emergency Quick Access */}
      <div className="absolute bottom-20 right-4 flex flex-col gap-2">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="bg-red-500 text-white p-3 rounded-full shadow-lg flex items-center justify-center"
          title="Urgence"
          onClick={() => setInput("C'est une urgence ! Je ne me sens pas bien du tout.")}
        >
          <AlertCircle className="w-6 h-6" />
        </motion.button>
      </div>
    </div>
  );
}
