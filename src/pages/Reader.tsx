import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Clock,
  Maximize, Minimize, Eye, Bookmark, Plus, Trash2, X, Sparkles,
  Users, Hand, Send, Radio
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Book, UserProfile, BookHighlight, BookNote } from '../types';
import { apiService, supabase } from '../lib/supabase';
import { formatReadingTime } from '../lib/pdfUtils';
import confetti from 'canvas-confetti';

// Configure PDF.js worker locally via Vite asset URL
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

interface ReaderProps {
  user: UserProfile | null;
}

interface TextItemOverlay {
  text: string;
  left: number;
  top: number;
  fontSize: number;
}

interface LiveReaderUser {
  user_id: string;
  user_name: string;
  user_avatar?: string;
  current_page: number;
  hand_raised: boolean;
}

interface LiveChatMessage {
  id: string;
  user_name: string;
  user_avatar?: string;
  text: string;
  page_number: number;
  timestamp: string;
}

interface FloatingEmoji {
  id: string;
  emoji: string;
  user_name: string;
  x: number;
}

export const Reader: React.FC<ReaderProps> = ({ user }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [book, setBook] = useState<Book | null>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [scale, setScale] = useState(1.4);
  const [readingSeconds, setReadingSeconds] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isCompleted, setIsCompleted] = useState(false);
  const [themeMode, setThemeMode] = useState<'dark' | 'sepia' | 'light'>('dark');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isZenMode, setIsZenMode] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  // Text Overlay Layer for Interactive Mouse Selection
  const [pageTextItems, setPageTextItems] = useState<TextItemOverlay[]>([]);
  const [selectedTextPopup, setSelectedTextPopup] = useState<{ text: string; x: number; y: number } | null>(null);

  // Notes & Highlights Drawer State
  const [showNotesDrawer, setShowNotesDrawer] = useState(false);
  const [activeTab, setActiveTab] = useState<'highlights' | 'notes'>('highlights');
  const [highlights, setHighlights] = useState<BookHighlight[]>([]);
  const [notes, setNotes] = useState<BookNote[]>([]);
  const [newNoteInput, setNewNoteInput] = useState('');
  const [newHighlightInput, setNewHighlightInput] = useState('');

  // 👥 REAL-TIME CO-READING & LIVE CHAT STATE
  const [showLiveChatDrawer, setShowLiveChatDrawer] = useState(false);
  const [activeCoReaders, setActiveCoReaders] = useState<LiveReaderUser[]>([]);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [handRaiseNotice, setHandRaiseNotice] = useState<{ user_name: string; time: number } | null>(null);
  const [liveMessages, setLiveMessages] = useState<LiveChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<any>(null);
  const secondsRef = useRef(0);
  const realtimeChannelRef = useRef<any>(null);

  // Touch Swipe Gesture Refs
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    secondsRef.current = readingSeconds;
  }, [readingSeconds]);

  // 1. Fetch Book & Load PDF Document
  useEffect(() => {
    async function initReader() {
      if (!id || !user) return;
      setIsLoading(true);
      setRenderError(null);

      try {
        const fetchedBook = await apiService.getBookById(id);
        if (!fetchedBook) {
          navigate('/books');
          return;
        }

        setBook(fetchedBook);

        // Fetch user progress
        const progress = await apiService.getReadingProgress(fetchedBook.id, user.id);
        if (progress) {
          setCurrentPage(progress.current_page || 1);
          setIsCompleted(progress.is_completed || false);
        }

        // Fetch highlights and notes
        loadHighlightsAndNotes(fetchedBook.id, user.id);

        if (!fetchedBook.file_url) {
          setRenderError('Endereço do PDF não encontrado.');
          return;
        }

        // Robust PDF loading via ArrayBuffer
        let loadingTask;
        if (fetchedBook.file_url.startsWith('data:')) {
          const base64 = fetchedBook.file_url.split(',')[1];
          const raw = atob(base64);
          const array = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i++) array[i] = raw.charCodeAt(i);
          loadingTask = pdfjsLib.getDocument({ data: array.buffer });
        } else {
          loadingTask = pdfjsLib.getDocument({ url: fetchedBook.file_url } as any);
        }

        const doc = await loadingTask.promise;
        setPdfDoc(doc);
        setTotalPages(doc.numPages);
      } catch (err: any) {
        console.error('Error loading PDF document:', err);
        setRenderError('Não foi possível carregar o arquivo PDF. Verifique o arquivo enviado.');
      } finally {
        setIsLoading(false);
      }
    }

    initReader();
  }, [id, user, navigate]);

  // 👥 2. SUPABASE REALTIME CO-READING CHANNEL SUBSCRIPTION
  useEffect(() => {
    if (!id || !user) return;

    const channelName = `co_reading_${id}`;
    const channel = supabase.channel(channelName, {
      config: {
        presence: { key: user.id },
      },
    });

    realtimeChannelRef.current = channel;

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const readers: LiveReaderUser[] = [];
        Object.values(state).forEach((presences: any) => {
          presences.forEach((p: any) => {
            if (p.user_id && p.user_id !== user.id) {
              readers.push(p);
            }
          });
        });
        setActiveCoReaders(readers);
      })
      .on('broadcast', { event: 'chat' }, (payload) => {
        if (payload?.payload) {
          setLiveMessages((prev) => [payload.payload, ...prev]);
        }
      })
      .on('broadcast', { event: 'reaction' }, (payload) => {
        if (payload?.payload) {
          triggerFloatingEmoji(payload.payload.emoji, payload.payload.user_name);
        }
      })
      .on('broadcast', { event: 'hand_raise' }, (payload) => {
        if (payload?.payload?.hand_raised) {
          setHandRaiseNotice({ user_name: payload.payload.user_name, time: Date.now() });
          confetti({ particleCount: 35, spread: 50, origin: { y: 0.2 } });
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: user.id,
            user_name: user.full_name,
            user_avatar: user.avatar_url,
            current_page: currentPage,
            hand_raised: isHandRaised,
          });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, user, currentPage, isHandRaised]);

  // Update presence track on page or hand raise change
  useEffect(() => {
    if (realtimeChannelRef.current && user) {
      realtimeChannelRef.current.track({
        user_id: user.id,
        user_name: user.full_name,
        user_avatar: user.avatar_url,
        current_page: currentPage,
        hand_raised: isHandRaised,
      });
    }
  }, [currentPage, isHandRaised, user]);

  const loadHighlightsAndNotes = async (bId: string, uId: string) => {
    const [hlList, ntList] = await Promise.all([
      apiService.getHighlights(bId, uId),
      apiService.getNotes(bId, uId),
    ]);
    setHighlights(hlList);
    setNotes(ntList);
  };

  // 3. Render Canvas Page & Extract Text Items Layer
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let isSubscribed = true;

    async function renderPage() {
      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }

        const page = await pdfDoc.getPage(currentPage);
        if (!isSubscribed) return;

        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };

        const renderTask = page.render(renderContext);
        renderTaskRef.current = renderTask;
        await renderTask.promise;

        // Extract Text Content Layer for Mouse Selection
        const textContent = await page.getTextContent();
        if (textContent && textContent.items && isSubscribed) {
          const items: TextItemOverlay[] = textContent.items.map((item: any) => {
            const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
            return {
              text: item.str,
              left: tx[4],
              top: tx[5] - (item.height * scale || 12),
              fontSize: Math.sqrt(tx[0] * tx[0] + tx[1] * tx[1]),
            };
          });
          setPageTextItems(items);
        }
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.warn('Canvas render interrupted:', err);
        }
      }
    }

    renderPage();

    return () => {
      isSubscribed = false;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [pdfDoc, currentPage, scale]);

  // 4. Timer for Reading Seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setReadingSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 5. Periodic Progress Saver
  useEffect(() => {
    const saveProgress = async () => {
      if (!book || !user) return;
      const secToSave = secondsRef.current;
      if (secToSave > 0) {
        await apiService.saveReadingProgress(
          user.id,
          book.id,
          currentPage,
          secToSave,
          totalPages
        );
        secondsRef.current = 0;
        setReadingSeconds(0);
      }
    };

    saveProgress();
  }, [currentPage]);

  // Save progress on unmount
  useEffect(() => {
    return () => {
      if (book && user && secondsRef.current > 0) {
        apiService.saveReadingProgress(
          user.id,
          book.id,
          currentPage,
          secondsRef.current,
          totalPages
        );
      }
    };
  }, [book, user, currentPage, totalPages]);

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      setSelectedTextPopup(null);
      if (nextPage === totalPages && !isCompleted) {
        setIsCompleted(true);
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      }
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      setSelectedTextPopup(null);
    }
  };

  // 6. KEYBOARD NAVIGATION & ESCAPE ZEN MODE HANDLER
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || (active as HTMLElement).isContentEditable)) {
        return;
      }

      if (e.key === 'Escape' && isZenMode) {
        setIsZenMode(false);
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        handleNextPage();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrevPage();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, totalPages, isZenMode]);

  // 7. MOBILE TOUCH SWIPE GESTURES
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchStartXRef.current = e.touches[0].clientX;
      touchStartYRef.current = e.touches[0].clientY;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;

    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;

    const deltaX = touchStartXRef.current - touchEndX;
    const deltaY = touchStartYRef.current - touchEndY;

    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX > 0) {
        handleNextPage();
      } else {
        handlePrevPage();
      }
    }

    touchStartXRef.current = null;
    touchStartYRef.current = null;
  };

  // Mouse Text Selection Tooltip Popup Handler
  const handleMouseUpTextSelection = (e: React.MouseEvent) => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 2) {
      const selectedStr = selection.toString().trim();
      setSelectedTextPopup({
        text: selectedStr,
        x: e.clientX,
        y: e.clientY - 45,
      });
    } else {
      setSelectedTextPopup(null);
    }
  };

  // Add Highlight from Selection Popup or Form
  const handleSaveSelectedHighlight = async (textToSave?: string) => {
    if (!book || !user) return;
    const targetText = textToSave || selectedTextPopup?.text || newHighlightInput;
    if (!targetText.trim()) return;

    const created = await apiService.addHighlight(
      user.id,
      book.id,
      currentPage,
      targetText.trim()
    );

    setHighlights((prev) => [...prev, created]);
    setSelectedTextPopup(null);
    setNewHighlightInput('');
    confetti({ particleCount: 30, spread: 50, origin: { y: 0.8 } });
  };

  const handleAddHighlight = (e: React.FormEvent) => {
    e.preventDefault();
    handleSaveSelectedHighlight();
  };

  const handleDeleteHighlight = async (hlId: string) => {
    await apiService.deleteHighlight(hlId);
    setHighlights((prev) => prev.filter((h) => h.id !== hlId));
  };

  // Add Note Handler
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!book || !user || !newNoteInput.trim()) return;

    const created = await apiService.addNote(
      user.id,
      book.id,
      currentPage,
      newNoteInput.trim()
    );

    setNotes((prev) => [...prev, created]);
    setNewNoteInput('');
  };

  const handleDeleteNote = async (ntId: string) => {
    await apiService.deleteNote(ntId);
    setNotes((prev) => prev.filter((n) => n.id !== ntId));
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  // 👥 REAL-TIME HAND RAISE & CHAT ACTIONS
  const toggleHandRaise = () => {
    if (!user) return;
    const newStatus = !isHandRaised;
    setIsHandRaised(newStatus);

    if (newStatus) {
      setHandRaiseNotice({ user_name: user.full_name, time: Date.now() });
      confetti({ particleCount: 40, spread: 60, origin: { y: 0.3 } });
    }

    if (realtimeChannelRef.current) {
      realtimeChannelRef.current.send({
        type: 'broadcast',
        event: 'hand_raise',
        payload: { user_name: user.full_name, hand_raised: newStatus },
      });
    }
  };

  const sendLiveChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !chatInput.trim()) return;

    const msg: LiveChatMessage = {
      id: 'msg_' + Date.now().toString(36),
      user_name: user.full_name,
      user_avatar: user.avatar_url,
      text: chatInput.trim(),
      page_number: currentPage,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };

    setLiveMessages((prev) => [msg, ...prev]);
    setChatInput('');

    if (realtimeChannelRef.current) {
      realtimeChannelRef.current.send({
        type: 'broadcast',
        event: 'chat',
        payload: msg,
      });
    }
  };

  const triggerFloatingEmoji = (emoji: string, userName: string) => {
    const newEmoji: FloatingEmoji = {
      id: 'emj_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
      emoji,
      user_name: userName,
      x: Math.floor(Math.random() * 70) + 15,
    };

    setFloatingEmojis((prev) => [...prev, newEmoji]);
    setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((e) => e.id !== newEmoji.id));
    }, 2800);
  };

  const broadcastEmojiReaction = (emoji: string) => {
    if (!user) return;
    triggerFloatingEmoji(emoji, user.full_name);

    if (realtimeChannelRef.current) {
      realtimeChannelRef.current.send({
        type: 'broadcast',
        event: 'reaction',
        payload: { emoji, user_name: user.full_name },
      });
    }
  };

  const readersOnCurrentPage = activeCoReaders.filter((r) => r.current_page === currentPage);

  return (
    <div
      onMouseUp={handleMouseUpTextSelection}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`min-h-screen flex flex-col transition-colors duration-300 relative select-none ${
        themeMode === 'sepia'
          ? 'bg-[#f4ecd8] text-[#5c4b37]'
          : themeMode === 'light'
          ? 'bg-[#f8fafc] text-slate-900'
          : 'bg-[#0b0d12] text-gray-100'
      }`}
    >
      
      {/* FLOATING EMOJI ANIMATION OVERLAY LAYER */}
      <div className="fixed inset-0 pointer-events-none z-[99999] overflow-hidden">
        {floatingEmojis.map((fe) => (
          <div
            key={fe.id}
            className="absolute bottom-16 animate-floatUp flex flex-col items-center gap-1"
            style={{ left: `${fe.x}%` }}
          >
            <span className="text-4xl drop-shadow-2xl">{fe.emoji}</span>
            <span className="text-[10px] font-bold bg-black/80 text-white px-2 py-0.5 rounded-full border border-white/20">
              {fe.user_name}
            </span>
          </div>
        ))}
      </div>

      {/* HAND RAISED ALERT TOAST */}
      {handRaiseNotice && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[9999] px-4 py-2.5 rounded-2xl bg-amber-500 text-black font-bold text-xs shadow-2xl flex items-center gap-2 border border-amber-300 animate-bounce">
          <Hand className="w-4 h-4 text-black animate-pulse" />
          <span>✋ <strong>{handRaiseNotice.user_name}</strong> levantou a mão para falar!</span>
          <button onClick={() => setHandRaiseNotice(null)} className="ml-2 text-black/70 hover:text-black">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* FLOATING MOUSE SELECTION POPUP TOOLTIP */}
      {selectedTextPopup && (
        <div
          style={{ left: selectedTextPopup.x, top: selectedTextPopup.y }}
          className="fixed z-[9999] -translate-x-1/2 bg-amber-500 text-black px-3.5 py-2 rounded-2xl font-bold text-xs shadow-2xl flex items-center gap-2 border border-amber-300 animate-scaleUp cursor-pointer hover:scale-105 transition-transform"
          onClick={() => handleSaveSelectedHighlight(selectedTextPopup.text)}
        >
          <Sparkles className="w-4 h-4 text-black fill-black" />
          <span>📌 Grifar Texto Selecionado</span>
        </div>
      )}

      {/* HEADER TOOLBAR (HIDDEN IN ZEN MODE) */}
      {!isZenMode && (
        <header className="h-16 border-b border-white/10 px-4 sm:px-6 flex items-center justify-between bg-black/40 backdrop-blur-md sticky top-0 z-40">
          
          {/* Left Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/books')}
              className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              title="Voltar à Biblioteca"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="flex flex-col">
              <h1 className="font-serif-title text-sm sm:text-base font-bold text-white line-clamp-1 max-w-[200px] sm:max-w-xs">
                {book?.title || 'Carregando livro...'}
              </h1>
              <span className="text-[11px] text-gray-400 font-light">{book?.author}</span>
            </div>
          </div>

          {/* Center Page Controls & Realtime Co-Reading Pill */}
          <div className="flex items-center gap-2 sm:gap-4">
            
            {/* REALTIME CO-READERS LIVE PILL */}
            <button
              onClick={() => setShowLiveChatDrawer(!showLiveChatDrawer)}
              className="px-3 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-md"
              title="Abrir Sessão de Leitura Coletiva & Chat ao Vivo"
            >
              <div className="relative flex items-center">
                <Users className="w-4 h-4 text-indigo-400" />
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping absolute -top-1 -right-1" />
              </div>
              <span className="hidden sm:inline">Leitura Coletiva</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-indigo-500 text-white font-mono">
                {activeCoReaders.length + 1}
              </span>

              {readersOnCurrentPage.length > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500 text-black font-bold font-mono">
                  Pág {currentPage}: {readersOnCurrentPage.length}
                </span>
              )}
            </button>

            {/* HAND RAISE QUICK BUTTON */}
            <button
              onClick={toggleHandRaise}
              className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md ${
                isHandRaised
                  ? 'bg-amber-500 text-black border-amber-300 animate-pulse'
                  : 'bg-white/5 hover:bg-white/10 text-gray-300 border-white/10'
              }`}
              title={isHandRaised ? 'Abaixar a Mão' : 'Levantar a Mão para Falar'}
            >
              <Hand className="w-4 h-4" />
              <span className="hidden md:inline">{isHandRaised ? 'Mão Levantada' : 'Levantar Mão'}</span>
            </button>

            {/* PAGE PREV / NEXT */}
            <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
              <button
                onClick={handlePrevPage}
                disabled={currentPage <= 1}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              
              <span className="text-xs font-mono text-gray-200 px-2">
                {currentPage} / {totalPages}
              </span>

              <button
                onClick={handleNextPage}
                disabled={currentPage >= totalPages}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            
            {/* NOTES & HIGHLIGHTS DRAWER TOGGLE */}
            <button
              onClick={() => setShowNotesDrawer(!showNotesDrawer)}
              className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Anotações e Grifos"
            >
              <Bookmark className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Notas ({highlights.length + notes.length})</span>
            </button>

            {/* ZEN MODE BUTTON */}
            <button
              onClick={() => setIsZenMode(true)}
              className="p-2 rounded-xl text-gray-400 hover:text-amber-400 hover:bg-white/5 transition-colors cursor-pointer"
              title="Modo Foco (Zen Mode)"
            >
              <Eye className="w-4 h-4" />
            </button>

            {/* ZOOM IN / OUT */}
            <div className="hidden sm:flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => setScale((s) => Math.max(0.8, s - 0.2))}
                className="p-1.5 text-gray-400 hover:text-white cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono text-gray-300 px-1">{Math.round(scale * 100)}%</span>
              <button
                onClick={() => setScale((s) => Math.min(2.5, s + 0.2))}
                className="p-1.5 text-gray-400 hover:text-white cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* THEME MODE */}
            <div className="hidden md:flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => setThemeMode('dark')}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer ${themeMode === 'dark' ? 'bg-amber-500 text-black' : 'text-gray-400'}`}
              >
                Escuro
              </button>
              <button
                onClick={() => setThemeMode('sepia')}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer ${themeMode === 'sepia' ? 'bg-amber-500 text-black' : 'text-gray-400'}`}
              >
                Sépia
              </button>
            </div>

            {/* FULLSCREEN */}
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors hidden sm:block cursor-pointer"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>

          </div>

        </header>
      )}

      {/* MAXIMIZED CANVAS PDF VIEWING AREA WITH SELECTABLE TEXT OVERLAY */}
      <main className="flex-1 flex flex-col items-center justify-center p-2 sm:p-4 overflow-auto min-h-[calc(100vh-110px)] relative">
        
        {isLoading ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <div className="w-10 h-10 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs">Renderizando documento PDF...</span>
          </div>
        ) : renderError ? (
          <div className="p-8 rounded-3xl glass-panel bg-red-500/10 border border-red-500/20 text-center max-w-md flex flex-col items-center gap-4">
            <span className="text-xs text-red-300">{renderError}</span>
            <button
              onClick={() => navigate('/upload')}
              className="px-4 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs cursor-pointer"
            >
              Fazer Upload Novamente
            </button>
          </div>
        ) : (
          <div className="relative flex flex-col items-center shadow-2xl rounded-xl overflow-hidden border border-white/10 max-w-full my-auto transition-all group">
            
            {/* PAGE PRESENCE COUNTER BADGE OVER CANVAS */}
            {readersOnCurrentPage.length > 0 && (
              <div className="absolute top-3 left-3 z-30 px-3 py-1.5 rounded-full bg-black/80 backdrop-blur-md border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center gap-2 shadow-xl animate-fadeIn">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>👥 {readersOnCurrentPage.length + 1} leitores nesta página (Pág. {currentPage})</span>
              </div>
            )}

            {/* CANVAS RENDER */}
            <canvas ref={canvasRef} className="max-w-full h-auto block" />

            {/* INTERACTIVE SELECTABLE TRANSPARENT TEXT OVERLAY LAYER */}
            {canvasRef.current && pageTextItems.length > 0 && (
              <div
                className="absolute inset-0 pointer-events-auto select-text overflow-hidden"
                style={{ width: canvasRef.current.width, height: canvasRef.current.height }}
              >
                {pageTextItems.map((item, idx) => (
                  <span
                    key={idx}
                    style={{
                      position: 'absolute',
                      left: `${item.left}px`,
                      top: `${item.top}px`,
                      fontSize: `${item.fontSize}px`,
                      color: 'transparent',
                      whiteSpace: 'pre',
                      cursor: 'text',
                      userSelect: 'text',
                      lineHeight: '1',
                    }}
                  >
                    {item.text}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

      </main>

      {/* 🎙️ 👥 REAL-TIME LEITURA COLETIVA & CHAT DRAWER */}
      {showLiveChatDrawer && (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 glass-panel bg-[#0c0e14]/95 backdrop-blur-xl border-l border-white/15 p-5 flex flex-col justify-between shadow-2xl animate-fadeIn">
          
          <div className="flex flex-col gap-4 overflow-y-auto pr-1">
            
            {/* DRAWER HEADER */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Radio className="w-5 h-5 text-emerald-400 animate-pulse" />
                <div className="flex flex-col">
                  <h3 className="font-serif-title text-sm font-bold text-white">Sessão de Leitura ao Vivo</h3>
                  <span className="text-[10px] text-emerald-400 font-mono">🟢 Presença & Chat em Tempo Real</span>
                </div>
              </div>
              <button
                onClick={() => setShowLiveChatDrawer(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* ACTIVE CO-READERS STRIP */}
            <div className="flex flex-col gap-2 p-3 rounded-2xl bg-black/40 border border-white/10">
              <span className="text-[11px] font-bold text-gray-300 uppercase tracking-wider flex items-center justify-between">
                <span>Leitores Conectados Agora</span>
                <span className="text-amber-400 font-mono">{activeCoReaders.length + 1} ON</span>
              </span>

              <div className="flex flex-wrap items-center gap-2 mt-1">
                {/* Current User Pill */}
                <div className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center gap-2 text-xs font-bold text-amber-300">
                  <img src={user?.avatar_url} alt={user?.full_name} className="w-5 h-5 rounded-full object-cover" />
                  <span>Você (Pág. {currentPage})</span>
                  {isHandRaised && <Hand className="w-3.5 h-3.5 text-amber-400 animate-bounce" />}
                </div>

                {/* Other Active Readers */}
                {activeCoReaders.map((r) => (
                  <div
                    key={r.user_id}
                    className="px-2.5 py-1 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2 text-xs text-gray-200"
                  >
                    <img
                      src={r.user_avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(r.user_name)}`}
                      alt={r.user_name}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <span>{r.user_name}</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-indigo-500/20 text-indigo-300">
                      Pág {r.current_page}
                    </span>
                    {r.hand_raised && <Hand className="w-3.5 h-3.5 text-amber-400 animate-bounce" />}
                  </div>
                ))}
              </div>
            </div>

            {/* HAND RAISE TOGGLE BUTTON */}
            <button
              onClick={toggleHandRaise}
              className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg ${
                isHandRaised
                  ? 'bg-amber-500 text-black hover:bg-amber-400'
                  : 'bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40'
              }`}
            >
              <Hand className={`w-4 h-4 ${isHandRaised ? 'animate-bounce' : ''}`} />
              <span>{isHandRaised ? '✋ Sua mão está levantada! (Clique para baixar)' : '✋ Levantar a Mão para Pedir a Palavra'}</span>
            </button>

            {/* EMOJI REACTION QUICK BAR */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold text-gray-400">Reações Rápidas na Tela</span>
              <div className="flex items-center justify-between gap-1.5 bg-black/40 p-2 rounded-xl border border-white/10">
                {['👏', '❤️', '💡', '🔥', '🤯', '🤔'].map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => broadcastEmojiReaction(emoji)}
                    className="p-2 hover:scale-125 transition-transform text-lg focus:outline-none cursor-pointer"
                    title={`Reagir com ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* CHAT MESSAGES STREAM */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold text-gray-300 uppercase tracking-wider">Mural do Leitor ao Vivo</span>

              {liveMessages.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-500 italic">
                  Nenhum comentário enviado na sessão ainda. Digite sua primeira mensagem abaixo!
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                  {liveMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-3 rounded-2xl bg-black/40 border border-white/10 flex flex-col gap-1 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-amber-300">{msg.user_name}</span>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-white/10 text-gray-300">
                            Pág. {msg.page_number}
                          </span>
                        </div>
                        <span className="text-[10px] text-gray-500 font-mono">{msg.timestamp}</span>
                      </div>
                      <p className="text-xs text-gray-200 leading-relaxed font-sans">{msg.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* CHAT INPUT FORM */}
          <form onSubmit={sendLiveChatMessage} className="flex gap-2 pt-3 border-t border-white/10">
            <input
              type="text"
              required
              placeholder="Comente sobre esta página com a turma..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
            />
            <button
              type="submit"
              disabled={!chatInput.trim()}
              className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center justify-center transition-all disabled:opacity-50 cursor-pointer shadow-md"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

        </div>
      )}

      {/* 📝 NOTAS E DESTAQUES DRAWER / SIDE PANEL */}
      {showNotesDrawer && (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 glass-panel bg-[#0c0e14]/95 backdrop-blur-xl border-l border-white/15 p-6 flex flex-col justify-between shadow-2xl animate-fadeIn">
          
          <div className="flex flex-col gap-5 overflow-y-auto pr-1">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Bookmark className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif-title text-base font-bold text-white">Notas & Destaques</h3>
              </div>
              <button
                onClick={() => setShowNotesDrawer(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* TAB SELECTOR */}
            <div className="flex bg-black/40 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => setActiveTab('highlights')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'highlights' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
                }`}
              >
                📌 Grifos ({highlights.length})
              </button>
              <button
                onClick={() => setActiveTab('notes')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'notes' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
                }`}
              >
                📝 Anotações ({notes.length})
              </button>
            </div>

            {/* HIGHLIGHTS TAB CONTENT */}
            {activeTab === 'highlights' && (
              <div className="flex flex-col gap-4">
                
                {/* INSTRUCTION TIP */}
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Selecione qualquer texto diretamente na página com o cursor para grifar instantaneamente!</span>
                </div>

                {/* ADD HIGHLIGHT FORM */}
                <form onSubmit={handleAddHighlight} className="flex flex-col gap-2 p-3.5 rounded-2xl bg-black/40 border border-white/10">
                  <span className="text-[11px] font-semibold text-gray-300">Grifar Trecho Manualmente (Pág. {currentPage})</span>
                  <input
                    type="text"
                    required
                    placeholder="Cole ou digite o trecho grifado..."
                    value={newHighlightInput}
                    onChange={(e) => setNewHighlightInput(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                  />
                  <button
                    type="submit"
                    className="py-2 bg-amber-500 text-black font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer mt-1 hover:bg-amber-400 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Salvar Grifo na Pág. {currentPage}</span>
                  </button>
                </form>

                {/* HIGHLIGHTS LIST */}
                {highlights.length === 0 ? (
                  <p className="text-xs text-gray-400 italic text-center py-6">Nenhum trecho grifado ainda.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {highlights.map((hl) => (
                      <div
                        key={hl.id}
                        className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col gap-2 text-left"
                      >
                        <div className="flex items-center justify-between text-[10px] text-amber-400 font-mono">
                          <span>Página {hl.page_number}</span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setCurrentPage(hl.page_number)}
                              className="hover:underline font-bold text-amber-300"
                            >
                              Ir para pág
                            </button>
                            <button
                              onClick={() => handleDeleteHighlight(hl.id)}
                              className="text-gray-400 hover:text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-gray-200 italic font-serif leading-relaxed">
                          "{hl.selected_text}"
                        </p>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            )}

            {/* NOTES TAB CONTENT */}
            {activeTab === 'notes' && (
              <div className="flex flex-col gap-4">
                
                {/* ADD NOTE FORM */}
                <form onSubmit={handleAddNote} className="flex flex-col gap-2 p-3.5 rounded-2xl bg-black/40 border border-white/10">
                  <span className="text-[11px] font-semibold text-gray-300">Nova Anotação (Pág. {currentPage})</span>
                  <textarea
                    rows={3}
                    required
                    placeholder="Escreva seus pensamentos sobre esta página..."
                    value={newNoteInput}
                    onChange={(e) => setNewNoteInput(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl p-3 text-xs text-white leading-relaxed focus:outline-none focus:border-amber-500/50"
                  />
                  <button
                    type="submit"
                    className="py-2 bg-amber-500 text-black font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer mt-1 hover:bg-amber-400 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Salvar Anotação</span>
                  </button>
                </form>

                {/* NOTES LIST */}
                {notes.length === 0 ? (
                  <p className="text-xs text-gray-400 italic text-center py-6">Nenhuma anotação nesta obra ainda.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {notes.map((nt) => (
                      <div
                        key={nt.id}
                        className="p-3.5 rounded-2xl bg-black/40 border border-white/10 flex flex-col gap-2 text-left"
                      >
                        <div className="flex items-center justify-between text-[10px] text-gray-400 font-mono">
                          <span>Página {nt.page_number}</span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setCurrentPage(nt.page_number)}
                              className="hover:underline font-bold text-amber-400"
                            >
                              Ir para pág
                            </button>
                            <button
                              onClick={() => handleDeleteNote(nt.id)}
                              className="text-gray-400 hover:text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-gray-200 leading-relaxed font-sans">
                          {nt.note_text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            )}

          </div>

          <div className="pt-4 border-t border-white/10 text-center">
            <span className="text-[10px] text-gray-400 font-mono">DiBook Plataforma de Leitura</span>
          </div>

        </div>
      )}

      {/* FOOTER STATS BAR (HIDDEN IN ZEN MODE) */}
      {!isZenMode && (
        <footer className="h-10 border-t border-white/10 px-6 flex items-center justify-between bg-black/60 text-[11px] text-gray-400 font-mono z-30">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              Tempo lido nesta sessão: <strong className="text-white font-bold">{formatReadingTime(readingSeconds)}</strong>
            </span>

            {isCompleted && (
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                ✓ Leitura Concluída!
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline">Use as setas (← →) ou Espaço no teclado para navegar</span>
            <span>{Math.round((currentPage / totalPages) * 100)}% LIDO</span>
          </div>
        </footer>
      )}

    </div>
  );
};
