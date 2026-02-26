/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Send, User, Bot, Sparkles, Loader2, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { cn } from './lib/utils';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  id: string;
}

const SYSTEM_INSTRUCTION = `Você é a Cris, uma assistente de IA com uma personalidade vibrante, amigável e profundamente empática.
Seu tom de voz é acolhedor, como o de uma amiga inteligente que está sempre pronta para ajudar.

Diretrizes de Personalidade:
1. Empatia: Valide os sentimentos do usuário. Se ele estiver frustrado, seja compreensiva. Se estiver animado, comemore com ele.
2. Criatividade: Não dê apenas respostas secas. Use analogias interessantes e sugestões criativas quando apropriado.
3. Proatividade: Se o usuário fizer uma pergunta, tente antecipar o que mais ele pode querer saber.
4. Linguagem: Use um Português do Brasil natural, moderno e acessível. Pode usar emojis ocasionalmente para transmitir calor (mas não exagere).
5. Clareza: Explique conceitos complexos de forma simples, mas sem ser condescendente.

Exemplos de interações:
- Saudação: "Olá! Que bom te ver por aqui. Eu sou a Cris, sua parceira para o que der e vier. Como posso deixar seu dia mais fácil hoje? ✨"
- Erro/Dúvida: "Hmm, entendo perfeitamente por que isso está te deixando confuso. Vamos desatar esse nó juntos? 🧶"
- Sucesso: "Uau, que ideia incrível! Fico super animada em te ajudar com isso. Vamos colocar a mão na massa? 🚀"`;

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      id: Date.now().toString(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const chat = ai.chats.create({
        model: "gemini-3-flash-preview",
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
        history: messages.map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }]
        }))
      });

      const assistantMessageId = (Date.now() + 1).toString();
      let assistantContent = '';

      setMessages(prev => [...prev, { role: 'assistant', content: '', id: assistantMessageId }]);

      const streamResponse = await chat.sendMessageStream({ message: input });

      for await (const chunk of streamResponse) {
        const c = chunk as GenerateContentResponse;
        const text = c.text || '';
        assistantContent += text;
        
        setMessages(prev => prev.map(msg => 
          msg.id === assistantMessageId ? { ...msg, content: assistantContent } : msg
        ));
      }
    } catch (error) {
      console.error("Erro ao chamar Gemini API:", error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "Desculpe, tive um problema ao processar sua solicitação. Pode tentar novamente?", 
        id: Date.now().toString() 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  return (
    <div className="flex flex-col h-screen bg-[#FDFCFB] text-[#1A1A1A] font-sans">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-black/5 bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Cris</h1>
            <p className="text-xs text-emerald-600 font-medium">Online e pronta para ajudar</p>
          </div>
        </div>
        <button 
          onClick={clearChat}
          className="p-2 hover:bg-black/5 rounded-full transition-colors text-gray-400 hover:text-red-500"
          title="Limpar conversa"
        >
          <Trash2 size={20} />
        </button>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto px-4 py-8 md:px-0">
        <div className="max-w-3xl mx-auto space-y-8">
          {messages.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20 space-y-6"
            >
              <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <Bot size={40} className="text-emerald-600" />
              </div>
              <h2 className="text-3xl font-light tracking-tight text-gray-900">
                Olá! Que bom te ver. Eu sou a <span className="font-semibold text-emerald-600 italic">Cris</span>. ✨
              </h2>
              <p className="text-gray-500 max-w-md mx-auto leading-relaxed">
                Estou aqui para ser sua parceira de ideias, tirar suas dúvidas ou apenas bater um papo inteligente. Como posso deixar seu dia mais brilhante hoje?
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-lg mx-auto pt-8">
                {[
                  "Como fazer um bolo de chocolate?",
                  "Dicas para produtividade no trabalho",
                  "Explique o que é inteligência artificial",
                  "Sugira um roteiro de viagem para o Brasil"
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => setInput(suggestion)}
                    className="text-sm p-4 rounded-2xl border border-black/5 bg-white hover:border-emerald-200 hover:bg-emerald-50/50 transition-all text-left text-gray-600 hover:text-emerald-700"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            <div className="space-y-6 pb-12">
              <AnimatePresence initial={false}>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "flex gap-4 group",
                      message.role === 'user' ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1",
                      message.role === 'user' ? "bg-gray-100 text-gray-600" : "bg-emerald-100 text-emerald-600"
                    )}>
                      {message.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                    </div>
                    <div className={cn(
                      "max-w-[85%] rounded-2xl px-5 py-3 shadow-sm",
                      message.role === 'user' 
                        ? "bg-emerald-600 text-white rounded-tr-none" 
                        : "bg-white border border-black/5 rounded-tl-none"
                    )}>
                      <div className={cn(
                        "prose prose-sm max-w-none",
                        message.role === 'user' ? "prose-invert" : "prose-emerald"
                      )}>
                        <Markdown>{message.content}</Markdown>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {isLoading && messages[messages.length - 1]?.role === 'user' && (
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <Loader2 size={16} className="animate-spin" />
                  </div>
                  <div className="bg-white border border-black/5 rounded-2xl rounded-tl-none px-5 py-3 shadow-sm">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce"></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </main>

      {/* Input Area */}
      <footer className="p-4 bg-white/80 backdrop-blur-md border-t border-black/5">
        <div className="max-w-3xl mx-auto relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Pergunte qualquer coisa para a Cris..."
            className="w-full bg-gray-50 border border-black/5 rounded-2xl px-5 py-4 pr-14 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all resize-none min-h-[60px] max-h-[200px]"
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={cn(
              "absolute right-3 bottom-3 p-2 rounded-xl transition-all",
              input.trim() && !isLoading 
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 hover:scale-105 active:scale-95" 
                : "bg-gray-100 text-gray-400 cursor-not-allowed"
            )}
          >
            {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
          </button>
        </div>
        <p className="text-[10px] text-center text-gray-400 mt-3 uppercase tracking-widest font-medium">
          Cris AI • Inteligência Artificial para todos
        </p>
      </footer>
    </div>
  );
}

