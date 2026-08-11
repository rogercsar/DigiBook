import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Clock, Bot,
  Maximize, Minimize
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Book, UserProfile } from '../types';
import { apiService } from '../lib/supabase';
import { formatReadingTime } from '../lib/pdfUtils';
import confetti from 'canvas-confetti';

// Configure PDF.js worker locally via Vite asset URL
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

interface ReaderProps {
  user: UserProfile | null;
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
  const [renderError, setRenderError] = useState<string | null>(null);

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

  // 2. Active Reading Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setReadingSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // 3. Render Page Canvas with maximized rendering size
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

  // 4. Save Reading Progress on Page Change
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
      if (nextPage === totalPages && !isCompleted) {
        setIsCompleted(true);
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      }
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  // 5. KEYBOARD NAVIGATION HANDLER (SETA DIREITA/ESQUERDA, PAGEDOWN/PAGEUP, ESPAÇO)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore keypresses inside inputs or textareas
      const active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || (active as HTMLElement).isContentEditable)) {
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
  }, [currentPage, totalPages]);

  // 6. MOBILE TOUCH SWIPE GESTURES (DESLIZAR A TELA)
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

    // Check for horizontal swipe gesture (min 40px distance and more horizontal than vertical)
    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX > 0) {
        // Swiped left -> Next Page
        handleNextPage();
      } else {
        // Swiped right -> Previous Page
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
      
      {/* SLEEK CLEAN HEADER */}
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

          <Link
            to={`/chat?bookId=${book?.id}`}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20 hover:bg-amber-500/20 transition-all"
          >
            <Bot className="w-3.5 h-3.5 text-amber-400" />
            <span>Perguntar à IA</span>
          </Link>

          {/* Theme Selector */}
          <div className="flex bg-black/40 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setThemeMode('dark')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${themeMode === 'dark' ? 'bg-amber-500 text-black' : 'text-gray-400'}`}
            >
              Escuro
            </button>
            <button
              onClick={() => setThemeMode('sepia')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${themeMode === 'sepia' ? 'bg-amber-500 text-black' : 'text-gray-400'}`}
            >
              Sépia
            </button>
          </div>

          {/* Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors hidden sm:block"
            title="Modo Tela Cheia"
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>

        </div>

      </header>

      {/* MAXIMIZED CANVAS PDF VIEWING AREA WITH GESTURE SUPPORT */}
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
          <div className="relative flex flex-col items-center shadow-2xl rounded-xl overflow-hidden border border-white/10 max-w-full my-auto transition-all">
            <canvas ref={canvasRef} className="max-w-full h-auto block" />
          </div>
        )}

      </main>

      {/* SLEEK FLOATING FOOTER CONTROL BAR */}
      <footer className="sticky bottom-2 z-50 max-w-xl mx-auto w-[92%] sm:w-auto glass-panel border border-white/15 bg-[#090b0f]/95 backdrop-blur-xl px-4 sm:px-6 py-2.5 rounded-2xl flex items-center justify-between gap-4 shadow-2xl">
        
        {/* ZOOM CONTROLS */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setScale((s) => Math.max(0.8, s - 0.2))}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
            title="Diminuir Zoom"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs text-gray-300 font-mono w-10 text-center font-bold">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={() => setScale((s) => Math.min(2.5, s + 0.2))}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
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

    </div>
  );
};
