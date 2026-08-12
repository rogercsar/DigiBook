import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Users, Plus, Key, Lock, ArrowRight, ShieldCheck, Sparkles, BookOpen, Copy, Check, AlertCircle, X, Edit3, Trash2, Save 
} from 'lucide-react';
import type { ReadingGroup, UserProfile } from '../types';
import { apiService } from '../lib/supabase';

interface ReadingGroupsProps {
  user: UserProfile | null;
}

export const ReadingGroups: React.FC<ReadingGroupsProps> = ({ user }) => {
  const navigate = useNavigate();

  const [groups, setGroups] = useState<ReadingGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);

  // Edit / Delete Group States
  const [editingGroup, setEditingGroup] = useState<ReadingGroup | null>(null);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupDesc, setEditGroupDesc] = useState('');
  const [deletingGroupId, setDeletingGroupId] = useState<string | null>(null);

  // Form States
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [inviteCodeInput, setInviteCodeInput] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    loadGroups();
  }, [user]);

  async function loadGroups() {
    if (!user) return;
    setIsLoading(true);
    try {
      const list = await apiService.getReadingGroups(user.id);
      setGroups(list);
    } catch (err) {
      console.error('Error loading reading groups:', err);
    } finally {
      setIsLoading(false);
    }
  }

  // Handle Create Group Submission
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newGroupName.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const created = await apiService.createReadingGroup(
        newGroupName.trim(),
        newGroupDesc.trim(),
        user
      );

      setNewGroupName('');
      setNewGroupDesc('');
      setShowCreateModal(false);
      await loadGroups();
      navigate(`/groups/${created.id}`);
    } catch (err: any) {
      console.error('Error creating reading group:', err);
      setErrorMsg(err.message || 'Falha ao criar clube privado.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Edit Group Submission
  const handleSaveEditGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup || !editGroupName.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await apiService.updateReadingGroup(editingGroup.id, {
        name: editGroupName.trim(),
        description: editGroupDesc.trim(),
      });

      setEditingGroup(null);
      await loadGroups();
    } catch (err) {
      console.error('Error editing group:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Group
  const handleDeleteGroup = async () => {
    if (!deletingGroupId || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await apiService.deleteReadingGroup(deletingGroupId);
      setDeletingGroupId(null);
      await loadGroups();
    } catch (err) {
      console.error('Error deleting group:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Join Group Submission
  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !inviteCodeInput.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const joined = await apiService.joinReadingGroup(inviteCodeInput.trim(), user);
      setInviteCodeInput('');
      setShowJoinModal(false);
      await loadGroups();
      navigate(`/groups/${joined.id}`);
    } catch (err: any) {
      console.error('Error joining group:', err);
      setErrorMsg(err.message || 'Código de convite inválido ou clube não encontrado.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-8 pb-12">
      
      {/* HEADER HERO */}
      <div className="relative p-8 rounded-3xl glass-panel bg-gradient-to-r from-amber-500/10 via-[#131722] to-indigo-500/10 border border-white/10 overflow-hidden shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              Comunidades de Leitura Exclusivas
            </span>
            <h1 className="font-serif-title text-3xl sm:text-4xl font-bold text-white">
              Clubes Privados de Leitura
            </h1>
            <p className="text-xs text-gray-400 font-light mt-1 max-w-xl leading-relaxed">
              Crie ou participe de grupos de leitura fechados. Adicione livros exclusivos apenas para o seu grupo e debata capítulos no mural de conversas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                setErrorMsg('');
                setShowJoinModal(true);
              }}
              className="px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/15 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
            >
              <Key className="w-4 h-4 text-amber-400" />
              <span>Entrar com Código</span>
            </button>

            <button
              onClick={() => {
                setErrorMsg('');
                setShowCreateModal(true);
              }}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs shadow-xl shadow-amber-500/20 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 text-black" />
              <span>Criar Novo Clube Privado</span>
            </button>
          </div>
        </div>
      </div>

      {/* GROUPS LIST */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif-title text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-400" />
            <span>Meus Clubes de Leitura</span>
          </h2>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20">
            {groups.length} {groups.length === 1 ? 'Clube' : 'Clubes'}
          </span>
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-xs text-gray-400">Carregando seus clubes de leitura...</div>
        ) : groups.length === 0 ? (
          <div className="glass-panel p-12 rounded-3xl bg-[#131722] border border-white/10 text-center flex flex-col items-center gap-4 max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
              <Lock className="w-8 h-8" />
            </div>
            <h3 className="font-serif-title text-lg font-bold text-white">Você não participa de nenhum clube ainda</h3>
            <p className="text-xs text-gray-400 leading-relaxed font-light">
              Crie o seu próprio grupo privado e convide amigos com um código de convite, ou digite o código de um clube existente para ingressar!
            </p>
            <div className="flex items-center gap-3 mt-2">
              <button
                onClick={() => setShowJoinModal(true)}
                className="px-4 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition-all cursor-pointer"
              >
                Digitar Código
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs hover:bg-amber-400 transition-all cursor-pointer"
              >
                Criar Meu Clube
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {groups.map((grp) => {
              const isOwner = grp.owner_id === user?.id;
              return (
                <div
                  key={grp.id}
                  className="group relative rounded-3xl glass-panel bg-[#131722] border border-white/10 p-6 flex flex-col justify-between gap-5 hover:border-amber-500/40 transition-all shadow-xl"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        Clube Privado
                      </span>

                      {/* ACTIONS & INVITE CODE */}
                      <div className="flex items-center gap-2">
                        {isOwner && (
                          <>
                            <button
                              onClick={() => {
                                setEditingGroup(grp);
                                setEditGroupName(grp.name);
                                setEditGroupDesc(grp.description || '');
                              }}
                              className="p-1.5 rounded-lg bg-black/40 hover:bg-amber-500 hover:text-black text-amber-300 border border-white/10 transition-colors cursor-pointer"
                              title="Editar Clube"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingGroupId(grp.id)}
                              className="p-1.5 rounded-lg bg-black/40 hover:bg-red-500 hover:text-white text-gray-400 border border-white/10 transition-colors cursor-pointer"
                              title="Excluir Clube"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => copyToClipboard(grp.invite_code)}
                          className="px-2.5 py-1 rounded-lg bg-black/40 border border-white/10 hover:border-amber-500/40 text-[11px] text-amber-300 font-mono flex items-center gap-1.5 transition-all cursor-pointer"
                          title="Clique para copiar código de convite"
                        >
                          {copiedCode === grp.invite_code ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-gray-400" />
                          )}
                          <span>{grp.invite_code}</span>
                        </button>
                      </div>
                    </div>

                    <h3 className="font-serif-title text-xl font-bold text-white group-hover:text-amber-300 transition-colors line-clamp-1">
                      {grp.name}
                    </h3>

                    <p className="text-xs text-gray-400 font-light line-clamp-2 leading-relaxed">
                      {grp.description || 'Sem descrição cadastrada.'}
                    </p>
                  </div>

                  {/* METRICS & ENTER LINK */}
                  <div className="flex items-center justify-between border-t border-white/10 pt-4 mt-2">
                    <div className="flex items-center gap-4 text-xs font-mono text-gray-400">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-amber-400" />
                        {grp.members_count || 1} membros
                      </span>
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                        {grp.books_count || 0} livros
                      </span>
                    </div>

                    <Link
                      to={`/groups/${grp.id}`}
                      className="p-2 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500 hover:text-black transition-all flex items-center gap-1 text-xs font-bold"
                    >
                      <span>Acessar</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* EDIT GROUP MODAL */}
      {editingGroup && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif-title text-lg font-bold text-white">Editar Clube de Leitura</h3>
              </div>
              <button
                onClick={() => setEditingGroup(null)}
                className="p-1 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditGroup} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Nome do Clube *</label>
                <input
                  type="text"
                  required
                  value={editGroupName}
                  onChange={(e) => setEditGroupName(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Descrição</label>
                <textarea
                  rows={3}
                  value={editGroupDesc}
                  onChange={(e) => setEditGroupDesc(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500/50 font-serif"
                />
              </div>

              <button
                type="submit"
                disabled={!editGroupName.trim() || isSubmitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer mt-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4 text-black" />
                <span>Salvar Alterações</span>
              </button>
            </form>

          </div>
        </div>
      )}

      {/* DELETE GROUP CONFIRM MODAL */}
      {deletingGroupId && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-sm glass-panel bg-[#131722] border border-red-500/30 rounded-3xl p-6 flex flex-col items-center gap-4 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 border border-red-500/30 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-serif-title text-lg font-bold text-white">Excluir Clube Privado?</h3>
              <p className="text-xs text-gray-400 leading-relaxed font-light">
                Tem certeza que deseja excluir este clube de leitura? Esta ação removerá os membros e as discussões salvas.
              </p>
            </div>
            <div className="flex items-center gap-3 w-full mt-2">
              <button
                onClick={() => setDeletingGroupId(null)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteGroup}
                disabled={isSubmitting}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Excluindo...' : 'Sim, Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE CLUB MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif-title text-lg font-bold text-white">Criar Novo Clube Privado</h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleCreateGroup} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Nome do Clube Privado *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Clube de Filosofia & Tecnologia, Leitores de Marçal..."
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Descrição / Proposta do Grupo</label>
                <textarea
                  rows={3}
                  placeholder="Descreva o propósito do clube e quais temas ou livros serão debatidos..."
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <button
                type="submit"
                disabled={!newGroupName.trim() || isSubmitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer mt-2 disabled:opacity-50"
              >
                <Plus className="w-4 h-4 text-black" />
                <span>{isSubmitting ? 'Gerando Clube e Código...' : 'Criar Clube & Gerar Código'}</span>
              </button>
            </form>

          </div>
        </div>
      )}

      {/* JOIN CLUB MODAL WITH INVITE CODE */}
      {showJoinModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Key className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif-title text-lg font-bold text-white">Entrar em um Clube Privado</h3>
              </div>
              <button
                onClick={() => setShowJoinModal(false)}
                className="p-1 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleJoinGroup} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Código de Convite do Grupo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: CLUBE-9X82..."
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                  className="w-full bg-black/40 border border-amber-500/40 rounded-xl px-4 py-3 text-sm text-amber-300 font-mono tracking-wider focus:outline-none"
                />
                <span className="text-[11px] text-gray-400 font-light">Peça o código de 6 caracteres ao moderador do clube.</span>
              </div>

              <button
                type="submit"
                disabled={!inviteCodeInput.trim() || isSubmitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer mt-2 disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4 text-black" />
                <span>{isSubmitting ? 'Verificando Código...' : 'Validar Código & Ingressar'}</span>
              </button>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};
