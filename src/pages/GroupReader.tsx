import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Clock,
  Maximize, Minimize, Eye, Bookmark, Plus, Trash2, X, Sparkles,
  Hand, Send, Radio, MessageSquare, ShieldCheck, AtSign, Bell, Award,
  BookOpen, FileText, Minus
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Book, UserProfile, BookHighlight, BookNote, ReadingGroup, GroupMember, LiveChatMessage } from '../types';
import { apiService, supabase } from '../lib/supabase';
import { formatReadingTime } from '../lib/pdfUtils';
import { parseEPUBFromUrl, parseEPUBArrayBuffer, type ParsedEPUB } from '../lib/epubUtils';
import confetti from 'canvas-confetti';
import { CertificateModal } from '../components/CertificateModal';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

interface GroupReaderProps {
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
  is_hand_raised?: boolean;
  hand_raised?: boolean;
}

interface FloatingEmoji {
  id: string;
  emoji: string;
  user_name: string;
  x: number;
}

export const GroupReader: React.FC<GroupReaderProps> = ({ user }) => {
  const { groupId, bookId } = useParams<{ groupId: string; bookId: string }>();
  const navigate = useNavigate();

  const [group, setGroup] = useState<ReadingGroup | null>(null);
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([]);
  const [book, setBook] = useState<Book | null>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [epubData, setEpubData] = useState<ParsedEPUB | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [scale, setScale] = useState(1.3);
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

  // Text Overlay Layer for Mouse Selection
  const [pageTextItems, setPageTextItems] = useState<TextItemOverlay[]>([]);
  const [selectedTextPopup, setSelectedTextPopup] = useState<{ text: string; x: number; y: number } | null>(null);

  // REALTIME CO-READING & PERMANENT SIDEBAR CHAT STATE
  const [activeCoReaders, setActiveCoReaders] = useState<LiveReaderUser[]>([]);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [handRaiseNotice, setHandRaiseNotice] = useState<{ user_name: string; time: number } | null>(null);
  const [liveMessages, setLiveMessages] = useState<LiveChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const chatInputRef = useRef<HTMLInputElement | null>(null);

  // Notes & Highlights State
  const [showNotesDrawer, setShowNotesDrawer] = useState(false);
  const [highlights, setHighlights] = useState<BookHighlight[]>([]);
  const [notes, setNotes] = useState<BookNote[]>([]);
  const [newNoteInput, setNewNoteInput] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<any>(null);
  const secondsRef = useRef(0);
  const realtimeChannelRef = useRef<any>(null);

  useEffect(() => {
    secondsRef.current = readingSeconds;
  }, [readingSeconds]);

  // Load Group & Book Data
  useEffect(() => {
    async function initGroupReader() {
      if (!groupId || !bookId || !user) return;
      setIsLoading(true);
      setRenderError(null);

      try {
        const [groups, membersList] = await Promise.all([
          apiService.getReadingGroups(user.id),
          apiService.getGroupMembers(groupId),
        ]);

        const foundGroup = groups.find((g) => g.id === groupId);
        if (foundGroup) setGroup(foundGroup);
        setGroupMembers(membersList);

        const fetchedBook = await apiService.getBookById(bookId);
        if (!fetchedBook) {
          navigate(`/groups/${groupId}`);
          return;
        }

        setBook(fetchedBook);

        // Fetch user progress
        const progress = await apiService.getReadingProgress(fetchedBook.id, user.id);
        if (progress) {
          setCurrentPage(progress.current_page || 1);
          setIsCompleted(progress.is_completed || false);
        }

        // Load Highlights, Notes & Chat History independently so missing DB table never breaks chat
        apiService.getHighlights(fetchedBook.id, user.id).then((hl) => setHighlights(hl)).catch(() => {});
        apiService.getNotes(fetchedBook.id, user.id).then((nt) => setNotes(nt)).catch(() => {});
        apiService.getGroupChatMessages(groupId, fetchedBook.id).then((chatHistory) => setLiveMessages(chatHistory)).catch(() => {});

        if (!fetchedBook.file_url) {
          setRenderError('Endereço do arquivo não encontrado.');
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
          // Load PDF Document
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
        console.error('Error loading group book:', err);
        setRenderError('Não foi possível carregar o arquivo deste livro.');
      } finally {
        setIsLoading(false);
      }
    }

    initGroupReader();
  }, [groupId, bookId, user, navigate]);

  // Insert @Member Mention Tag into Chat
  const handleInsertChatMention = (memberName: string) => {
    const mentionTag = `@${memberName} `;
    setChatInput((prev) => {
      if (prev.endsWith(' ') || prev.length === 0) {
        return prev + mentionTag;
      }
      return prev + ' ' + mentionTag;
    });
    if (chatInputRef.current) {
      chatInputRef.current.focus();
    }
  };

  // Render chat message with styled @Mention pills
  const renderFormattedChatMessage = (content: string) => {
    const parts = content.split(/(@[A-ZÀ-Úa-zà-ú0-9_-]+(?:\s+[A-ZÀ-Úa-zà-ú0-9_-]+)?)/g);

    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        const nameClean = part.substring(1).trim();
        const isMe = user?.full_name && nameClean.toLowerCase() === user.full_name.toLowerCase();

        return (
          <span
            key={i}
            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-bold text-[11px] font-sans my-0.5 transition-all ${
              isMe
                ? 'bg-amber-500 text-black shadow-md border border-amber-400'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
            }`}
          >
            <AtSign className="w-3 h-3 text-amber-400 shrink-0" />
            <span>{nameClean}</span>
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  // SUPABASE REALTIME CO-READING CHANNEL
  useEffect(() => {
    if (!groupId || !bookId || !user) return;

    const channelName = `group_reader_${groupId}_${bookId}`;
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
          const incoming = payload.payload;
          setLiveMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [incoming, ...prev];
          });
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
  }, [groupId, bookId, user?.id]);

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

  // Periodic Chat Sync Backup Poller (every 3 seconds for instant two-way chat)
  useEffect(() => {
    if (!groupId || !bookId) return;

    const interval = setInterval(async () => {
      try {
        const freshMessages = await apiService.getGroupChatMessages(groupId, bookId);
        if (freshMessages && freshMessages.length > 0) {
          setLiveMessages((prev) => {
            const map = new Map<string, LiveChatMessage>();
            for (const m of prev) map.set(m.id, m);
            for (const m of freshMessages) map.set(m.id, m);
            return Array.from(map.values()).sort(
              (a, b) => new Date(b.created_at || b.id).getTime() - new Date(a.created_at || a.id).getTime()
            );
          });
        }
      } catch {}
    }, 3000);

    return () => clearInterval(interval);
  }, [groupId, bookId]);

  // Render Page Content (PDF Canvas or EPUB Text Chunks)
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

  // Timer & Periodic Progress Saver
  useEffect(() => {
    const timer = setInterval(() => {
      setReadingSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const saveProgress = async () => {
      if (!book || !user) return;
      const secToSave = secondsRef.current;
      if (secToSave > 0) {
        await apiService.saveReadingProgress(user.id, book.id, currentPage, secToSave, totalPages);
        secondsRef.current = 0;
        setReadingSeconds(0);
      }
    };
    saveProgress();
  }, [currentPage]);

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

  // Keyboard Shortcuts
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

  const handleSaveSelectedHighlight = async (textToSave?: string) => {
    if (!book || !user) return;
    const targetText = textToSave || selectedTextPopup?.text;
    if (!targetText || !targetText.trim()) return;

    const created = await apiService.addHighlight(
      user.id,
      book.id,
      currentPage,
      targetText.trim()
    );

    setHighlights((prev) => [...prev, created]);
    setSelectedTextPopup(null);
    confetti({ particleCount: 30, spread: 50, origin: { y: 0.8 } });
  };

  const handleDeleteHighlight = async (hlId: string) => {
    await apiService.deleteHighlight(hlId);
    setHighlights((prev) => prev.filter((h) => h.id !== hlId));
  };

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

  // Hand Raise & Emoji Broadcast Actions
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

  const sendLiveChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !groupId || !bookId || !chatInput.trim()) return;

    const msg: LiveChatMessage = {
      id: 'msg_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
      group_id: groupId,
      book_id: bookId,
      user_id: user.id,
      user_name: user.full_name,
      user_avatar: user.avatar_url,
      text: chatInput.trim(),
      page_number: currentPage,
      created_at: new Date().toISOString(),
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

    try {
      await apiService.sendGroupChatMessage(msg);
    } catch (err) {
      console.warn('Erro ao salvar mensagem no DB:', err);
    }
  };

  const triggerFloatingEmoji = (emoji: string, userName: string) => {
    const newEmoji: FloatingEmoji = {
      id: 'emj_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
      emoji,
      user_name: userName,
      x: Math.floor(Math.random() * 50) + 20,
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

  return (
    <div
      onMouseUp={handleMouseUpTextSelection}
      className={`min-h-screen flex flex-col transition-colors duration-300 relative select-none ${
        readerTheme === 'sepia' ? 'bg-[#171411] text-[#e2e8f0]' : readerTheme === 'white' ? 'bg-[#181a20] text-gray-100' : 'bg-[#0b0d12] text-gray-100'
      }`}
    >
      
      {/* FLOATING EMOJI LAYER */}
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
        <div className="fixed top-20 left-1/3 -translate-x-1/2 z-[9999] px-4 py-2.5 rounded-2xl bg-amber-500 text-black font-bold text-xs shadow-2xl flex items-center gap-2 border border-amber-300 animate-bounce">
          <Hand className="w-4 h-4 text-black animate-pulse" />
          <span>✋ <strong>{handRaiseNotice.user_name}</strong> levantou a mão para falar no clube!</span>
          <button onClick={() => setHandRaiseNotice(null)} className="ml-2 text-black/70 hover:text-black cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* FLOATING MOUSE SELECTION POPUP TOOLTIP */}
      {selectedTextPopup && (
        <div
          style={{ left: selectedTextPopup.x, top: selectedTextPopup.y }}
          className="fixed z-[9999] -translate-x-1/2 bg-amber-500 text-black px-3.5 py-2 rounded-2xl font-bold text-xs shadow-2xl flex items-center gap-2 border border-amber-300 animate-scaleUp"
        >
          <button
            type="button"
            onClick={() => handleSaveSelectedHighlight(selectedTextPopup.text)}
            className="flex items-center gap-1.5 hover:scale-105 transition-transform cursor-pointer"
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
            className="ml-1 p-1 hover:bg-black/15 rounded-full text-black/70 hover:text-black transition-colors cursor-pointer"
            title="Remover Seleção (ESC)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* HEADER TOOLBAR */}
      {!isZenMode && (
        <header className="h-16 border-b border-white/10 px-4 sm:px-6 flex items-center justify-between bg-black/40 backdrop-blur-md sticky top-0 z-40">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/groups/${groupId}`)}
              className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              title="Voltar ao Clube de Leitura"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  {group?.name || 'Clube Privado'}
                </span>
              </div>
              <h1 className="font-serif-title text-sm sm:text-base font-bold text-white line-clamp-1">
                {book?.title || 'Carregando livro...'}
              </h1>
            </div>
          </div>

          {/* Page Nav Controls */}
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
              <button
                onClick={handlePrevPage}
                disabled={currentPage <= 1}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-gray-200 px-2">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={handleNextPage}
                disabled={currentPage >= totalPages}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Chat Toggle Button (Desktop & Mobile) */}
            <button
              onClick={() => {
                setIsChatOpen(!isChatOpen);
                setShowMobileChat(!showMobileChat);
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isChatOpen
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
              }`}
              title={isChatOpen ? 'Minimizar Chat do Clube' : 'Abrir Chat do Clube'}
            >
              <MessageSquare className="w-4 h-4 text-amber-400" />
              <span>Chat ({liveMessages.length})</span>
              {isChatOpen ? <ChevronRight className="w-3.5 h-3.5 text-amber-400" /> : <ChevronLeft className="w-3.5 h-3.5 text-amber-400" />}
            </button>
          </div>

          {/* Right Theme & Zoom Controls */}
          <div className="flex items-center gap-2">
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
            >
              <Bookmark className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Notas ({highlights.length + notes.length})</span>
            </button>

            <button
              onClick={() => setIsZenMode(true)}
              className="p-2 rounded-xl text-gray-400 hover:text-amber-400 hover:bg-white/5 transition-colors cursor-pointer"
              title="Modo Foco (Zen Mode)"
            >
              <Eye className="w-4 h-4" />
            </button>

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

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors hidden sm:block cursor-pointer"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </header>
      )}

      {/* SPLIT SCREEN MAIN CONTENT AREA (PERMANENT SIDEBAR ON LG SCREENS) */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* LEFT: REFLOWABLE BOOK PAGE OR PDF CANVAS */}
        <main className="flex-1 flex flex-col items-center justify-center p-2 sm:p-6 overflow-auto min-h-[calc(100vh-110px)] relative">
          
          {isLoading ? (
            <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
              <div className="w-10 h-10 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs">Renderizando obra do Clube...</span>
            </div>
          ) : renderError ? (
            <div className="p-8 rounded-3xl glass-panel bg-red-500/10 border border-red-500/20 text-center max-w-md flex flex-col items-center gap-4">
              <span className="text-xs text-red-300">{renderError}</span>
              <button
                onClick={() => navigate(`/groups/${groupId}`)}
                className="px-4 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs cursor-pointer"
              >
                Voltar ao Clube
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
                <canvas ref={canvasRef} className="max-w-full h-auto block" />

                {/* SELECTABLE TEXT LAYER */}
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

        {/* FLOATING OPEN CHAT BUTTON WHEN MINIMIZED ON DESKTOP */}
        {!isChatOpen && !isZenMode && (
          <button
            onClick={() => setIsChatOpen(true)}
            className="hidden lg:flex fixed right-5 top-20 z-40 px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs items-center gap-2 shadow-2xl transition-all cursor-pointer animate-fadeIn hover:scale-105"
            title="Abrir Chat do Clube"
          >
            <MessageSquare className="w-4 h-4 text-black" />
            <span>Abrir Chat ({liveMessages.length})</span>
            <ChevronLeft className="w-4 h-4 text-black" />
          </button>
        )}

        {/* RIGHT: PERMANENT LIVE CO-READING & CHAT SIDEBAR (LG SCREENS & TOGGLE MOBILE) */}
        <aside className={`w-full lg:w-96 glass-panel bg-[#0c0e14] border-l border-white/10 p-5 flex flex-col justify-between z-30 shrink-0 transition-all ${
          showMobileChat ? 'fixed inset-y-0 right-0 z-50 flex' : isChatOpen ? 'hidden lg:flex' : 'hidden'
        }`}>
          
          <div className="flex flex-col gap-4 overflow-y-auto pr-1">
            
            {/* SIDEBAR HEADER */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Radio className="w-5 h-5 text-emerald-400 animate-pulse" />
                <div className="flex flex-col">
                  <h3 className="font-serif-title text-sm font-bold text-white">Sala do Clube ao Vivo</h3>
                  <span className="text-[10px] text-emerald-400 font-mono">🟢 Presença & Chat em Tempo Real</span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsChatOpen(false)}
                  className="hidden lg:flex p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="Minimizar Chat do Clube"
                >
                  <ChevronRight className="w-5 h-5 text-amber-400" />
                </button>
                <button
                  onClick={() => setShowMobileChat(false)}
                  className="lg:hidden p-1.5 rounded-xl text-gray-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* ACTIVE READERS STRIP */}
            <div className="flex flex-col gap-2 p-3.5 rounded-2xl bg-black/40 border border-white/10">
              <span className="text-[11px] font-bold text-gray-300 uppercase tracking-wider flex items-center justify-between">
                <span>Leitores Lendo Agora</span>
                <span className="text-amber-400 font-mono">{activeCoReaders.length + 1} ON</span>
              </span>

              <div className="flex flex-wrap items-center gap-2 mt-1">
                <div className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center gap-2 text-xs font-bold text-amber-300">
                  <img src={user?.avatar_url} alt={user?.full_name} className="w-5 h-5 rounded-full object-cover" />
                  <span>Você (Pág. {currentPage})</span>
                  {isHandRaised && <Hand className="w-3.5 h-3.5 text-amber-400 animate-bounce" />}
                </div>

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

            {/* HAND RAISE BUTTON */}
            <button
              onClick={toggleHandRaise}
              className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg ${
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

            {/* LIVE CHAT MESSAGES STREAM WITH @MENTION HIGHLIGHTING */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold text-gray-300 uppercase tracking-wider">Chat do Clube em Tempo Real</span>

              {liveMessages.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-500 italic">
                  Nenhuma mensagem enviada nesta sessão ainda. Seja o primeiro a comentar!
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 max-h-72 overflow-y-auto custom-scrollbar pr-1">
                  {liveMessages.map((msg) => {
                    const isUserMentioned = user?.full_name && msg.text.toLowerCase().includes(`@${user.full_name.toLowerCase()}`);

                    return (
                      <div
                        key={msg.id}
                        className={`p-3 rounded-2xl flex flex-col gap-1 text-left transition-all ${
                          isUserMentioned
                            ? 'bg-amber-500/10 border-2 border-amber-500/50 shadow-md shadow-amber-500/10'
                            : 'bg-black/40 border border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                              <span>{msg.user_name}</span>
                              {isUserMentioned && (
                                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-500 text-black flex items-center gap-0.5">
                                  <Bell className="w-2.5 h-2.5 text-black" />
                                  Marcado!
                                </span>
                              )}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-white/10 text-gray-300">
                              Pág. {msg.page_number}
                            </span>
                          </div>
                          <span className="text-[10px] text-gray-500 font-mono">{msg.timestamp}</span>
                        </div>
                        <div className="text-xs text-gray-200 leading-relaxed font-sans whitespace-pre-wrap">
                          {renderFormattedChatMessage(msg.text)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

          {/* CHAT INPUT FORM WITH @MENTION PILLS */}
          <div className="flex flex-col gap-2 pt-3 border-t border-white/10">
            
            {/* QUICK MENTION BAR */}
            {groupMembers.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1">
                <span className="text-[10px] font-bold text-amber-400 shrink-0 flex items-center gap-0.5">
                  <AtSign className="w-3 h-3 text-amber-400" />
                  <span>Marcar:</span>
                </span>
                {groupMembers.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleInsertChatMention(m.user_name)}
                    className="px-2 py-0.5 rounded-lg bg-white/5 hover:bg-amber-500/20 text-gray-300 hover:text-amber-300 border border-white/10 hover:border-amber-500/40 text-[10px] font-medium flex items-center gap-1 shrink-0 transition-all cursor-pointer"
                  >
                    <span>@{m.user_name}</span>
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={sendLiveChatMessage} className="flex gap-2">
              <input
                ref={chatInputRef}
                type="text"
                required
                placeholder="Digite uma mensagem ou mencione com @Nome..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center justify-center transition-all disabled:opacity-50 cursor-pointer shadow-md"
              >
                <Send className="w-3.5 h-3.5 text-black" />
              </button>
            </form>
          </div>

        </aside>

      </div>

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
                <Plus className="w-3.5 h-3.5 text-black" />
                <span>Salvar Anotação</span>
              </button>
            </form>

            {/* HIGHLIGHTS & NOTES LIST */}
            <div className="flex flex-col gap-3">
              {highlights.map((hl) => (
                <div key={hl.id} className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                  <div className="flex justify-between text-[10px] font-mono mb-1">
                    <span>Grifo - Pág. {hl.page_number}</span>
                    <button onClick={() => handleDeleteHighlight(hl.id)} className="text-gray-400 hover:text-red-400">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="italic">"{hl.selected_text}"</p>
                </div>
              ))}

              {notes.map((nt) => (
                <div key={nt.id} className="p-3 rounded-xl bg-black/40 border border-white/10 text-xs text-gray-200">
                  <div className="flex justify-between text-[10px] font-mono text-gray-400 mb-1">
                    <span>Anotação - Pág. {nt.page_number}</span>
                    <button onClick={() => handleDeleteNote(nt.id)} className="text-gray-400 hover:text-red-400">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <p>{nt.note_text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FOOTER BAR */}
      {!isZenMode && (
        <footer className="h-10 border-t border-white/10 px-6 flex items-center justify-between bg-black/60 text-[11px] text-gray-400 font-mono z-30">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              Tempo nesta sessão: <strong className="text-white font-bold">{formatReadingTime(readingSeconds)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span>{Math.round((currentPage / totalPages) * 100)}% LIDO DO CLUBE</span>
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
    </div>
  );
};
