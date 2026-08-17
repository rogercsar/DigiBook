import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Clock,
  Maximize, Minimize, Eye, Bookmark, Plus, Trash2, X, Sparkles, Award,
  BookOpen, FileText, Minus, Volume2, Brain
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Book, UserProfile, BookHighlight, BookNote } from '../types';
import { apiService } from '../lib/supabase';
import { formatReadingTime } from '../lib/pdfUtils';
import { parseEPUBFromUrl, parseEPUBArrayBuffer, type ParsedEPUB } from '../lib/epubUtils';
import confetti from 'canvas-confetti';
import { CertificateModal } from '../components/CertificateModal';
import { AudiobookPlayer } from '../components/AudiobookPlayer';
import { QuoteCardModal } from '../components/QuoteCardModal';
import { BookQuizModal } from '../components/BookQuizModal';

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
  const [epubData, setEpubData] = useState<ParsedEPUB | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [scale, setScale] = useState(1.4);
  const [readingSeconds, setReadingSeconds] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isZenMode, setIsZenMode] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  // E-Reader Book Page Reflowable View Mode States
  const [viewMode, setViewMode] = useState<'book' | 'pdf'>('book');
  const [readerTheme, setReaderTheme] = useState<'sepia' | 'white' | 'dark'>('sepia');
  const [fontSize, setFontSize] = useState<number>(18);
  const [pageParagraphs, setPageParagraphs] = useState<string[]>([]);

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
  const [showAudioPlayer, setShowAudioPlayer] = useState(false);
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [quoteForCard, setQuoteForCard] = useState('');
  const [showQuizModal, setShowQuizModal] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<any>(null);
  const secondsRef = useRef(0);

  // Touch Swipe Gesture Refs
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    secondsRef.current = readingSeconds;
  }, [readingSeconds]);

  // Unlock 'first_read' badge when user reads
  useEffect(() => {
    if (user?.id) {
      apiService.unlockUserBadge(user.id, 'first_read').catch(() => {});
    }
  }, [user]);

  // 1. Fetch Book & Load PDF or EPUB Document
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
          setRenderError('Endereço do arquivo do livro não encontrado.');
          return;
        }

        const isEpub = fetchedBook.file_format === 'epub' ||
                       fetchedBook.file_url.toLowerCase().includes('.epub') ||
                       fetchedBook.file_url.startsWith('data:application/epub');

        if (isEpub) {
          let parsedEpub: ParsedEPUB;
          if (fetchedBook.file_url.startsWith('data:')) {
            const base64 = fetchedBook.file_url.split(',')[1];
            const raw = atob(base64);
            const array = new Uint8Array(raw.length);
            for (let i = 0; i < raw.length; i++) array[i] = raw.charCodeAt(i);
            parsedEpub = await parseEPUBArrayBuffer(array.buffer, fetchedBook.title);
          } else {
            parsedEpub = await parseEPUBFromUrl(fetchedBook.file_url);
          }
          setEpubData(parsedEpub);
          setTotalPages(parsedEpub.pagesCount || parsedEpub.chunks.length || 1);
        } else {
          // Robust PDF loading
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
        }
      } catch (err: any) {
        console.error('Error loading book document:', err);
        setRenderError('Não foi possível carregar o arquivo do livro. Verifique o arquivo enviado.');
      } finally {
        setIsLoading(false);
      }
    }

    initReader();
  }, [id, user, navigate]);

  const loadHighlightsAndNotes = async (bId: string, uId: string) => {
    apiService.getHighlights(bId, uId).then((hlList) => setHighlights(hlList)).catch(() => {});
    apiService.getNotes(bId, uId).then((ntList) => setNotes(ntList)).catch(() => {});
  };

  // 2. Render Page Content (PDF Canvas or EPUB Text Chunks)
  useEffect(() => {
    if (epubData) {
      const currentChunk = epubData.chunks.find((c) => c.page_number === currentPage) || epubData.chunks[currentPage - 1];
      if (currentChunk && currentChunk.content) {
        const fullText = currentChunk.content;
        const sentences = fullText.split('. ');
        const blocks: string[] = [];
        let currentBlock = '';

        for (let i = 0; i < sentences.length; i++) {
          const sentence = sentences[i] + (i < sentences.length - 1 ? '.' : '');
          currentBlock += (currentBlock ? ' ' : '') + sentence;
          if (currentBlock.length >= 260 || i === sentences.length - 1) {
            blocks.push(currentBlock);
            currentBlock = '';
          }
        }

        setPageParagraphs(blocks.length > 0 ? blocks : [fullText]);
      } else if (epubData.chapters && epubData.chapters[currentPage - 1]) {
        const chText = epubData.chapters[currentPage - 1].text;
        setPageParagraphs([chText]);
      }
      return;
    }

    if (!pdfDoc) return;

    let isSubscribed = true;

    async function loadPageContent() {
      try {
        const page = await pdfDoc.getPage(currentPage);
        if (!isSubscribed) return;

        // 1. Extract Text Content immediately (Instant < 5ms)
        const textContent = await page.getTextContent();
        if (textContent && textContent.items && isSubscribed) {
          const rawStrings: string[] = [];
          const viewport = page.getViewport({ scale });

          const items: TextItemOverlay[] = textContent.items.map((item: any) => {
            if (item.str) rawStrings.push(item.str);
            const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
            return {
              text: item.str,
              left: tx[4],
              top: tx[5] - (item.height * scale || 12),
              fontSize: Math.sqrt(tx[0] * tx[0] + tx[1] * tx[1]),
            };
          });
          setPageTextItems(items);

          // Fast & robust paragraph grouping
          const fullPageStr = rawStrings.join(' ').replace(/\s+/g, ' ').trim();
          if (fullPageStr) {
            const sentences = fullPageStr.split('. ');
            const blocks: string[] = [];
            let currentBlock = '';

            for (let i = 0; i < sentences.length; i++) {
              const sentence = sentences[i] + (i < sentences.length - 1 ? '.' : '');
              currentBlock += (currentBlock ? ' ' : '') + sentence;
              if (currentBlock.length >= 260 || i === sentences.length - 1) {
                blocks.push(currentBlock);
                currentBlock = '';
              }
            }

            setPageParagraphs(blocks.length > 0 ? blocks : [fullPageStr]);
          } else {
            setPageParagraphs([]);
          }
        }

        // 2. Render Canvas if canvas element exists
        const canvas = canvasRef.current;
        if (canvas) {
          const context = canvas.getContext('2d');
          if (context) {
            if (renderTaskRef.current) {
              renderTaskRef.current.cancel();
            }
            const viewport = page.getViewport({ scale });
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            const renderContext = {
              canvasContext: context,
              viewport: viewport,
            };

            const renderTask = page.render(renderContext);
            renderTaskRef.current = renderTask;
            await renderTask.promise;
          }
        }
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.warn('Interrupção ao renderizar página:', err);
        }
      }
    }

    loadPageContent();

    return () => {
      isSubscribed = false;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [pdfDoc, epubData, currentPage, scale, viewMode]);

  // 3. Timer for Reading Seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setReadingSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 4. Periodic Progress Saver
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
        setIsCertModalOpen(true);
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

  // Keyboard Navigation & Escape Zen Mode Handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || (active as HTMLElement).isContentEditable)) {
        return;
      }

      if (e.key === 'Escape') {
        if (selectedTextPopup) {
          setSelectedTextPopup(null);
          window.getSelection()?.removeAllRanges();
          return;
        }
        if (isZenMode) {
          setIsZenMode(false);
          return;
        }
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

  // Mobile Touch Swipe Gestures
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

  return (
    <div
      onMouseUp={handleMouseUpTextSelection}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`min-h-screen flex flex-col transition-colors duration-300 relative select-none ${
        readerTheme === 'sepia'
          ? 'bg-[#171411] text-[#e2e8f0]'
          : readerTheme === 'white'
          ? 'bg-[#181a20] text-gray-100'
          : 'bg-[#0b0d12] text-gray-100'
      }`}
    >

      {/* FLOATING MOUSE SELECTION POPUP TOOLTIP */}
      {selectedTextPopup && (
        <div
          style={{ left: selectedTextPopup.x, top: selectedTextPopup.y }}
          className="fixed z-[9999] -translate-x-1/2 bg-amber-500 text-black px-3.5 py-2 rounded-2xl font-bold text-xs shadow-2xl flex items-center gap-2 border border-amber-300 animate-scaleUp cursor-pointer hover:scale-105 transition-transform"
        >
          <button
            type="button"
            onClick={() => handleSaveSelectedHighlight(selectedTextPopup.text)}
            className="flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-black fill-black" />
            <span>📌 Grifar Texto Selecionado</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTextPopup(null);
              window.getSelection()?.removeAllRanges();
            }}
            className="p-1 hover:bg-black/10 rounded-full text-black transition-colors"
            title="Fechar (ESC)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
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

          {/* Center Page Controls */}
          <div className="flex items-center gap-2 sm:gap-4">
            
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

            {/* READING TIMER BADGE IN HEADER */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono text-xs font-bold shadow-inner">
              <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>{formatReadingTime(readingSeconds)}</span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* VIEW MODE TOGGLE (BOOK PAGE vs PDF) */}
            <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => setViewMode('book')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'book'
                    ? 'bg-amber-500 text-black shadow-md'
                    : 'text-gray-400 hover:text-white'
                }`}
                title="Modo Página de Livro Digital (E-Reader)"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Página Livro</span>
              </button>
              <button
                onClick={() => setViewMode('pdf')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'pdf'
                    ? 'bg-amber-500 text-black shadow-md'
                    : 'text-gray-400 hover:text-white'
                }`}
                title="Modo Documento PDF Original"
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">PDF</span>
              </button>
            </div>

            {/* FONT SIZE CONTROLS (ONLY IN BOOK MODE) */}
            {viewMode === 'book' && (
              <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
                <button
                  onClick={() => setFontSize((s) => Math.max(14, s - 2))}
                  className="p-1.5 text-gray-400 hover:text-amber-400 transition-colors cursor-pointer"
                  title="Diminuir Fonte (A-)"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono font-bold text-amber-300 px-1">
                  {fontSize}px
                </span>
                <button
                  onClick={() => setFontSize((s) => Math.min(30, s + 2))}
                  className="p-1.5 text-gray-400 hover:text-amber-400 transition-colors cursor-pointer"
                  title="Aumentar Fonte (A+)"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* THEME SELECTOR FOR E-READER BOOK MODE */}
            {viewMode === 'book' && (
              <div className="hidden sm:flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
                <button
                  onClick={() => setReaderTheme('sepia')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                    readerTheme === 'sepia'
                      ? 'bg-[#fbf0d9] text-[#2d2319] shadow-sm font-extrabold'
                      : 'text-gray-400 hover:text-white'
                  }`}
                  title="Tema Sépia Papel Clássico"
                >
                  Sépia 📜
                </button>
                <button
                  onClick={() => setReaderTheme('white')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                    readerTheme === 'white'
                      ? 'bg-white text-black shadow-sm font-extrabold'
                      : 'text-gray-400 hover:text-white'
                  }`}
                  title="Tema Branco Linho"
                >
                  Branco 📖
                </button>
                <button
                  onClick={() => setReaderTheme('dark')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                    readerTheme === 'dark'
                      ? 'bg-slate-800 text-amber-300 shadow-sm font-extrabold'
                      : 'text-gray-400 hover:text-white'
                  }`}
                  title="Tema Noturno Ónix"
                >
                  Noturno 🌙
                </button>
              </div>
            )}

            {/* AUDIOBOOK PLAYER BUTTON */}
            <button
              onClick={() => setShowAudioPlayer(!showAudioPlayer)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                showAudioPlayer
                  ? 'bg-indigo-500 text-white border-indigo-400 shadow-md shadow-indigo-500/20'
                  : 'bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
              }`}
              title="Ouvir em Voz Alta (Audiobook IA)"
            >
              <Volume2 className="w-4 h-4 text-indigo-400" />
              <span className="hidden sm:inline">Audiobook</span>
            </button>

            {/* QUIZ & RETENCAO BUTTON */}
            <button
              onClick={() => setShowQuizModal(true)}
              className="px-3 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Quiz & Retenção por IA"
            >
              <Brain className="w-4 h-4 text-purple-400" />
              <span className="hidden sm:inline">Quiz IA</span>
            </button>

            {/* CERTIFICATE BUTTON */}
            <button
              onClick={() => setIsCertModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-amber-600/20 hover:from-amber-500/30 hover:to-amber-600/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-amber-500/10"
              title="Certificado de Conclusão"
            >
              <Award className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Certificado</span>
            </button>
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

            {/* ZOOM IN / OUT (PDF MODE) */}
            {viewMode === 'pdf' && (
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
            )}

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

      {/* MAXIMIZED VIEWING AREA: REFLOWABLE BOOK PAGE OR PDF CANVAS */}
      <main className="flex-1 flex flex-col items-center justify-center p-2 sm:p-6 overflow-auto min-h-[calc(100vh-110px)] relative">
        
        {isLoading ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <div className="w-10 h-10 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs">Renderizando obra...</span>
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
          <>
            {/* REFLOWABLE PHYSICAL BOOK PAGE (E-READER) */}
            <div
              className={`w-full max-w-3xl min-h-[720px] my-4 p-8 sm:p-14 rounded-2xl border transition-all duration-300 relative flex-col justify-between shadow-2xl select-text ${
                viewMode === 'book' ? 'flex' : 'hidden'
              } ${
                readerTheme === 'sepia'
                  ? 'bg-[#fbf0d9] text-[#2d2319] border-[#e8d7ba] shadow-amber-950/20'
                  : readerTheme === 'white'
                  ? 'bg-[#ffffff] text-[#1a1a1a] border-[#e2e8f0] shadow-black/10'
                  : 'bg-[#12141d] text-[#e2e8f0] border-[#262a3d] shadow-black/60'
              }`}
            >
              {/* Spine Crease Overlay Line */}
              <div className="absolute inset-y-0 left-1/2 w-[1px] bg-gradient-to-b from-transparent via-black/5 to-transparent pointer-events-none" />

              {/* Book Header */}
              <div
                className={`flex items-center justify-between border-b pb-3 text-xs font-serif italic ${
                  readerTheme === 'sepia'
                    ? 'border-[#e8d7ba]/60 text-[#7a6a58]'
                    : readerTheme === 'white'
                    ? 'border-gray-200 text-gray-400'
                    : 'border-gray-800 text-gray-500'
                }`}
              >
                <span className="truncate max-w-[280px] font-bold">{book?.title || 'DiBook Livro'}</span>
                <span className="font-mono text-[11px] not-italic">{book?.author}</span>
              </div>

              {/* Book Page Paragraphs Body */}
              <div
                className="my-8 flex-1 flex flex-col gap-6 font-serif leading-relaxed"
                style={{ fontSize: `${fontSize}px` }}
              >
                {pageParagraphs.length === 0 ? (
                  <div className="py-24 text-center text-xs opacity-60 font-sans">
                    Processando texto formatado da página {currentPage}...
                  </div>
                ) : (
                  pageParagraphs.map((para, idx) => (
                    <p key={idx} className="indent-6 text-justify leading-loose tracking-wide">
                      {para}
                    </p>
                  ))
                )}
              </div>

              {/* Book Page Footer */}
              <div
                className={`flex items-center justify-between border-t pt-3 text-[11px] font-mono ${
                  readerTheme === 'sepia'
                    ? 'border-[#e8d7ba]/60 text-[#7a6a58]'
                    : readerTheme === 'white'
                    ? 'border-gray-200 text-gray-400'
                    : 'border-gray-800 text-gray-500'
                }`}
              >
                <span>Página {currentPage} de {totalPages}</span>
                <span className="font-bold">{Math.round((currentPage / totalPages) * 100)}% LIDO</span>
              </div>
            </div>

            {/* CANVAS PDF RENDER */}
            <div
              className={`relative flex-col items-center shadow-2xl rounded-xl overflow-hidden border border-white/10 max-w-full my-auto transition-all group ${
                viewMode === 'pdf' ? 'flex' : 'hidden'
              }`}
            >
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
          </>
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
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Selecione qualquer texto diretamente na página para grifar instantaneamente!</span>
                </div>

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
                              onClick={() => {
                                setQuoteForCard(hl.selected_text);
                                setShowQuoteModal(true);
                              }}
                              className="text-amber-400 hover:text-amber-300 font-bold"
                              title="Gerar Cartão de Citação Estilizado"
                            >
                              🎨 Cartão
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

      {/* CERTIFICATE MODAL */}
      <CertificateModal
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        userName={user?.full_name || 'Leitor DigiBook'}
        bookTitle={book?.title || 'Livro Concluído'}
        author={book?.author || 'Autor Desconhecido'}
        category={book?.category}
        pagesCount={book?.pages_count}
      />

      {/* AUDIOBOOK PLAYER */}
      {showAudioPlayer && (
        <AudiobookPlayer
          paragraphs={pageParagraphs}
          bookTitle={book?.title}
          onClose={() => setShowAudioPlayer(false)}
        />
      )}

      {/* QUOTE CARD MODAL */}
      {showQuoteModal && (
        <QuoteCardModal
          quote={quoteForCard || (highlights[0]?.selected_text || 'Uma excelente leitura transforma a mente e abre novas perspectivas.')}
          bookTitle={book?.title || 'Livro Digital'}
          author={book?.author || 'Autor'}
          pageNumber={currentPage}
          coverUrl={book?.cover_url}
          onClose={() => setShowQuoteModal(false)}
        />
      )}

      {/* BOOK QUIZ MODAL */}
      {showQuizModal && (
        <BookQuizModal
          bookTitle={book?.title || 'Livro Digital'}
          author={book?.author || 'Autor'}
          bookText={pageParagraphs.join(' ')}
          onClose={() => setShowQuizModal(false)}
        />
      )}
    </div>
  );
};
