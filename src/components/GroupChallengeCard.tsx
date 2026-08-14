import React, { useState } from 'react';
import { Trophy, Plus, Target } from 'lucide-react';
import type { ReadingChallenge, ChallengeParticipant } from '../types';

interface GroupChallengeCardProps {
  challenge?: ReadingChallenge | null;
  participants: ChallengeParticipant[];
  isOwner?: boolean;
  onCreateChallenge?: (title: string, targetPages: number, endDate: string) => void;
}

export const GroupChallengeCard: React.FC<GroupChallengeCardProps> = ({
  challenge,
  participants,
  isOwner = false,
  onCreateChallenge,
}) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('Desafio de Leitura do Mês');
  const [targetPages, setTargetPages] = useState(300);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  const sortedParticipants = [...participants].sort((a, b) => b.pages_read - a.pages_read);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (onCreateChallenge) {
      onCreateChallenge(title, targetPages, endDate);
    }
    setShowCreateModal(false);
  };

  return (
    <div className="rounded-3xl glass-panel bg-[#131722] border border-amber-500/30 p-6 shadow-xl flex flex-col gap-5">
      
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif-title text-lg font-bold text-white">Desafio de Leitura Coletiva</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                Read-a-Thon 🏁
              </span>
            </div>
            <p className="text-xs text-gray-400">Meta do Clube e Ranking ao vivo de leitores</p>
          </div>
        </div>

        {isOwner && !challenge && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Criar Desafio</span>
          </button>
        )}
      </div>

      {/* CHALLENGE BANNER OR EMPTY STATE */}
      {!challenge ? (
        <div className="py-8 px-4 rounded-2xl bg-white/5 border border-dashed border-white/10 text-center flex flex-col items-center gap-3">
          <Target className="w-8 h-8 text-amber-400 opacity-60" />
          <span className="text-xs text-gray-400 max-w-xs">
            Nenhum desafio ativo no momento. O organizador do clube pode criar um novo desafio mensal de leitura!
          </span>
          {isOwner && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-1 px-4 py-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold hover:bg-amber-500/30 transition-all cursor-pointer"
            >
              Criar Desafio Agora
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* CHALLENGE INFO CARD */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-[#181d2c] to-indigo-500/10 border border-amber-500/30 flex flex-col gap-2">
            <div className="flex justify-between items-start">
              <h4 className="font-bold text-white text-base">{challenge.title}</h4>
              <span className="text-xs font-mono text-amber-300 font-bold px-2 py-0.5 rounded-full bg-amber-500/20">
                Meta: {challenge.target_pages} Páginas
              </span>
            </div>
            {challenge.description && (
              <p className="text-xs text-gray-300 font-light">{challenge.description}</p>
            )}
          </div>

          {/* LEADERBOARD LIST */}
          <div className="flex flex-col gap-3 pt-1">
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center justify-between">
              <span>Ranking de Membros</span>
              <span className="text-amber-400 font-mono text-[10px]">{sortedParticipants.length} leitores no desafio</span>
            </h4>

            {sortedParticipants.length === 0 ? (
              <div className="py-6 text-center text-xs text-gray-500 font-mono">
                Aguardando leitura dos membros do clube...
              </div>
            ) : (
              <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
                {sortedParticipants.map((p, idx) => {
                  const target = challenge.target_pages || 1;
                  const pct = Math.min(100, Math.round((p.pages_read / target) * 100));

                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-2 hover:border-amber-500/30 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 truncate">
                          {/* PODIUM MEDAL */}
                          <span className="w-6 h-6 rounded-full bg-black/40 flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                          </span>

                          {p.user_avatar ? (
                            <img
                              src={p.user_avatar}
                              alt={p.user_name}
                              className="w-7 h-7 rounded-full object-cover border border-amber-500/30 flex-shrink-0"
                            />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-amber-500/20 text-amber-300 font-bold text-xs flex items-center justify-center flex-shrink-0">
                              {p.user_name.charAt(0).toUpperCase()}
                            </div>
                          )}

                          <span className="text-xs font-bold text-white truncate">{p.user_name}</span>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-mono">
                          <span className="text-amber-300 font-bold">{p.pages_read} pág</span>
                          <span className="text-gray-400 text-[10px]">({pct}%)</span>
                        </div>
                      </div>

                      {/* PROGRESS BAR */}
                      <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            pct >= 100
                              ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                              : 'bg-gradient-to-r from-amber-500 to-amber-300'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE CHALLENGE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-md glass-panel bg-[#131722] border border-amber-500/30 rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
            <h4 className="font-serif-title text-lg font-bold text-white">Criar Novo Desafio do Mês</h4>

            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-gray-300">Título do Desafio</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none"
                  placeholder="Ex: Desafio de Leitura de Agosto"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-gray-300">Meta de Páginas (por membro)</label>
                <input
                  type="number"
                  value={targetPages}
                  onChange={(e) => setTargetPages(Number(e.target.value))}
                  required
                  min={10}
                  className="px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-gray-300">Data Limite</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                  className="px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-gray-300 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 text-black text-xs font-bold hover:bg-amber-400 transition-all cursor-pointer"
                >
                  Confirmar e Lançar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
