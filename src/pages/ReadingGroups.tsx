import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Users, Plus, Key, Lock, ArrowRight, ShieldCheck, Sparkles, BookOpen, Copy, Check, AlertCircle, X, Edit3, Trash2, Save, Upload, Image as ImageIcon, Calendar 
} from 'lucide-react';
import type { GroupMeetingSchedule, ReadingGroup, UserProfile } from '../types';
import { apiService, parseMeetingSchedule, formatScheduleSummary } from '../lib/supabase';

interface ReadingGroupsProps {
  user: UserProfile | null;
}

const PRESET_COVERS = [
  { label: 'Biblioteca Clássica', url: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80' },
  { label: 'Estudo & Conhecimento', url: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=1200&q=80' },
  { label: 'Desenvolvimento Pessoal', url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1200&q=80' },
  { label: 'Tecnologia & Futuro', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80' },
];

const WEEKDAYS = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];

export const ReadingGroups: React.FC<ReadingGroupsProps> = ({ user }) => {
  const navigate = useNavigate();

  const [groups, setGroups] = useState<ReadingGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // File Inputs Refs
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const editImageInputRef = useRef<HTMLInputElement | null>(null);
  const editCoverInputRef = useRef<HTMLInputElement | null>(null);

  // Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);

  // Edit / Delete Group States
  const [editingGroup, setEditingGroup] = useState<ReadingGroup | null>(null);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupDesc, setEditGroupDesc] = useState('');
  const [editGroupImage, setEditGroupImage] = useState('');
  const [editGroupCover, setEditGroupCover] = useState('');

  // Edit Schedule States
  const [editFrequency, setEditFrequency] = useState<'weekly' | 'monthly' | 'specific_dates'>('weekly');
  const [editDaysOfWeek, setEditDaysOfWeek] = useState<string[]>(['Segunda-feira']);
  const [editMeetingTime, setEditMeetingTime] = useState('20:00');
  const [editSpecificDates, setEditSpecificDates] = useState<string[]>([]);
  const [editNewDateInput, setEditNewDateInput] = useState('');
  const [editMeetingLink, setEditMeetingLink] = useState('');

  const [deletingGroupId, setDeletingGroupId] = useState<string | null>(null);

  // Form States for Creation
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupImage, setNewGroupImage] = useState('');
  const [newGroupCover, setNewGroupCover] = useState('');

  // Creation Schedule States
  const [newFrequency, setNewFrequency] = useState<'weekly' | 'monthly' | 'specific_dates'>('weekly');
  const [newDaysOfWeek, setNewDaysOfWeek] = useState<string[]>(['Segunda-feira']);
  const [newMeetingTime, setNewMeetingTime] = useState('20:00');
  const [newSpecificDates, setNewSpecificDates] = useState<string[]>([]);
  const [newDateInput, setNewDateInput] = useState('');
  const [newMeetingLink, setNewMeetingLink] = useState('');

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);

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

  // Handle Photo Select for New Group Image
  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, isEditMode = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      const uploadedUrl = await apiService.uploadFileToStorage(file, 'groups');
      if (isEditMode) {
        setEditGroupImage(uploadedUrl);
      } else {
        setNewGroupImage(uploadedUrl);
      }
    } catch (err) {
      console.error('Erro ao subir imagem do clube:', err);
      setErrorMsg('Falha ao enviar foto do clube.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Handle Photo Select for New Group Cover
  const handleCoverFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, isEditMode = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingCover(true);
    try {
      const uploadedUrl = await apiService.uploadFileToStorage(file, 'groups');
      if (isEditMode) {
        setEditGroupCover(uploadedUrl);
      } else {
        setNewGroupCover(uploadedUrl);
      }
    } catch (err) {
      console.error('Erro ao subir capa do clube:', err);
      setErrorMsg('Falha ao enviar capa do clube.');
    } finally {
      setIsUploadingCover(false);
    }
  };

  // Toggle Weekday for Creation
  const toggleNewWeekday = (day: string) => {
    if (newDaysOfWeek.includes(day)) {
      if (newDaysOfWeek.length > 1) {
        setNewDaysOfWeek(newDaysOfWeek.filter((d) => d !== day));
      }
    } else {
      setNewDaysOfWeek([...newDaysOfWeek, day]);
    }
  };

  // Toggle Weekday for Edit
  const toggleEditWeekday = (day: string) => {
    if (editDaysOfWeek.includes(day)) {
      if (editDaysOfWeek.length > 1) {
        setEditDaysOfWeek(editDaysOfWeek.filter((d) => d !== day));
      }
    } else {
      setEditDaysOfWeek([...editDaysOfWeek, day]);
    }
  };

  // Add Specific Date for Creation
  const handleAddNewSpecificDate = () => {
    if (!newDateInput) return;
    if (!newSpecificDates.includes(newDateInput)) {
      setNewSpecificDates([...newSpecificDates, newDateInput].sort());
    }
    setNewDateInput('');
  };

  // Add Specific Date for Edit
  const handleAddEditSpecificDate = () => {
    if (!editNewDateInput) return;
    if (!editSpecificDates.includes(editNewDateInput)) {
      setEditSpecificDates([...editSpecificDates, editNewDateInput].sort());
    }
    setEditNewDateInput('');
  };

  // Open Edit Modal with populate
  const openEditModal = (grp: ReadingGroup) => {
    setEditingGroup(grp);
    setEditGroupName(grp.name);
    setEditGroupDesc(grp.description || '');
    setEditGroupImage(grp.image_url || '');
    setEditGroupCover(grp.cover_url || '');

    const schedule = parseMeetingSchedule(grp.meeting_schedule);
    if (schedule) {
      setEditFrequency(schedule.frequency || 'weekly');
      setEditDaysOfWeek(schedule.days_of_week || ['Segunda-feira']);
      setEditMeetingTime(schedule.meeting_time || '20:00');
      setEditSpecificDates(schedule.specific_dates || []);
      setEditMeetingLink(schedule.meeting_link || '');
    } else {
      setEditFrequency('weekly');
      setEditDaysOfWeek(['Segunda-feira']);
      setEditMeetingTime('20:00');
      setEditSpecificDates([]);
      setEditMeetingLink('');
    }
  };

  // Handle Create Group Submission
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newGroupName.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg('');

    const scheduleObj: GroupMeetingSchedule = {
      frequency: newFrequency,
      days_of_week: newFrequency === 'weekly' ? newDaysOfWeek : undefined,
      meeting_time: newMeetingTime || undefined,
      specific_dates: newFrequency === 'specific_dates' ? newSpecificDates : undefined,
      meeting_link: newMeetingLink.trim() || undefined,
    };

    try {
      const created = await apiService.createReadingGroup(
        newGroupName.trim(),
        newGroupDesc.trim(),
        user,
        newGroupImage || undefined,
        newGroupCover || undefined,
        scheduleObj
      );

      setNewGroupName('');
      setNewGroupDesc('');
      setNewGroupImage('');
      setNewGroupCover('');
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

    const scheduleObj: GroupMeetingSchedule = {
      frequency: editFrequency,
      days_of_week: editFrequency === 'weekly' ? editDaysOfWeek : undefined,
      meeting_time: editMeetingTime || undefined,
      specific_dates: editFrequency === 'specific_dates' ? editSpecificDates : undefined,
      meeting_link: editMeetingLink.trim() || undefined,
    };

    try {
      await apiService.updateReadingGroup(editingGroup.id, {
        name: editGroupName.trim(),
        description: editGroupDesc.trim(),
        image_url: editGroupImage || undefined,
        cover_url: editGroupCover || undefined,
        meeting_schedule: scheduleObj,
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
              Crie ou participe de grupos de leitura fechados. Defina a agenda de encontros do clube, livros exclusivos e debata no mural.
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
              Crie o seu próprio grupo privado com fotos, agenda de encontros e convide amigos com um código de convite!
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
              const scheduleSummary = formatScheduleSummary(grp.meeting_schedule);

              return (
                <div
                  key={grp.id}
                  className="group relative rounded-3xl glass-panel bg-[#131722] border border-white/10 overflow-hidden flex flex-col justify-between hover:border-amber-500/40 transition-all shadow-xl"
                >
                  {/* BANNER DE CAPA DO CLUBE */}
                  <div className="h-32 w-full relative overflow-hidden bg-gradient-to-r from-amber-500/20 via-indigo-500/20 to-amber-500/20">
                    <img
                      src={grp.cover_url || 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80'}
                      alt={grp.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#131722] via-[#131722]/40 to-transparent" />

                    {/* TOP BADGE & ACTIONS */}
                    <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/60 backdrop-blur-md text-emerald-300 border border-emerald-500/30 flex items-center gap-1 shadow-md">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        Clube Privado
                      </span>

                      <div className="flex items-center gap-1.5">
                        {isOwner && (
                          <>
                            <button
                              onClick={() => openEditModal(grp)}
                              className="p-1.5 rounded-xl bg-black/60 backdrop-blur-md hover:bg-amber-500 hover:text-black text-amber-300 border border-white/10 transition-colors cursor-pointer"
                              title="Editar Clube"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingGroupId(grp.id)}
                              className="p-1.5 rounded-xl bg-black/60 backdrop-blur-md hover:bg-red-500 hover:text-white text-gray-300 border border-white/10 transition-colors cursor-pointer"
                              title="Excluir Clube"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => copyToClipboard(grp.invite_code)}
                          className="px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md border border-white/10 hover:border-amber-500/40 text-[11px] text-amber-300 font-mono flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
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
                  </div>

                  {/* BODY COM LOGO DO GRUPO & AGENDA */}
                  <div className="p-6 pt-0 flex flex-col justify-between flex-1 gap-4">
                    <div className="flex flex-col gap-3">
                      
                      {/* FOTO DO CLUBE */}
                      <div className="-mt-9 mb-1 relative z-10">
                        <img
                          src={grp.image_url || 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80'}
                          alt={grp.name}
                          className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-500/40 shadow-xl bg-[#131722]"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80';
                          }}
                        />
                      </div>

                      <h3 className="font-serif-title text-xl font-bold text-white group-hover:text-amber-300 transition-colors line-clamp-1">
                        {grp.name}
                      </h3>

                      <p className="text-xs text-gray-400 font-light line-clamp-2 leading-relaxed">
                        {grp.description || 'Sem descrição cadastrada.'}
                      </p>

                      {/* BADGE DE AGENDA / ENCONTROS */}
                      <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center gap-2 text-xs text-amber-300 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="truncate">{scheduleSummary}</span>
                      </div>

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
                        className="p-2.5 px-3.5 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500 hover:text-black transition-all flex items-center gap-1.5 text-xs font-bold shadow-md"
                      >
                        <span>Acessar</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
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
          <div className="w-full max-w-lg glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            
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
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>

              {/* FOTO E CAPA EDIT INPUTS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300">Foto / Logo do Clube</label>
                  <input
                    ref={editImageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageFileSelect(e, true)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => editImageInputRef.current?.click()}
                    className="p-3 rounded-xl bg-black/40 border border-white/10 hover:border-amber-500/40 text-xs font-semibold text-gray-300 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Upload className="w-4 h-4 text-amber-400" />
                    <span>{isUploadingImage ? 'Enviando...' : 'Alterar Foto'}</span>
                  </button>
                  {editGroupImage && (
                    <img src={editGroupImage} alt="Preview" className="w-12 h-12 rounded-xl object-cover border border-white/10 mt-1" />
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300">Capa de Fundo (Banner)</label>
                  <input
                    ref={editCoverInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleCoverFileSelect(e, true)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => editCoverInputRef.current?.click()}
                    className="p-3 rounded-xl bg-black/40 border border-white/10 hover:border-amber-500/40 text-xs font-semibold text-gray-300 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <ImageIcon className="w-4 h-4 text-indigo-400" />
                    <span>{isUploadingCover ? 'Enviando...' : 'Alterar Capa'}</span>
                  </button>
                  {editGroupCover && (
                    <img src={editGroupCover} alt="Preview" className="w-full h-12 rounded-xl object-cover border border-white/10 mt-1" />
                  )}
                </div>
              </div>

              {/* SEÇÃO AGENDA & ENCONTROS EDIT */}
              <div className="flex flex-col gap-3 p-4 rounded-2xl bg-black/40 border border-white/10">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>Agenda & Frequência dos Encontros</span>
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditFrequency('weekly')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      editFrequency === 'weekly'
                        ? 'bg-amber-500 text-black border-amber-400'
                        : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                    }`}
                  >
                    📅 Dias da Semana
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditFrequency('specific_dates')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      editFrequency === 'specific_dates'
                        ? 'bg-amber-500 text-black border-amber-400'
                        : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                    }`}
                  >
                    📆 Datas Específicas
                  </button>
                </div>

                {editFrequency === 'weekly' ? (
                  <div className="flex flex-col gap-2">
                    <label className="text-[11px] font-semibold text-gray-300">Selecione os dias da semana:</label>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAYS.map((day) => {
                        const isSelected = editDaysOfWeek.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleEditWeekday(day)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                                : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
                            }`}
                          >
                            {day.split('-')[0]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <label className="text-[11px] font-semibold text-gray-300">Datas Agendadas:</label>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={editNewDateInput}
                        onChange={(e) => setEditNewDateInput(e.target.value)}
                        className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddEditSpecificDate}
                        className="px-3 py-2 bg-amber-500 text-black font-bold rounded-xl text-xs cursor-pointer hover:bg-amber-400"
                      >
                        + Data
                      </button>
                    </div>

                    {editSpecificDates.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {editSpecificDates.map((dateStr) => (
                          <span
                            key={dateStr}
                            className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-mono flex items-center gap-1.5"
                          >
                            <span>{new Date(dateStr + 'T00:00:00').toLocaleDateString('pt-BR')}</span>
                            <button
                              type="button"
                              onClick={() => setEditSpecificDates(editSpecificDates.filter((d) => d !== dateStr))}
                              className="text-gray-400 hover:text-red-400 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-gray-300">Horário dos Encontros</label>
                    <input
                      type="time"
                      value={editMeetingTime}
                      onChange={(e) => setEditMeetingTime(e.target.value)}
                      className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-amber-300 font-mono focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-gray-300">Link Google Meet / Zoom</label>
                    <input
                      type="url"
                      placeholder="https://meet.google.com/..."
                      value={editMeetingLink}
                      onChange={(e) => setEditMeetingLink(e.target.value)}
                      className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

              </div>

              <button
                type="submit"
                disabled={!editGroupName.trim() || isSubmitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer mt-2 disabled:opacity-50 shadow-lg"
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
          <div className="w-full max-w-lg glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            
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
                  rows={2}
                  placeholder="Descreva o propósito do clube e quais temas ou livros serão debatidos..."
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>

              {/* SEÇÃO DE AGENDAMENTO DOS ENCONTROS */}
              <div className="flex flex-col gap-3 p-4 rounded-2xl bg-black/40 border border-white/10">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>Agenda & Frequência dos Encontros</span>
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewFrequency('weekly')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      newFrequency === 'weekly'
                        ? 'bg-amber-500 text-black border-amber-400'
                        : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                    }`}
                  >
                    📅 Dias da Semana
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewFrequency('specific_dates')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      newFrequency === 'specific_dates'
                        ? 'bg-amber-500 text-black border-amber-400'
                        : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                    }`}
                  >
                    📆 Datas Específicas
                  </button>
                </div>

                {newFrequency === 'weekly' ? (
                  <div className="flex flex-col gap-2">
                    <label className="text-[11px] font-semibold text-gray-300">Selecione os dias da semana:</label>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAYS.map((day) => {
                        const isSelected = newDaysOfWeek.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleNewWeekday(day)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                                : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
                            }`}
                          >
                            {day.split('-')[0]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <label className="text-[11px] font-semibold text-gray-300">Datas Agendadas:</label>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={newDateInput}
                        onChange={(e) => setNewDateInput(e.target.value)}
                        className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddNewSpecificDate}
                        className="px-3 py-2 bg-amber-500 text-black font-bold rounded-xl text-xs cursor-pointer hover:bg-amber-400"
                      >
                        + Data
                      </button>
                    </div>

                    {newSpecificDates.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {newSpecificDates.map((dateStr) => (
                          <span
                            key={dateStr}
                            className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-mono flex items-center gap-1.5"
                          >
                            <span>{new Date(dateStr + 'T00:00:00').toLocaleDateString('pt-BR')}</span>
                            <button
                              type="button"
                              onClick={() => setNewSpecificDates(newSpecificDates.filter((d) => d !== dateStr))}
                              className="text-gray-400 hover:text-red-400 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-gray-300">Horário dos Encontros</label>
                    <input
                      type="time"
                      value={newMeetingTime}
                      onChange={(e) => setNewMeetingTime(e.target.value)}
                      className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-amber-300 font-mono focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-gray-300">Link Google Meet / Zoom</label>
                    <input
                      type="url"
                      placeholder="https://meet.google.com/..."
                      value={newMeetingLink}
                      onChange={(e) => setNewMeetingLink(e.target.value)}
                      className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

              </div>

              {/* FOTO E CAPA CREATION INPUTS */}
              <div className="flex flex-col gap-3 p-4 rounded-2xl bg-black/40 border border-white/10">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4" />
                  <span>Imagens do Clube (Foto e Capa de Fundo)</span>
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* FOTO DO CLUBE */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-gray-300">Foto / Ícone do Clube</label>
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageFileSelect(e, false)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isUploadingImage}
                      onClick={() => imageInputRef.current?.click()}
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-gray-300 flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5 text-amber-400" />
                      <span>{isUploadingImage ? 'Enviando...' : 'Escolher Foto'}</span>
                    </button>
                    {newGroupImage && (
                      <div className="flex items-center gap-2 mt-1">
                        <img src={newGroupImage} alt="Preview" className="w-10 h-10 rounded-xl object-cover border border-amber-500/40" />
                        <span className="text-[10px] text-emerald-400 font-bold">Foto selecionada!</span>
                      </div>
                    )}
                  </div>

                  {/* CAPA DO CLUBE */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-gray-300">Capa de Fundo (Banner)</label>
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleCoverFileSelect(e, false)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isUploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-gray-300 flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{isUploadingCover ? 'Enviando...' : 'Escolher Capa'}</span>
                    </button>
                    {newGroupCover && (
                      <div className="flex items-center gap-2 mt-1">
                        <img src={newGroupCover} alt="Preview" className="w-16 h-8 rounded-lg object-cover border border-indigo-500/40" />
                        <span className="text-[10px] text-emerald-400 font-bold">Capa selecionada!</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* PRESET COVER OPTIONS QUICK BAR */}
                <div className="flex flex-col gap-1.5 mt-1">
                  <span className="text-[10px] text-gray-400 font-light">Ou selecione uma capa temática pronta:</span>
                  <div className="grid grid-cols-2 gap-2">
                    {PRESET_COVERS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setNewGroupCover(preset.url)}
                        className={`p-1.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                          newGroupCover === preset.url
                            ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                            : 'border-white/10 bg-black/40 text-gray-400 hover:text-white'
                        }`}
                      >
                        <img src={preset.url} alt={preset.label} className="w-8 h-6 rounded object-cover" />
                        <span className="text-[10px] font-semibold truncate">{preset.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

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
