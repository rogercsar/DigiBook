import React, { useState, useRef } from 'react';
import { X, Download, Share2, Sparkles } from 'lucide-react';
import html2canvas from 'html2canvas';

interface QuoteCardModalProps {
  quote: string;
  bookTitle: string;
  author: string;
  pageNumber?: number;
  coverUrl?: string;
  onClose: () => void;
}

export const QuoteCardModal: React.FC<QuoteCardModalProps> = ({
  quote,
  bookTitle,
  author,
  pageNumber,
  coverUrl,
  onClose,
}) => {
  const [theme, setTheme] = useState<'neon' | 'sepia' | 'gold' | 'minimal'>('neon');
  const [format, setFormat] = useState<'story' | 'feed'>('story');
  const [isExporting, setIsExporting] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);

  const handleDownloadPNG = async () => {
    if (!cardRef.current) return;
    setIsExporting(true);

    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
      });

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `Citacao_DigiBook_${bookTitle.substring(0, 15).replace(/\s+/g, '_')}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.warn('Erro ao exportar cartão de citação:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareWhatsApp = () => {
    const textToShare = `“${quote}”\n\n— Livro: ${bookTitle} (${author})\n\nLido via DigiBook 📚✨`;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(textToShare)}`;
    window.open(waUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-xl glass-panel bg-[#131722] border border-amber-500/30 rounded-3xl p-6 shadow-2xl flex flex-col gap-6 my-auto">
        
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif-title text-lg font-bold text-white">Gerador de Cartão de Citação</h3>
              <p className="text-xs text-gray-400">Personalize o visual para Stories do Instagram e WhatsApp</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* CONTROLS: THEME & FORMAT */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-black/40 p-3 rounded-2xl border border-white/10">
          {/* FORMAT TOGGLE */}
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl w-full sm:w-auto">
            <button
              onClick={() => setFormat('story')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                format === 'story' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              📱 Story (9:16)
            </button>
            <button
              onClick={() => setFormat('feed')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                format === 'feed' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              💬 Feed (1.91:1)
            </button>
          </div>

          {/* THEME TOGGLE */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            <button
              onClick={() => setTheme('neon')}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                theme === 'neon'
                  ? 'bg-slate-900 text-cyan-300 border-cyan-500 shadow-md'
                  : 'bg-slate-900/60 text-gray-400 border-transparent hover:text-white'
              }`}
            >
              🌌 Neon
            </button>
            <button
              onClick={() => setTheme('sepia')}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                theme === 'sepia'
                  ? 'bg-[#f8edd5] text-[#2c2217] border-[#d8c5a0] shadow-md'
                  : 'bg-white/5 text-gray-400 border-transparent hover:text-white'
              }`}
            >
              📜 Sépia
            </button>
            <button
              onClick={() => setTheme('gold')}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                theme === 'gold'
                  ? 'bg-gradient-to-r from-amber-600 to-amber-400 text-black border-amber-300 shadow-md'
                  : 'bg-white/5 text-gray-400 border-transparent hover:text-white'
              }`}
            >
              👑 Ouro
            </button>
            <button
              onClick={() => setTheme('minimal')}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                theme === 'minimal'
                  ? 'bg-white text-black border-gray-300 shadow-md'
                  : 'bg-white/5 text-gray-400 border-transparent hover:text-white'
              }`}
            >
              🌸 Linho
            </button>
          </div>
        </div>

        {/* PREVIEW CONTAINER */}
        <div className="flex justify-center items-center overflow-auto max-h-[420px] p-2 bg-black/60 rounded-2xl border border-white/5">
          <div
            ref={cardRef}
            className={`transition-all duration-300 p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden rounded-3xl shadow-2xl select-none ${
              format === 'story'
                ? 'w-[320px] h-[480px] sm:w-[340px] sm:h-[510px]'
                : 'w-[420px] h-[240px] sm:w-[460px] sm:h-[260px]'
            } ${
              theme === 'neon'
                ? 'bg-gradient-to-br from-[#0a0d16] via-[#121624] to-[#0a0d16] text-white border border-cyan-500/30'
                : theme === 'sepia'
                ? 'bg-[#f8edd5] text-[#2a2016] border border-[#e5d4b3]'
                : theme === 'gold'
                ? 'bg-gradient-to-br from-[#1a160f] via-[#2d2518] to-[#120f0a] text-amber-200 border border-amber-500/40'
                : 'bg-white text-gray-900 border border-gray-200'
            }`}
          >
            {/* BACKGROUND GLOW DECORATION */}
            {theme === 'neon' && (
              <div className="absolute -top-12 -right-12 w-36 h-36 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
            )}
            {theme === 'gold' && (
              <div className="absolute -bottom-12 -left-12 w-36 h-36 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
            )}

            {/* QUOTE MARKS & HEADER */}
            <div className="flex items-center justify-between text-xs opacity-70 font-mono italic">
              <span>DigiBook Citação</span>
              {pageNumber && <span>Pág. {pageNumber}</span>}
            </div>

            {/* QUOTE BODY */}
            <div className="my-auto flex flex-col gap-3">
              <span
                className={`font-serif italic leading-relaxed text-justify tracking-wide ${
                  format === 'story' ? 'text-base sm:text-lg line-clamp-6' : 'text-sm sm:text-base line-clamp-3'
                }`}
              >
                “{quote}”
              </span>
            </div>

            {/* BOOK METADATA FOOTER */}
            <div className="flex items-center gap-3 pt-3 border-t border-current/15">
              {coverUrl && (
                <img
                  src={coverUrl}
                  alt={bookTitle}
                  className="w-10 h-14 object-cover rounded-lg shadow-md border border-current/20 flex-shrink-0"
                  crossOrigin="anonymous"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              )}
              <div className="flex flex-col truncate">
                <span className="font-serif-title font-bold text-xs truncate leading-snug">{bookTitle}</span>
                <span className="text-[11px] font-mono opacity-70 truncate">{author}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={handleDownloadPNG}
            disabled={isExporting}
            className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-black font-bold text-xs flex items-center justify-center gap-2 hover:from-amber-400 hover:to-amber-300 transition-all shadow-lg shadow-amber-500/10 cursor-pointer disabled:opacity-50"
          >
            {isExporting ? (
              <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Baixar Imagem PNG</span>
          </button>

          <button
            onClick={handleShareWhatsApp}
            className="py-3 px-4 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/30 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
            title="Compartilhar no WhatsApp"
          >
            <Share2 className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">WhatsApp</span>
          </button>
        </div>

      </div>
    </div>
  );
};
