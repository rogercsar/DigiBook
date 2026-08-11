import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Bot, Send, User, Sparkles, RefreshCw, FileText } from 'lucide-react';
import type { Book, ChatMessage, UserProfile } from '../types';
import { apiService } from '../lib/supabase';
import { performAISearch } from '../lib/aiSearch';

interface AIChatProps {
  user: UserProfile | null;
}

export const AIChat: React.FC<AIChatProps> = () => {
  const [searchParams] = useSearchParams();
  const initialBookId = searchParams.get('bookId') || '';

  const [books, setBooks] = useState<Book[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<string>(initialBookId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function loadBooks() {
      try {
        const list = await apiService.getBooks();
        setBooks(list);
      } catch (err) {
        console.error('Error loading books for AI Chat:', err);
      }
    }
    loadBooks();
  }, []);

  const selectedBook = books.find((b) => b.id === selectedBookId);

  // Welcome message
  useEffect(() => {
    const welcomeText = selectedBook
      ? `Olá! Sou o assistente de IA da DiBook. Estou pronto para tirar dúvidas sobre o livro **"${selectedBook.title}"**. O que gostaria de saber sobre ele?`
      : `Olá! Sou o assistente de IA da DiBook. Posso analisar todos os livros da sua biblioteca e responder a perguntas com base nos textos em PDF. Selecione um livro ou faça sua pergunta!`;

    setMessages([
      {
        id: 'msg_welcome',
        sender: 'ai',
        text: welcomeText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [selectedBookId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim() || isLoading) return;

    const userText = inputQuery.trim();
    setInputQuery('');

    const userMessage: ChatMessage = {
      id: 'msg_' + Date.now(),
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      // Execute AI text search algorithm across PDF chunks
      const aiResult = await performAISearch(userText, selectedBookId || undefined);

      const aiMessage: ChatMessage = {
        id: 'msg_ai_' + Date.now(),
        sender: 'ai',
        text: aiResult.answer,
        citations: aiResult.citations,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err: any) {
      console.error('Error processing AI response:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: 'msg_err_' + Date.now(),
          sender: 'ai',
          text: 'Desculpe, ocorreu um erro ao consultar as informações nos arquivos PDF. Tente reformular sua pergunta.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 h-[calc(100vh-100px)] max-w-5xl mx-auto pb-4">
      
      {/* HEADER BAR */}
      <div className="glass-panel p-6 rounded-3xl bg-[#131722] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            Algoritmo RAG Inteligente
          </span>
          <h1 className="font-serif-title text-2xl font-bold text-white">Assistente de IA nos Livros</h1>
        </div>

        {/* SELECT BOOK FILTER */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400 font-medium hidden sm:inline">Consultar no livro:</span>
          <select
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
            className="bg-black/60 border border-white/10 rounded-xl px-4 py-2 text-xs text-amber-400 font-semibold focus:outline-none focus:border-amber-500/50 cursor-pointer"
          >
            <option value="">Todos os Livros do Acervo</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title} ({b.author})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* MESSAGES CHAT CONTAINER */}
      <div className="flex-1 glass-panel p-6 rounded-3xl bg-[#0c0e14] border border-white/10 overflow-y-auto flex flex-col gap-4 shadow-inner">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 max-w-2xl ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
          >
            {/* AVATAR */}
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-md ${
                msg.sender === 'user'
                  ? 'bg-amber-500 text-black'
                  : 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
              }`}
            >
              {msg.sender === 'user' ? (
                <User className="w-5 h-5" />
              ) : (
                <Bot className="w-5 h-5" />
              )}
            </div>

            {/* BUBBLE CONTENT */}
            <div
              className={`p-4 rounded-2xl text-xs leading-relaxed flex flex-col gap-3 shadow-md ${
                msg.sender === 'user'
                  ? 'bg-amber-500/15 text-amber-100 border border-amber-500/20 rounded-tr-none'
                  : 'bg-[#131722] text-gray-200 border border-white/10 rounded-tl-none'
              }`}
            >
              <div className="whitespace-pre-line font-light">{msg.text}</div>

              {/* PAGE CITATIONS */}
              {msg.citations && msg.citations.length > 0 && (
                <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    Fontes Citadas nos Livros:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {msg.citations.map((cite, idx) => (
                      <Link
                        key={idx}
                        to={`/read/${cite.bookId}?page=${cite.pageNumber}`}
                        className="px-2.5 py-1 rounded-lg bg-black/40 hover:bg-amber-500/20 text-amber-300 border border-white/10 text-[10px] font-mono flex items-center gap-1 transition-colors"
                      >
                        <span>Página {cite.pageNumber}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <span className="text-[9px] text-gray-500 self-end font-mono -mb-1">{msg.timestamp}</span>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 max-w-xs">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0 animate-pulse">
              <Bot className="w-5 h-5" />
            </div>
            <div className="p-4 rounded-2xl bg-[#131722] text-xs text-gray-400 border border-white/10 flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
              <span>Pesquisando nas páginas em PDF...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* INPUT FORM */}
      <form onSubmit={handleSendMessage} className="relative shrink-0">
        <input
          type="text"
          placeholder={
            selectedBook
              ? `Pergunte qualquer coisa sobre o livro "${selectedBook.title}"...`
              : 'Pergunte algo sobre os livros cadastrados na sua biblioteca...'
          }
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          className="w-full bg-[#131722] border border-white/10 rounded-2xl pl-5 pr-14 py-4 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50 shadow-2xl transition-all"
        />

        <button
          type="submit"
          disabled={!inputQuery.trim() || isLoading}
          className="absolute right-2.5 top-2.5 p-2.5 rounded-xl bg-amber-500 text-black hover:bg-amber-400 transition-all disabled:opacity-30 disabled:hover:bg-amber-500 shadow-md shadow-amber-500/20"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

    </div>
  );
};
