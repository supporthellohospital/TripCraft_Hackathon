import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Sparkles } from 'lucide-react';
import { startAIChatSession, buildTripContext } from '../utils/api';
import type { Database } from '../lib/database.types';
import type { ChatSession } from '@google/generative-ai';

type Trip = Database['public']['Tables']['trips']['Row'];
type Day = Database['public']['Tables']['days']['Row'];
type Activity = Database['public']['Tables']['activities']['Row'];

interface Message {
    role: 'user' | 'model';
    content: string;
}

interface AITripAssistantProps {
    trip: Trip;
    days: Day[];
    activities: Activity[];
}

const SUGGESTED_PROMPTS = [
    'What should I not miss on this trip?',
    'Replan Day 2 — I want more food experiences',
    'Is my Day 1 schedule realistic timing-wise?',
    'Suggest a backup plan if it rains'
];

export const AITripAssistant: React.FC<AITripAssistantProps> = ({ trip, days, activities }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [chatSession, setChatSession] = useState<ChatSession | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    useEffect(() => {
        if (isOpen && inputRef.current) {
            // Short delay to ensure transition is complete
            const timer = setTimeout(() => {
                inputRef.current?.focus();
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    const handleSend = async (text: string) => {
        if (!text.trim() || isLoading) return;

        const userMessage: Message = { role: 'user', content: text };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            console.log('AI Trip Assistant: Sending message...', text);
            let currentSession = chatSession;
            if (!currentSession) {
                console.log('AI Trip Assistant: Initializing new session');
                const context = buildTripContext(trip, days, activities);
                currentSession = startAIChatSession(context);
                setChatSession(currentSession);
            }

            const result = await currentSession.sendMessageStream(text);
            console.log('AI Trip Assistant: Stream started');

            let aiMessageContent = '';
            // Add a placeholder message for the AI response
            setMessages(prev => [...prev, { role: 'model', content: '' }]);

            for await (const chunk of result.stream) {
                try {
                    const chunkText = chunk.text();
                    if (chunkText) {
                        aiMessageContent += chunkText;
                        setMessages(prev => {
                            const others = prev.slice(0, -1);
                            return [...others, { role: 'model', content: aiMessageContent }];
                        });
                    }
                } catch (chunkErr) {
                    console.warn('AI Trip Assistant: Error processing chunk', chunkErr);
                }
            }
            console.log('AI Trip Assistant: Stream completed');
        } catch (error) {
            console.error('AI Trip Assistant: Chat error details:', error);
            setMessages(prev => [...prev, { role: 'model', content: 'Sorry, I encountered an error. Please try again.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
            {/* Chat Panel */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 30, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 30, scale: 0.95 }}
                        className="mb-4 w-[380px] h-[520px] bg-white rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.15)] flex flex-col overflow-hidden border border-gray-100"
                    >
                        {/* Header */}
                        <div className="px-6 py-5 bg-gray-50/50 border-b border-gray-100 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
                                    <Sparkles className="w-5 h-5 text-primary" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-black text-gray-900">TripCraft AI</h3>
                                    <p className="text-[10px] font-bold text-gray-400 truncate max-w-[150px]">{trip.title}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Messages Area */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-4 scroll-smooth hide-scrollbar bg-white">
                            {messages.length === 0 && (
                                <div className="space-y-6">
                                    <div className="p-5 bg-primary/5 rounded-[1.5rem] border border-primary/10">
                                        <p className="text-sm text-gray-700 leading-relaxed">
                                            Hi! I'm your **TripCraft Assistant**. I know everything about your **{trip.destination}** trip. How can I help you today?
                                        </p>
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Suggested for you</p>
                                        <div className="grid grid-cols-1 gap-2">
                                            {SUGGESTED_PROMPTS.map((prompt) => (
                                                <button
                                                    key={prompt}
                                                    onClick={() => handleSend(prompt)}
                                                    className="text-left px-4 py-3 bg-gray-50 hover:bg-white hover:border-primary/30 hover:shadow-sm rounded-2xl text-xs font-bold text-gray-600 border border-gray-100 transition-all"
                                                >
                                                    {prompt}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {messages.map((msg, idx) => (
                                <div
                                    key={idx}
                                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div className={`max-w-[85%] px-5 py-3.5 rounded-[1.5rem] text-sm leading-relaxed ${msg.role === 'user'
                                        ? 'bg-primary text-white shadow-lg shadow-primary/10 rounded-tr-none'
                                        : 'bg-white border border-gray-100 text-gray-800 shadow-sm rounded-tl-none'
                                        }`}>
                                        {msg.content}
                                    </div>
                                </div>
                            ))}

                            {isLoading && messages[messages.length - 1]?.role === 'user' && (
                                <div className="flex justify-start">
                                    <div className="bg-white border border-gray-100 px-5 py-3.5 rounded-[1.5rem] rounded-tl-none shadow-sm flex gap-1.5 items-center">
                                        <motion.span
                                            animate={{ scale: [1, 1.2, 1] }}
                                            transition={{ duration: 1, repeat: Infinity }}
                                            className="w-1.5 h-1.5 bg-primary/40 rounded-full"
                                        />
                                        <motion.span
                                            animate={{ scale: [1, 1.2, 1] }}
                                            transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                                            className="w-1.5 h-1.5 bg-primary/40 rounded-full"
                                        />
                                        <motion.span
                                            animate={{ scale: [1, 1.2, 1] }}
                                            transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                                            className="w-1.5 h-1.5 bg-primary/40 rounded-full"
                                        />
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Bar */}
                        <div className="p-4 bg-gray-50/50 border-t border-gray-100">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSend(input);
                                }}
                                className="flex items-center gap-2 bg-white rounded-2xl p-1.5 border border-gray-200 focus-within:border-primary/30 focus-within:ring-4 focus-within:ring-primary/5 transition-all shadow-sm"
                            >
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder="Ask about your trip..."
                                    className="flex-1 border-none bg-transparent px-3 py-2 text-sm focus:ring-0 placeholder:text-gray-400 font-bold text-gray-700"
                                />
                                <button
                                    type="submit"
                                    disabled={!input.trim() || isLoading}
                                    className="p-2.5 bg-primary text-white rounded-xl shadow-lg shadow-primary/20 disabled:opacity-50 disabled:grayscale transition-all hover:scale-105 active:scale-95"
                                >
                                    <Send className="w-4 h-4" />
                                </button>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Floating Action Button */}
            <motion.button
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center gap-3 px-6 py-4 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.15)] font-black text-sm transition-all ${isOpen ? 'bg-white text-gray-900' : 'bg-primary text-white'
                    }`}
            >
                {isOpen ? <X className="w-5 h-5 text-primary" /> : <MessageSquare className="w-5 h-5" />}
                <span>{isOpen ? 'Close Assistant' : 'Ask AI Assistant'}</span>
                {!isOpen && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-secondary rounded-full border-2 border-white animate-pulse" />
                )}
            </motion.button>
        </div>
    );
};
