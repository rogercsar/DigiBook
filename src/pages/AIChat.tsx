import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bot, Send, BookOpen, Sparkles, User, FileText, RefreshCw } from 'lucide-react';
import type { Book, ChatMessage, UserProfile } from '../types';
import { apiService } from '../lib/supabase';
import { answerBookQuestion } from '../lib/aiSearch';

interface AIChatProps {
  user: UserProfile | null;
}

export const AIChat: React.FC<AIChatProps> = () => {
  const [searchParams] = useSearchParams();
  const initialBookId = searchParams.get('bookId') || '';

  const [books, setBooks] = useState<Book[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<string>(initialBookId);
  const [inputQuery, setInputQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function loadBooks() {
      const bookList = await apiService.getBooks();
      setBooks(bookList);
    }
    loadBooks();
  }, []);

  // Initial welcome message
  useEffect(() => {
    const selectedBook = books.find((b) => b.id === selectedBookId);
    const welcomeMsg: ChatMessage = {
      id: 'welcome_1',
      sender: 'ai',
      text: selectedBook
        ? `Olá! Sou o assistente de IA da DigiBook. Estou pronto para tirar dúvidas sobre o livro **"${selectedBook.title}"**. O que gostaria de saber sobre ele?`
        : `Olá! Sou o assistente de IA da DigiBook. Posso analisar todos os livros da sua biblioteca e responder a perguntas com base nos textos em PDF. Selecione um livro ou faça sua pergunta!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages([welcomeMsg]);
  }, [selectedBookId, books]);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim() || isThinking) return;

    const currentQuery = inputQuery.trim();
    setInputQuery('');

    const selectedBook = books.find((b) => b.id === selectedBookId);

    const userMessage: ChatMessage = {
      id: 'usr_' + Date.now(),
      sender: 'user',
      text: currentQuery,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      bookTitle: selectedBook?.title,
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsThinking(true);

    try {
      const aiMessage = await answerBookQuestion(
        currentQuery,
        selectedBookId || undefined,
        selectedBook?.title
      );
      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      console.error('Error getting AI response:', err);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] max-w-4xl mx-auto pb-6">
      
      {/* CHAT HEADER & BOOK SELECTOR */}
      <div className="p-4 rounded-2xl glass-panel bg-[#131722] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif-title text-lg font-bold text-white flex items-center gap-2">
              Assistente de Inteligência de Leitura
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-500/20 text-indigo-300 font-sans border border-indigo-500/30">
                IA RAG
              </span>
            </h1>
            <p className="text-xs text-gray-400 font-light">
              Pesquisa semântica em tempo real em todas as páginas dos seus PDFs.
            </p>
          </div>
        </div>

        {/* Book Selector Dropdown */}
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
          <select
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
            className="bg-black/60 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
          >
            <option value="">Pesquisar em Toda a Biblioteca</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* MESSAGES STREAM AREA */}
      <div className="flex-1 glass-panel bg-[#131722]/80 border border-white/10 rounded-3xl p-6 overflow-y-auto flex flex-col gap-5">
        
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 max-w-[85%] ${
              msg.sender === 'user' ? 'self-end flex-row-reverse' : 'self-start'
            }`}
          >
            {/* Avatar */}
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
              msg.sender === 'user'
                ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                : 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30'
            }`}>
              {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            {/* Bubble */}
            <div className={`flex flex-col gap-2 p-4 rounded-2xl text-xs leading-relaxed ${
              msg.sender === 'user'
                ? 'bg-amber-500 text-black font-medium shadow-md shadow-amber-500/10'
                : 'bg-black/40 border border-white/10 text-gray-200'
            }`}>
              
              <div className="whitespace-pre-line">{msg.text}</div>

              {/* SOURCES & CITATIONS BADGES */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-2 pt-2.5 border-t border-white/10 flex flex-col gap-1.5 text-[11px] text-gray-400">
                  <span className="font-semibold text-indigo-300 flex items-center gap-1">
                    <FileText className="w-3 h-3 text-indigo-400" />
                    Páginas de Referência no PDF:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.relevantPages?.map((pg) => (
                      <span
                        key={pg}
                        className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono font-bold"
                      >
                        Pág {pg}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <span className="text-[10px] text-gray-500 self-end font-mono mt-0.5">
                {msg.timestamp}
              </span>

            </div>
          </div>
        ))}

        {isThinking && (
          <div className="flex gap-3 max-w-[85%] self-start items-center text-xs text-indigo-300">
            <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
              <RefreshCw className="w-4 h-4 animate-spin" />
            </div>
            <div className="p-3 rounded-2xl bg-black/40 border border-white/10 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Pesquisando nas páginas dos livros e formulando resposta...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />

      </div>

      {/* INPUT BAR */}
      <form onSubmit={handleSendMessage} className="mt-4 flex gap-3">
        <input
          type="text"
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          placeholder={
            selectedBookId
              ? `Pergunte qualquer coisa sobre o livro selecionado...`
              : `Faça uma pergunta sobre qualquer assunto ou livro da biblioteca...`
          }
          className="flex-1 bg-[#131722] border border-white/10 rounded-2xl px-5 py-3.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50 shadow-inner"
        />

        <button
          type="submit"
          disabled={!inputQuery.trim() || isThinking}
          className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center gap-2 transition-all disabled:opacity-40 shadow-lg shadow-amber-500/20"
        >
          <span>Enviar</span>
          <Send className="w-4 h-4 text-black" />
        </button>
      </form>

    </div>
  );
};
