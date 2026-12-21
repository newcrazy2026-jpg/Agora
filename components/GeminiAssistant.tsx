
import React, { useState, useEffect, useRef } from 'react';
import { ArtistProfile } from '../types';
import { Icons } from '../constants';
import { getStrategyAdvice, getCreativeSuggestions, getQuickTip, askGemini } from '../src/services/geminiService';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';

interface GeminiAssistantProps {
  artist: ArtistProfile;
  onBack: () => void;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  modelUsed?: string;
}

const GeminiAssistant: React.FC<GeminiAssistantProps> = ({ artist, onBack }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [quickTip, setQuickTip] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<'chat' | 'strategy' | 'creative'>('chat');
  const [strategy, setStrategy] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string | null>(null);
  const [lowLatency, setLowLatency] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchInitialTip = async () => {
      try {
        const tip = await getQuickTip(artist);
        setQuickTip(tip);
      } catch (error) {
        console.error("Error fetching quick tip:", error);
      }
    };
    fetchInitialTip();
  }, [artist]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { role: 'user', content: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await askGemini(artist, input, lowLatency);
      const assistantMsg: Message = { 
        role: 'assistant', 
        content: response, 
        timestamp: Date.now(),
        modelUsed: lowLatency ? 'Gemini 3.1 Flash Lite' : 'Gemini 3.5 Flash'
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (error) {
      console.error("Error asking Gemini:", error);
      const errorMsg: Message = { role: 'assistant', content: "I'm sorry, I'm having trouble connecting to the industry database right now. Please try again later.", timestamp: Date.now() };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetStrategy = async () => {
    setIsLoading(true);
    setActiveMode('strategy');
    try {
      const advice = await getStrategyAdvice(artist);
      setStrategy(advice);
    } catch (error) {
      console.error("Error getting strategy:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetCreative = async () => {
    setIsLoading(true);
    setActiveMode('creative');
    try {
      const creative = await getCreativeSuggestions(artist);
      setSuggestions(creative);
    } catch (error) {
      console.error("Error getting creative suggestions:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#050505] animate-in fade-in duration-500">
      {/* Header */}
      <header className="p-8 border-b border-white/5 flex items-center justify-between bg-zinc-900/20 backdrop-blur-xl sticky top-0 z-10">
        <div className="flex items-center gap-6">
          <button onClick={onBack} className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all">
            <Icons.ArrowLeft />
          </button>
          <div className="space-y-1">
            <h2 className="text-3xl font-black tracking-tighter italic uppercase flex items-center gap-3">
              Agora <span className="text-indigo-500">AI</span>
              <div className="flex gap-1">
                <div className="w-1 h-1 rounded-full bg-indigo-500 animate-pulse" />
                <div className="w-1 h-1 rounded-full bg-indigo-500 animate-pulse delay-75" />
                <div className="w-1 h-1 rounded-full bg-indigo-500 animate-pulse delay-150" />
              </div>
            </h2>
            <p className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.3em]">Advanced Industry Intelligence</p>
          </div>
        </div>

        <div className="flex gap-2">
          <button 
            onClick={() => setActiveMode('chat')}
            className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeMode === 'chat' ? 'bg-indigo-600 text-white' : 'bg-white/5 text-zinc-500 hover:text-white'}`}
          >
            Chat
          </button>
          <button 
            onClick={handleGetStrategy}
            className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeMode === 'strategy' ? 'bg-indigo-600 text-white' : 'bg-white/5 text-zinc-500 hover:text-white'}`}
          >
            Strategy
          </button>
          <button 
            onClick={handleGetCreative}
            className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeMode === 'creative' ? 'bg-indigo-600 text-white' : 'bg-white/5 text-zinc-500 hover:text-white'}`}
          >
            Creative
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <AnimatePresence mode="wait">
          {activeMode === 'chat' && (
            <motion.div 
              key="chat"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 flex flex-col overflow-hidden"
            >
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-8 custom-scroll">
                {messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-40">
                    <div className="w-20 h-20 rounded-3xl bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                      <Icons.Mic size={40} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-black uppercase tracking-widest">How can I help you today?</h3>
                      <p className="text-sm text-zinc-500 max-w-md mx-auto">Ask me about release strategies, marketing tips, or creative ideas for your next project.</p>
                    </div>
                    {quickTip && (
                      <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 max-w-lg">
                        <p className="text-xs font-bold italic text-indigo-400">"{quickTip}"</p>
                      </div>
                    )}
                  </div>
                )}

                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] p-6 rounded-3xl ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-zinc-900/50 border border-white/5 text-zinc-200'}`}>
                      <div className="markdown-body prose prose-invert prose-sm max-w-none">
                        <Markdown>{msg.content}</Markdown>
                      </div>
                      {msg.modelUsed && (
                        <div className="mt-4 pt-3 border-t border-white/5 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-zinc-500">
                          {msg.modelUsed.includes('Lite') ? (
                            <Icons.Zap size={10} className="text-amber-400 animate-pulse" />
                          ) : (
                            <span className="text-indigo-400">✨</span>
                          )}
                          <span>Powered by {msg.modelUsed}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-3xl flex gap-2">
                      <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" />
                      <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce delay-75" />
                      <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce delay-150" />
                    </div>
                  </div>
                )}
              </div>

              {/* Input Area */}
              <div className="p-8 border-t border-white/5 bg-zinc-900/10">
                <div className="max-w-4xl mx-auto space-y-4">
                  <div className="flex items-center justify-between px-2">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setLowLatency(prev => !prev)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border ${
                          lowLatency 
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.1)]' 
                            : 'bg-white/5 border-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <Icons.Zap size={12} className={lowLatency ? 'animate-pulse text-amber-400' : ''} />
                        {lowLatency ? 'Low-Latency Mode Active' : 'Enable Low-Latency (Speed)'}
                      </button>
                      <span className="text-[10px] text-zinc-500 font-medium">
                        {lowLatency 
                          ? 'Uses gemini-3.1-flash-lite for instant, rapid replies.' 
                          : 'Uses gemini-3.5-flash with real-time web grounding.'}
                      </span>
                    </div>
                  </div>

                  <div className="relative">
                    <input 
                      type="text" 
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleSend()}
                      placeholder={lowLatency ? "Ask Agora AI (Low-Latency Mode)..." : "Ask Agora AI (Standard Mode)..."}
                      className="w-full h-16 pl-8 pr-20 rounded-2xl bg-white/[0.03] border border-white/10 font-bold text-lg outline-none focus:border-indigo-500 focus:bg-indigo-500/5 transition-all"
                    />
                    <button 
                      onClick={handleSend}
                      disabled={!input.trim() || isLoading}
                      className="absolute right-3 top-3 w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white hover:bg-indigo-500 transition-all disabled:opacity-50"
                    >
                      <Icons.ArrowLeft className="rotate-180" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeMode === 'strategy' && (
            <motion.div 
              key="strategy"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 overflow-y-auto p-12 custom-scroll"
            >
              <div className="max-w-4xl mx-auto space-y-12">
                <div className="space-y-4">
                  <h3 className="text-5xl font-black tracking-tighter uppercase italic">30-Day Strategy</h3>
                  <p className="text-zinc-500 text-xs font-black uppercase tracking-[0.4em]">Powered by Gemini 3.1 Pro</p>
                </div>

                {isLoading && !strategy ? (
                  <div className="py-32 flex flex-col items-center justify-center space-y-6">
                    <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Analyzing Industry Trends...</p>
                  </div>
                ) : (
                  <div className="glass-card rounded-[3rem] p-12 border-white/10 shadow-2xl">
                    <div className="markdown-body prose prose-invert max-w-none">
                      <Markdown>{strategy || "No strategy generated yet."}</Markdown>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeMode === 'creative' && (
            <motion.div 
              key="creative"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 overflow-y-auto p-12 custom-scroll"
            >
              <div className="max-w-4xl mx-auto space-y-12">
                <div className="space-y-4">
                  <h3 className="text-5xl font-black tracking-tighter uppercase italic">Creative Concepts</h3>
                  <p className="text-zinc-500 text-xs font-black uppercase tracking-[0.4em]">Powered by Gemini 3 Flash</p>
                </div>

                {isLoading && !suggestions ? (
                  <div className="py-32 flex flex-col items-center justify-center space-y-6">
                    <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Brainstorming Concepts...</p>
                  </div>
                ) : (
                  <div className="glass-card rounded-[3rem] p-12 border-white/10 shadow-2xl">
                    <div className="markdown-body prose prose-invert max-w-none">
                      <Markdown>{suggestions || "No suggestions generated yet."}</Markdown>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default GeminiAssistant;
