import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Bot, Send, UserCheck, Sparkles, RefreshCw, FileText, User } from 'lucide-react';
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
  const [isAuthorMode, setIsAuthorMode] = useState(false);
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
  const authorName = selectedBook?.author || 'o Autor';

  // Welcome message
  useEffect(() => {
    let welcomeText = '';
    if (isAuthorMode) {
      welcomeText = selectedBook
        ? `Olá! Eu sou **${selectedBook.author}**, autor do livro **"${selectedBook.title}"**. Pergunta-me qualquer coisa sobre minhas ideias, capítulos ou filosofia contida na obra!`
        : `Olá! Assumi o modo **Fale com o Autor**. Escolha um livro da lista acima para que eu assuma a persona do autor e responda em 1ª pessoa!`;
    } else {
      welcomeText = selectedBook
        ? `Olá! Sou o assistente de IA da DiBook. Estou pronto para tirar dúvidas sobre o livro **"${selectedBook.title}"**. O que gostaria de saber sobre ele?`
        : `Olá! Sou o assistente de IA da DiBook. Posso analisar todos os livros da sua biblioteca e responder a perguntas com base nos textos em PDF. Selecione um livro ou faça sua pergunta!`;
    }

    setMessages([
      {
        id: 'msg_welcome',
        sender: 'ai',
        text: welcomeText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isAuthorMode,
        authorName,
      },
    ]);
  }, [selectedBookId, isAuthorMode]);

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
      // Execute AI search in standard or author persona mode
      const aiResult = await performAISearch(userText, selectedBookId || undefined, isAuthorMode);

      const aiMessage: ChatMessage = {
        id: 'msg_ai_' + Date.now(),
        sender: 'ai',
        text: aiResult.answer,
        citations: aiResult.citations,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isAuthorMode,
        authorName: aiResult.authorName || authorName,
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
      <div className="glass-panel p-6 rounded-3xl bg-[#131722] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Algoritmo RAG Inteligente
            </span>
            {isAuthorMode && (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                Persona do Autor Ativa
              </span>
            )}
          </div>
          <h1 className="font-serif-title text-xl sm:text-2xl font-bold text-white">
            {isAuthorMode ? `Fale com o Autor (${authorName})` : 'Assistente de IA nos Livros'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* MODE TOGGLE SWITCH: ASSISTANTE IA VS FALE COM O AUTOR */}
          <div className="flex bg-black/40 p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setIsAuthorMode(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                !isAuthorMode ? 'bg-amber-500 text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Assistente IA</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAuthorMode(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isAuthorMode ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-md' : 'text-gray-400 hover:text-white'
              }`}
              title="A IA assume a persona do autor do livro e responde em 1ª pessoa"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Fale com o Autor</span>
            </button>
          </div>

          {/* SELECT BOOK FILTER */}
          <select
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
            className="bg-[#0c0e14] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-amber-300 focus:outline-none focus:border-amber-500/50 cursor-pointer max-w-xs font-medium"
          >
            <option value="" className="bg-[#131722] text-white">Todos os livros (Global)</option>
            {books.map((b) => (
              <option key={b.id} value={b.id} className="bg-[#131722] text-white">
                {b.title} ({b.author})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* MESSAGES LIST AREA */}
      <div className="glass-panel p-6 rounded-3xl bg-[#131722]/80 border border-white/10 flex-1 overflow-y-auto flex flex-col gap-4 shadow-xl custom-scrollbar">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
            >
              {/* AVATAR */}
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-md ${
                  isUser
                    ? 'bg-indigo-500 text-white'
                    : msg.isAuthorMode
                    ? 'bg-gradient-to-tr from-amber-500 to-amber-300 text-black font-bold border border-amber-400'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}
              >
                {isUser ? (
                  <User className="w-4 h-4" />
                ) : msg.isAuthorMode ? (
                  <UserCheck className="w-5 h-5 text-black" />
                ) : (
                  <Bot className="w-5 h-5" />
                )}
              </div>

              {/* BUBBLE */}
              <div className={`flex flex-col gap-2 p-4 sm:p-5 rounded-2xl ${
                isUser
                  ? 'bg-indigo-600/20 border border-indigo-500/30 text-white rounded-tr-none'
                  : 'bg-black/40 border border-white/10 text-gray-200 rounded-tl-none'
              }`}>
                {msg.isAuthorMode && !isUser && (
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                    <UserCheck className="w-3 h-3 text-amber-400" />
                    <span>{msg.authorName || 'Autor'} (Em 1ª Pessoa)</span>
                  </span>
                )}

                <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-sans">
                  {msg.text}
                </div>

                {/* CITATIONS / REFERENCES */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-white/10 flex flex-col gap-1.5">
                    <span className="text-[11px] font-semibold text-amber-400 flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      Trechos & Páginas Citadas no PDF:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {msg.citations.map((c, idx) => (
                        <Link
                          key={idx}
                          to={`/read/${c.bookId}`}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-mono bg-amber-500/10 text-amber-300 border border-amber-500/20 hover:bg-amber-500/20 transition-all flex items-center gap-1"
                        >
                          <span>Página {c.pageNumber}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <span className="text-[10px] text-gray-400 text-right font-mono mt-1">{msg.timestamp}</span>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-black/30 border border-white/10 text-amber-400 text-xs mr-auto">
            <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
            <span>{isAuthorMode ? `${authorName} está formulando a resposta...` : 'Pesquisando trechos nas páginas do PDF com IA...'}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* INPUT QUERY FORM */}
      <form onSubmit={handleSendMessage} className="glass-panel p-2.5 rounded-2xl bg-[#131722] border border-white/10 flex items-center gap-2 shrink-0">
        <input
          type="text"
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          placeholder={
            isAuthorMode
              ? `Pergunte diretamente ao autor ${authorName}...`
              : selectedBook
              ? `Faça uma pergunta sobre "${selectedBook.title}"...`
              : 'Pergunte qualquer coisa sobre seus livros em PDF...'
          }
          className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500/50"
        />

        <button
          type="submit"
          disabled={!inputQuery.trim() || isLoading}
          className="p-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black transition-all disabled:opacity-40 cursor-pointer shadow-lg"
        >
          <Send className="w-4 h-4 text-black" />
        </button>
      </form>

    </div>
  );
};
