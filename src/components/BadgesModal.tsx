import React, { useState } from 'react';
import { X, Trophy, Lock, CheckCircle2 } from 'lucide-react';
import type { Badge } from '../types';

export const INITIAL_BADGES: Badge[] = [
  {
    id: 'bdg_1',
    code: 'first_read',
    name: 'Primeiro Capítulo',
    description: 'Abra e inicie a leitura da sua primeira obra no DigiBook.',
    icon: '📖',
    category: 'reading',
    target_value: 1,
  },
  {
    id: 'bdg_2',
    code: 'pages_500',
    name: 'Devorador de Páginas',
    description: 'Leitura acumulada de mais de 500 páginas na plataforma.',
    icon: '🚀',
    category: 'reading',
    target_value: 500,
  },
  {
    id: 'bdg_3',
    code: 'streak_7',
    name: 'Leitor Imparável',
    description: 'Mantenha uma sequência (streak) de 7 dias consecutivos de leitura.',
    icon: '🔥',
    category: 'streak',
    target_value: 7,
  },
  {
    id: 'bdg_4',
    code: 'cert_1',
    name: 'Colecionador de Certificados',
    description: 'Conclua a leitura de uma obra e garanta seu primeiro Certificado Oficial.',
    icon: '📜',
    category: 'reading',
    target_value: 1,
  },
  {
    id: 'bdg_5',
    code: 'club_member',
    name: 'Mestre dos Clubes',
    description: 'Participe ou crie um Clube de Leitura Privado.',
    icon: '💬',
    category: 'social',
    target_value: 1,
  },
  {
    id: 'bdg_6',
    code: 'ai_debater',
    name: 'Debatedor com Autor',
    description: 'Faça 5 ou mais perguntas para a Inteligência Artificial no modo Fale com o Autor.',
    icon: '🤖',
    category: 'ai',
    target_value: 5,
  },
  {
    id: 'bdg_7',
    code: 'notes_10',
    name: 'Pensador Crítico',
    description: 'Crie mais de 10 grifos ou anotações personalizadas nos seus livros.',
    icon: '✍️',
    category: 'notes',
    target_value: 10,
  },
];

interface BadgesModalProps {
  unlockedBadgeCodes: string[];
  onClose: () => void;
  userStats?: {
    totalPagesRead?: number;
    streakDays?: number;
    certificatesCount?: number;
    notesCount?: number;
  };
}

export const BadgesModal: React.FC<BadgesModalProps> = ({
  unlockedBadgeCodes,
  onClose,
  userStats,
}) => {
  const [selectedBadge, setSelectedBadge] = useState<Badge | null>(null);

  const getProgress = (badge: Badge): { current: number; max: number; pct: number } => {
    let current = 0;
    const max = badge.target_value;

    switch (badge.code) {
      case 'pages_500':
        current = userStats?.totalPagesRead || 0;
        break;
      case 'streak_7':
        current = userStats?.streakDays || 0;
        break;
      case 'cert_1':
        current = userStats?.certificatesCount || 0;
        break;
      case 'notes_10':
        current = userStats?.notesCount || 0;
        break;
      default:
        current = unlockedBadgeCodes.includes(badge.code) ? max : 0;
        break;
    }

    const pct = Math.min(100, Math.round((current / max) * 100));
    return { current, max, pct };
  };

  const unlockedCount = INITIAL_BADGES.filter((b) => unlockedBadgeCodes.includes(b.code)).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-2xl glass-panel bg-[#131722] border border-amber-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col gap-6 my-auto">
        
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-serif-title text-xl font-bold text-white flex items-center gap-2">
                Conquistas & Emblemas DigiBook
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                  {unlockedCount} / {INITIAL_BADGES.length}
                </span>
              </h3>
              <p className="text-xs text-gray-400">Desbloqueie conquistas exclusivas lendo e interagindo na plataforma</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* BADGES GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[420px] overflow-y-auto pr-1">
          {INITIAL_BADGES.map((badge) => {
            const isUnlocked = unlockedBadgeCodes.includes(badge.code);
            const { current, max, pct } = getProgress(badge);

            return (
              <div
                key={badge.id}
                onClick={() => setSelectedBadge(badge)}
                className={`p-4 rounded-2xl border transition-all duration-300 flex flex-col justify-between gap-3 cursor-pointer group relative overflow-hidden ${
                  isUnlocked
                    ? 'bg-gradient-to-br from-amber-500/10 via-[#181d2c] to-[#131722] border-amber-500/40 hover:border-amber-400 shadow-lg shadow-amber-500/10'
                    : 'bg-white/5 border-white/10 opacity-70 hover:opacity-100 hover:border-white/20'
                }`}
              >
                {/* ICON & STATUS */}
                <div className="flex items-center justify-between">
                  <span className={`text-3xl p-2.5 rounded-2xl transition-transform group-hover:scale-110 ${
                    isUnlocked ? 'bg-amber-500/20 shadow-md shadow-amber-500/20' : 'bg-black/40 grayscale'
                  }`}>
                    {badge.icon}
                  </span>

                  {isUnlocked ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      Desbloqueado
                    </span>
                  ) : (
                    <span className="p-1.5 rounded-xl bg-black/40 text-gray-400 border border-white/10">
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>

                {/* INFO */}
                <div className="flex flex-col gap-1">
                  <h4 className="font-bold text-sm text-white group-hover:text-amber-300 transition-colors">
                    {badge.name}
                  </h4>
                  <p className="text-[11px] text-gray-400 line-clamp-2 leading-relaxed">
                    {badge.description}
                  </p>
                </div>

                {/* PROGRESS BAR (IF LOCKED) */}
                {!isUnlocked && (
                  <div className="flex flex-col gap-1 pt-1 border-t border-white/5">
                    <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-amber-500 h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-mono text-gray-400 text-right">
                      {current} / {max} ({pct}%)
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* FOOTER */}
        <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
          {selectedBadge && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 text-xs text-amber-200 flex items-center justify-between animate-fade-in">
              <div className="flex items-center gap-2 truncate">
                <span className="text-base">{selectedBadge.icon}</span>
                <span className="font-bold">{selectedBadge.name}:</span>
                <span className="text-gray-300 truncate">{selectedBadge.description}</span>
              </div>
              <button
                onClick={() => setSelectedBadge(null)}
                className="text-gray-400 hover:text-white ml-2 text-xs font-bold p-1 cursor-pointer"
                title="Fechar detalhe"
              >
                ✕
              </button>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Clique num emblema para ver detalhes!</span>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs hover:bg-amber-400 transition-all cursor-pointer"
            >
              Concluído
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
