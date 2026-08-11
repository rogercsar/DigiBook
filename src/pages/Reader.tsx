import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Clock, Bot,
  Maximize, Minimize, Eye, EyeOff, Bookmark, Plus, Trash2, X, Sparkles
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Book, UserProfile, BookHighlight, BookNote } from '../types';
import { apiService } from '../lib/supabase';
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

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const renderTaskRef = useRef<any>(null);
  const secondsRef = useRef(0);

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

        // Robust PDF loading via ArrayBuffer
        let loadingTask;
        if (fetchedBook.file_url.startsWith('data:')) {
          const base64 = fetchedBook.file_url.split(',')[1];
          const raw = atob(base64);
          const uint8Array = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i++) {
            uint8Array[i] = raw.charCodeAt(i);
          }
          loadingTask = pdfjsLib.getDocument({ data: uint8Array });
        } else {
          try {
            const response = await fetch(fetchedBook.file_url);
            const buffer = await response.arrayBuffer();
            loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
          } catch {
            loadingTask = pdfjsLib.getDocument({ url: fetchedBook.file_url });
          }
        }

        const pdf = await loadingTask.promise;
        setPdfDoc(pdf);
        setTotalPages(pdf.numPages);

      } catch (err: any) {
        console.error('Error loading PDF document:', err);
        setRenderError('Não foi possível carregar o arquivo PDF no momento.');
      } finally {
        setIsLoading(false);
      }
    }
    initReader();
  }, [id, user, navigate]);

  const loadHighlightsAndNotes = async (bId: string, uId: string) => {
    const fetchedHL = await apiService.getHighlights(bId, uId);
    setHighlights(fetchedHL);

    const fetchedNotes = await apiService.getNotes(bId, uId);
    setNotes(fetchedNotes);
  };

  // 2. Active Reading Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setReadingSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // 3. Render Page Canvas & Interactive Text Selection Layer
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let isCancelled = false;

    async function renderPage() {
      try {
        const page = await pdfDoc.getPage(currentPage);
        if (isCancelled) return;

        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };

        renderTaskRef.current = page.render(renderContext);
        await renderTaskRef.current.promise;

        // Extract Text Content for Selectable Transparent Overlay
        try {
          const textContent = await page.getTextContent();
          const items: TextItemOverlay[] = textContent.items.map((item: any) => {
            const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
            return {
              text: item.str,
              left: tx[4],
              top: tx[5] - (item.height || 12) * scale,
              fontSize: Math.max(10, Math.sqrt(tx[0] * tx[0] + tx[1] * tx[1])),
            };
          });
          setPageTextItems(items);
        } catch {
          setPageTextItems([]);
        }

      } catch (err: any) {
        if (err.name !== 'RenderingCancelledException') {
          console.warn('PDF Page Render Error:', err);
        }
      }
    }

    renderPage();

    return () => {
      isCancelled = true;
    };
  }, [pdfDoc, currentPage, scale]);

  // 4. TEXT SELECTION DETECTOR (POPUP TOOLTIP WHEN USER SELECTS TEXT ON PDF)
  useEffect(() => {
    const handleMouseUp = (e: MouseEvent) => {
      const selection = window.getSelection();
      if (selection && selection.toString().trim().length > 1) {
        const text = selection.toString().trim();
        setSelectedTextPopup({
          text,
          x: Math.min(window.innerWidth - 220, Math.max(20, e.clientX - 100)),
          y: Math.max(20, e.clientY - 60),
        });
      }
    };

    document.addEventListener('mouseup', handleMouseUp);
    return () => document.removeEventListener('mouseup', handleMouseUp);
  }, []);

  const handleConfirmSelectedHighlight = async () => {
    if (!selectedTextPopup || !book || !user) return;
    const textToHighlight = selectedTextPopup.text;

    await apiService.addHighlight(user.id, book.id, currentPage, textToHighlight);
    setSelectedTextPopup(null);
    window.getSelection()?.removeAllRanges();

    // Reload highlights & open drawer
    await loadHighlightsAndNotes(book.id, user.id);
    setShowNotesDrawer(true);
    setActiveTab('highlights');
    confetti({ particleCount: 50, spread: 50, origin: { y: 0.8 } });
  };

  // 5. Save Reading Progress on Page Change
  useEffect(() => {
    if (!book || !user) return;

    const saveProgress = async () => {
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

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(console.error);
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(console.error);
      setIsFullscreen(false);
    }
  };

  // Add Highlight Handler Manual Input
  const handleAddHighlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHighlightInput.trim() || !book || !user) return;

    await apiService.addHighlight(user.id, book.id, currentPage, newHighlightInput.trim());
    setNewHighlightInput('');
    loadHighlightsAndNotes(book.id, user.id);
  };

  // Add Note Handler
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteInput.trim() || !book || !user) return;

    await apiService.addNote(user.id, book.id, currentPage, newNoteInput.trim());
    setNewNoteInput('');
    loadHighlightsAndNotes(book.id, user.id);
  };

  const bgClasses = {
    dark: 'bg-[#090b0f] text-[#f3f4f6]',
    sepia: 'bg-[#f4ebd0] text-[#433422]',
    light: 'bg-[#f8fafc] text-[#0f172a]',
  };

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`min-h-screen flex flex-col justify-between ${bgClasses[themeMode]} transition-colors duration-300 relative select-none`}
    >
      
      {/* 📍 FLOATING POPUP TOOLTIP WHEN USER SELECTS TEXT ON PDF */}
      {selectedTextPopup && (
        <div
          style={{ top: `${selectedTextPopup.y}px`, left: `${selectedTextPopup.x}px` }}
          className="fixed z-[150] animate-fadeIn"
        >
          <button
            onClick={handleConfirmSelectedHighlight}
            className="px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs shadow-2xl flex items-center gap-2 border border-amber-400 cursor-pointer transform hover:scale-105 transition-all"
          >
            <Bookmark className="w-4 h-4 fill-black text-black" />
            <span>📌 Grifar Texto Selecionado</span>
          </button>
        </div>
      )}

      {/* 🧘 ZEN MODE OVERLAY BUTTON WHEN ACTIVE */}
      {isZenMode && (
        <div className="fixed top-4 right-4 z-[100] animate-fadeIn">
          <button
            onClick={() => setIsZenMode(false)}
            className="px-4 py-2 rounded-2xl bg-black/80 hover:bg-amber-500 hover:text-black text-amber-300 border border-amber-500/30 backdrop-blur-md text-xs font-bold flex items-center gap-2 shadow-2xl transition-all cursor-pointer"
            title="Sair do Modo Foco (Esc)"
          >
            <EyeOff className="w-4 h-4" />
            <span>Sair do Modo Foco (Esc)</span>
          </button>
        </div>
      )}

      {/* SLEEK CLEAN HEADER (HIDDEN IN ZEN MODE) */}
      {!isZenMode && (
        <header className="sticky top-0 z-50 glass-panel border-b border-white/10 bg-[#090b0f]/90 backdrop-blur-md px-4 sm:px-6 py-2.5 flex items-center justify-between shadow-md">
          
          <div className="flex items-center gap-3">
            <Link
              to="/books"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-300 hover:text-amber-400 hover:bg-white/5 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Biblioteca</span>
            </Link>

            <div className="h-4 w-px bg-white/10 hidden sm:block" />

            <div className="flex flex-col">
              <h1 className="font-serif-title text-xs sm:text-sm font-bold text-white line-clamp-1 max-w-[200px] sm:max-w-md">
                {book?.title || 'Carregando Livro...'}
              </h1>
              <span className="text-[10px] text-gray-400 font-light">{book?.author}</span>
            </div>
          </div>

          {/* CONTROLS RIGHT */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Active Timer Pill */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-xs font-mono">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span>{formatReadingTime(readingSeconds)}</span>
            </div>

            {/* Notes & Highlights Drawer Toggle */}
            <button
              onClick={() => setShowNotesDrawer(!showNotesDrawer)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 transition-all cursor-pointer"
              title="Notas e Destaques Pessoais"
            >
              <Bookmark className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Notas & Destaques</span>
              {(highlights.length > 0 || notes.length > 0) && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              )}
            </button>

            {/* ZEN MODE TOGGLE BUTTON */}
            <button
              onClick={() => setIsZenMode(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 transition-all cursor-pointer"
              title="Ativar Modo Foco (Zen Mode)"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Modo Foco</span>
            </button>

            <Link
              to={`/chat?bookId=${book?.id}`}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 hover:bg-indigo-500/20 transition-all"
            >
              <Bot className="w-3.5 h-3.5 text-indigo-400" />
              <span>IA</span>
            </Link>

            {/* Theme Selector */}
            <div className="flex bg-black/40 p-1 rounded-xl border border-white/10">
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

            {/* Fullscreen Toggle */}
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors hidden sm:block cursor-pointer"
              title="Modo Tela Cheia"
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
              className="px-4 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs"
            >
              Fazer Upload Novamente
            </button>
          </div>
        ) : (
          <div className="relative flex flex-col items-center shadow-2xl rounded-xl overflow-hidden border border-white/10 max-w-full my-auto transition-all group">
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
                        className="p-3.5 rounded-2xl bg-black/30 border border-amber-500/20 flex flex-col gap-2 text-left hover:border-amber-500/40 transition-all"
                      >
                        <div className="flex items-center justify-between text-[11px] text-amber-400 font-semibold border-b border-white/5 pb-1">
                          <button
                            onClick={() => setCurrentPage(hl.page_number)}
                            className="hover:underline cursor-pointer flex items-center gap-1"
                          >
                            <span>Página {hl.page_number}</span>
                          </button>
                          <button
                            onClick={async () => {
                              await apiService.deleteHighlight(hl.id);
                              loadHighlightsAndNotes(book!.id, user!.id);
                            }}
                            className="text-gray-400 hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-gray-200 italic leading-relaxed font-serif">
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
                  <span className="text-[11px] font-semibold text-gray-300">Nova Anotação na Página {currentPage}</span>
                  <textarea
                    rows={3}
                    required
                    placeholder="Escreva seus insights e anotações sobre esta página..."
                    value={newNoteInput}
                    onChange={(e) => setNewNoteInput(e.target.value)}
                    className="w-full bg-black/60 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500/50"
                  />
                  <button
                    type="submit"
                    className="py-2 bg-amber-500 text-black font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer mt-1 hover:bg-amber-400 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Salvar Nota na Pág. {currentPage}</span>
                  </button>
                </form>

                {/* NOTES LIST */}
                {notes.length === 0 ? (
                  <p className="text-xs text-gray-400 italic text-center py-6">Nenhuma anotação criada ainda.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {notes.map((nt) => (
                      <div
                        key={nt.id}
                        className="p-3.5 rounded-2xl bg-black/30 border border-indigo-500/20 flex flex-col gap-2 text-left hover:border-indigo-500/40 transition-all"
                      >
                        <div className="flex items-center justify-between text-[11px] text-indigo-300 font-semibold border-b border-white/5 pb-1">
                          <button
                            onClick={() => setCurrentPage(nt.page_number)}
                            className="hover:underline cursor-pointer flex items-center gap-1"
                          >
                            <span>Página {nt.page_number}</span>
                          </button>
                          <button
                            onClick={async () => {
                              await apiService.deleteNote(nt.id);
                              loadHighlightsAndNotes(book!.id, user!.id);
                            }}
                            className="text-gray-400 hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-gray-200 leading-relaxed">
                          {nt.note_text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            )}

          </div>

        </div>
      )}

      {/* SLEEK FLOATING FOOTER CONTROL BAR (HIDDEN IN ZEN MODE) */}
      {!isZenMode && (
        <footer className="sticky bottom-2 z-50 max-w-xl mx-auto w-[92%] sm:w-auto glass-panel border border-white/15 bg-[#090b0f]/95 backdrop-blur-xl px-4 sm:px-6 py-2.5 rounded-2xl flex items-center justify-between gap-4 shadow-2xl">
          
          {/* ZOOM CONTROLS */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setScale((s) => Math.max(0.8, s - 0.2))}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Diminuir Zoom"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs text-gray-300 font-mono w-10 text-center font-bold">
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={() => setScale((s) => Math.min(2.5, s + 0.2))}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Aumentar Zoom"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {/* PAGE NAVIGATION SLIDER */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              disabled={currentPage <= 1}
              onClick={handlePrevPage}
              className="p-2 rounded-xl bg-white/10 text-white hover:bg-amber-500 hover:text-black transition-all disabled:opacity-30 cursor-pointer"
              title="Página Anterior (Seta Esquerda / Deslizar Direita)"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-white font-mono">
              <input
                type="number"
                min={1}
                max={totalPages}
                value={currentPage}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (val >= 1 && val <= totalPages) setCurrentPage(val);
                }}
                className="w-10 text-center bg-black/60 border border-white/20 rounded-md py-0.5 text-xs text-amber-400 font-bold focus:outline-none"
              />
              <span className="text-gray-400">/ {totalPages}</span>
            </div>

            <button
              disabled={currentPage >= totalPages}
              onClick={handleNextPage}
              className="p-2 rounded-xl bg-white/10 text-white hover:bg-amber-500 hover:text-black transition-all disabled:opacity-30 cursor-pointer"
              title="Próxima Página (Seta Direita / Deslizar Esquerda)"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* PROGRESS PERCENTAGE PILL */}
          <div className="hidden sm:flex items-center text-xs font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
            <span>{Math.round((currentPage / totalPages) * 100)}%</span>
          </div>

        </footer>
      )}

    </div>
  );
};
