import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, SkipBack, SkipForward, Volume2, VolumeX, X, Sparkles } from 'lucide-react';

interface AudiobookPlayerProps {
  paragraphs: string[];
  bookTitle?: string;
  onClose: () => void;
  onParagraphChange?: (index: number) => void;
}

export const AudiobookPlayer: React.FC<AudiobookPlayerProps> = ({
  paragraphs,
  bookTitle = 'Livro Digital',
  onClose,
  onParagraphChange,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [rate, setRate] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Load SpeechSynthesis voices (prefer Portuguese pt-BR / pt-PT)
  useEffect(() => {
    const updateVoices = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const voices = window.speechSynthesis.getVoices();
        setAvailableVoices(voices);

        const ptVoice = voices.find(
          (v) => v.lang.includes('pt-BR') || v.lang.includes('pt_BR') || v.lang.includes('pt')
        );
        if (ptVoice) {
          setSelectedVoice(ptVoice);
        } else if (voices.length > 0) {
          setSelectedVoice(voices[0]);
        }
      }
    };

    updateVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const playCurrentParagraph = (index: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (paragraphs.length === 0) return;

    window.speechSynthesis.cancel();

    const safeIndex = Math.max(0, Math.min(index, paragraphs.length - 1));
    const textToSpeak = paragraphs[safeIndex];
    if (!textToSpeak) return;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    utterance.rate = rate;
    utterance.volume = isMuted ? 0 : 1.0;

    utterance.onend = () => {
      if (safeIndex < paragraphs.length - 1) {
        const nextIdx = safeIndex + 1;
        setCurrentIndex(nextIdx);
        if (onParagraphChange) onParagraphChange(nextIdx);
        playCurrentParagraph(nextIdx);
      } else {
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentIndex(0);
      }
    };

    utterance.onerror = (err) => {
      console.warn('Erro na síntese de voz:', err);
      setIsPlaying(false);
      setIsPaused(false);
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
    setIsPaused(false);
    setCurrentIndex(safeIndex);
    if (onParagraphChange) onParagraphChange(safeIndex);
  };

  const togglePlayPause = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (isPlaying && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    } else if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      playCurrentParagraph(currentIndex);
    }
  };

  const stopAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsPaused(false);
  };

  const handleNext = () => {
    if (currentIndex < paragraphs.length - 1) {
      const nextIdx = currentIndex + 1;
      playCurrentParagraph(nextIdx);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      playCurrentParagraph(prevIdx);
    }
  };

  const handleRateChange = (newRate: number) => {
    setRate(newRate);
    if (isPlaying) {
      playCurrentParagraph(currentIndex);
    }
  };

  const progressPct = paragraphs.length > 0 ? Math.round(((currentIndex + 1) / paragraphs.length) * 100) : 0;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-xl px-4 animate-fade-in">
      <div className="rounded-2xl glass-panel bg-[#121622]/95 border border-amber-500/30 p-4 shadow-2xl backdrop-blur-xl flex flex-col gap-3 text-white">
        
        {/* TOP BAR: TITLE & CLOSE */}
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <div className="flex items-center gap-2 truncate">
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex flex-col truncate">
              <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">Audiobook IA DigiBook</span>
              <span className="text-xs font-semibold truncate text-gray-200">{bookTitle}</span>
            </div>
          </div>

          <button
            onClick={() => {
              stopAudio();
              onClose();
            }}
            className="p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Fechar Player de Áudio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* PROGRESS BAR & COUNTER */}
        <div className="flex flex-col gap-1">
          <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-amber-500 to-amber-300 h-full transition-all duration-300 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[10px] font-mono text-gray-400">
            <span>Parágrafo {currentIndex + 1} de {paragraphs.length}</span>
            <span>{progressPct}% lido</span>
          </div>
        </div>

        {/* CONTROLS BAR */}
        <div className="flex items-center justify-between pt-1">
          {/* SPEED SELECTOR */}
          <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
            {[0.8, 1.0, 1.25, 1.5, 2.0].map((spd) => (
              <button
                key={spd}
                onClick={() => handleRateChange(spd)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-mono transition-colors cursor-pointer ${
                  rate === spd ? 'bg-amber-500 text-black font-bold' : 'text-gray-400 hover:text-white'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Parágrafo Anterior"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={togglePlayPause}
              className="p-3 rounded-full bg-gradient-to-r from-amber-500 to-amber-400 text-black hover:scale-105 active:scale-95 transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
              title={isPlaying && !isPaused ? 'Pausar' : 'Ouvir Em Voz Alta'}
            >
              {isPlaying && !isPaused ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>

            <button
              onClick={stopAudio}
              disabled={!isPlaying && !isPaused}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-red-400 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Parar"
            >
              <Square className="w-4 h-4" />
            </button>

            <button
              onClick={handleNext}
              disabled={currentIndex === paragraphs.length - 1}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Próximo Parágrafo"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {/* VOICE SELECTOR & MUTE TOGGLE */}
          <div className="flex items-center gap-1">
            {availableVoices.length > 1 && (
              <select
                value={selectedVoice?.name || ''}
                onChange={(e) => {
                  const v = availableVoices.find((voice) => voice.name === e.target.value);
                  if (v) setSelectedVoice(v);
                }}
                className="bg-black/40 text-gray-300 text-[10px] rounded-lg px-1.5 py-1 border border-white/10 max-w-[100px] truncate cursor-pointer hover:border-white/30 transition-colors"
                title="Selecionar voz de narração"
              >
                {availableVoices.map((v) => (
                  <option key={v.name} value={v.name} className="bg-[#121622] text-white">
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => setIsMuted(!isMuted)}
              className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title={isMuted ? 'Ativar Som' : 'Mudo'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
