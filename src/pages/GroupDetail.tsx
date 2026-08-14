import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  Users, ShieldCheck, Copy, Check, Plus, BookOpen, MessageSquare, Send, ArrowLeft, Upload, X, Globe, Link2, Edit3, Trash2, Save, AlertCircle, UserPlus, Image as ImageIcon, Calendar, Clock, Video, ExternalLink, AtSign, Bell, Trophy 
} from 'lucide-react';
import type { Book, GroupDiscussion, GroupMember, GroupMeetingSchedule, ReadingGroup, UserProfile, ReadingChallenge, ChallengeParticipant } from '../types';
import { apiService, parseMeetingSchedule, formatScheduleSummary } from '../lib/supabase';
import { parsePDFFile } from '../lib/pdfUtils';
import { generateAISummaryAndChapters } from '../lib/aiSearch';
import { GroupChallengeCard } from '../components/GroupChallengeCard';

interface GroupDetailProps {
  user: UserProfile | null;
}

const WEEKDAYS = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];

export const GroupDetail: React.FC<GroupDetailProps> = ({ user }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [group, setGroup] = useState<ReadingGroup | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [groupBooks, setGroupBooks] = useState<Book[]>([]);
  const [publicBooks, setPublicBooks] = useState<Book[]>([]);
  const [discussions, setDiscussions] = useState<GroupDiscussion[]>([]);

  const [activeTab, setActiveTab] = useState<'books' | 'wall' | 'members' | 'agenda' | 'challenge'>('books');
  const [isLoading, setIsLoading] = useState(true);

  const [challenge, setChallenge] = useState<ReadingChallenge | null>(null);
  const [participants, setParticipants] = useState<ChallengeParticipant[]>([]);

  // Edit / Delete Group States
  const [showEditModal, setShowEditModal] = useState(false);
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

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const editImageInputRef = useRef<HTMLInputElement | null>(null);
  const editCoverInputRef = useRef<HTMLInputElement | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Add Member Modal State
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [isAddingMember, setIsAddingMember] = useState(false);

  // New Discussion Form State
  const [newDiscussionText, setNewDiscussionText] = useState('');
  const [selectedBookForDiscussion, setSelectedBookForDiscussion] = useState<string>('');
  const [isPostingDiscussion, setIsPostingDiscussion] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Add Book Modal State
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [addBookMode, setAddBookMode] = useState<'select_public' | 'upload_new'>('select_public');

  // Exclusive Upload Form State
  const [bookFile, setBookFile] = useState<File | null>(null);
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookCategory] = useState('Outros');
  const [bookSummary, setBookSummary] = useState('');
  const [isParsingBook, setIsParsingBook] = useState(false);
  const [isUploadingBook, setIsUploadingBook] = useState(false);

  const [copiedCode, setCopiedCode] = useState(false);

  // Remove Book Modal State
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);
  const [isRemovingBook, setIsRemovingBook] = useState(false);

  useEffect(() => {
    async function loadGroupData() {
      if (!id || !user) return;
      setIsLoading(true);
      try {
        const grp = await apiService.getReadingGroupById(id);
        if (grp) {
          setGroup(grp);
          populateEditState(grp);

          const [mList, bList, dList, pubList] = await Promise.all([
            apiService.getGroupMembers(id),
            apiService.getBooks(id),
            apiService.getGroupDiscussions(id),
            apiService.getBooks(),
          ]);

          setMembers(mList);
          setGroupBooks(bList);
          setDiscussions(dList);
          setPublicBooks(pubList.filter((b) => !b.group_id));
        } else {
          navigate('/groups');
        }
      } catch (err) {
        console.error('Error loading group detail:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadGroupData();
  }, [id, user]);

  useEffect(() => {
    if (id) {
      apiService.getGroupChallenge(id).then(({ challenge, participants }) => {
        setChallenge(challenge);
        setParticipants(participants);
      });
    }
  }, [id]);

  const handleCreateChallenge = async (title: string, targetPages: number, endDate: string) => {
    if (!id) return;
    const newCh = await apiService.createGroupChallenge(id, title, targetPages, endDate);
    setChallenge(newCh);
    setParticipants([]);
  };

  const populateEditState = (grp: ReadingGroup) => {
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

  const isOwner = group && user ? group.owner_id === user.id : false;

  // Insert @Name Mention into Discussion Input
  const handleInsertMention = (memberName: string) => {
    const mentionTag = `@${memberName} `;
    setNewDiscussionText((prev) => {
      if (prev.endsWith(' ') || prev.length === 0) {
        return prev + mentionTag;
      }
      return prev + ' ' + mentionTag;
    });
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  // Render text content with styled @Mention pills
  const renderFormattedContent = (content: string) => {
    // Regex splits text keeping @Mentions intact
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
            <AtSign className="w-3 h-3 text-amber-400" />
            <span>{nameClean}</span>
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  // Toggle Weekday for Edit Schedule
  const toggleEditWeekday = (day: string) => {
    if (editDaysOfWeek.includes(day)) {
      if (editDaysOfWeek.length > 1) {
        setEditDaysOfWeek(editDaysOfWeek.filter((d) => d !== day));
      }
    } else {
      setEditDaysOfWeek([...editDaysOfWeek, day]);
    }
  };

  // Add Specific Date for Edit Schedule
  const handleAddEditSpecificDate = () => {
    if (!editNewDateInput) return;
    if (!editSpecificDates.includes(editNewDateInput)) {
      setEditSpecificDates([...editSpecificDates, editNewDateInput].sort());
    }
    setEditNewDateInput('');
  };

  const handleEditImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      const uploadedUrl = await apiService.uploadFileToStorage(file, 'groups');
      setEditGroupImage(uploadedUrl);
    } catch (err) {
      console.error('Erro ao subir imagem do grupo:', err);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleEditCoverSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingCover(true);
    try {
      const uploadedUrl = await apiService.uploadFileToStorage(file, 'groups');
      setEditGroupCover(uploadedUrl);
    } catch (err) {
      console.error('Erro ao subir capa do grupo:', err);
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleSaveEditGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !editGroupName.trim()) return;

    const scheduleObj: GroupMeetingSchedule = {
      frequency: editFrequency,
      days_of_week: editFrequency === 'weekly' ? editDaysOfWeek : undefined,
      meeting_time: editMeetingTime || undefined,
      specific_dates: editFrequency === 'specific_dates' ? editSpecificDates : undefined,
      meeting_link: editMeetingLink.trim() || undefined,
    };

    try {
      const updated = await apiService.updateReadingGroup(group.id, {
        name: editGroupName.trim(),
        description: editGroupDesc.trim(),
        image_url: editGroupImage || undefined,
        cover_url: editGroupCover || undefined,
        meeting_schedule: scheduleObj,
      });

      setGroup(updated);
      setShowEditModal(false);
    } catch (err) {
      console.error('Error updating group:', err);
    }
  };

  const handleDeleteGroup = async () => {
    if (!group) return;
    try {
      await apiService.deleteReadingGroup(group.id);
      navigate('/groups');
    } catch (err) {
      console.error('Error deleting group:', err);
    }
  };

  const handleAddMemberByOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !newMemberName.trim()) return;

    setIsAddingMember(true);
    try {
      const added = await apiService.addMemberToGroupDirectly(group.id, newMemberName.trim());
      setMembers([...members, added]);
      setNewMemberName('');
      setShowAddMemberModal(false);
    } catch (err) {
      console.error('Error adding member:', err);
    } finally {
      setIsAddingMember(false);
    }
  };

  const handlePostDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !user || !newDiscussionText.trim()) return;

    setIsPostingDiscussion(true);
    try {
      const newPost = await apiService.createGroupDiscussion(
        group.id,
        user,
        newDiscussionText.trim(),
        selectedBookForDiscussion || undefined
      );

      setDiscussions([newPost, ...discussions]);
      setNewDiscussionText('');
      setSelectedBookForDiscussion('');
    } catch (err) {
      console.error('Error posting discussion:', err);
    } finally {
      setIsPostingDiscussion(false);
    }
  };

  const handleLinkPublicBook = async (bookId: string) => {
    if (!group) return;
    try {
      await apiService.addBookToGroup(group.id, bookId);
      const bList = await apiService.getBooks(group.id);
      setGroupBooks(bList);
    } catch (err) {
      console.error('Error linking public book:', err);
    }
  };

  const handleGroupBookSelect = async (file: File) => {
    setBookFile(file);
    setIsParsingBook(true);

    try {
      const cleanTitle = file.name.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ');
      setBookTitle(cleanTitle);

      const parsed = await parsePDFFile(file);
      const fullText = parsed.chunks ? parsed.chunks.map((c) => c.content).join(' ') : parsed.rawText;

      try {
        const aiRes = await generateAISummaryAndChapters(fullText, cleanTitle, user?.full_name || 'Autor');
        setBookSummary(aiRes.summary);
      } catch {
        setBookSummary(parsed.extractedSummary);
      }
    } catch (err) {
      console.error('Error parsing group PDF:', err);
    } finally {
      setIsParsingBook(false);
    }
  };

  const handleUploadGroupBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !user || !bookFile) return;

    setIsUploadingBook(true);
    try {
      const pdfPublicUrl = await apiService.uploadPDFToStorage(bookFile);

      const newBook = await apiService.addBook({
        user_id: user.id,
        group_id: group.id,
        title: bookTitle || bookFile.name.replace(/\.pdf$/i, ''),
        author: bookAuthor || user.full_name || 'Autor Desconhecido',
        category: bookCategory,
        description: bookSummary || 'Livro exclusivo do clube.',
        summary: bookSummary || 'Livro exclusivo do clube.',
        cover_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
        file_url: pdfPublicUrl,
        pages_count: 150,
        estimated_read_time_min: 60,
        file_size_bytes: bookFile.size,
        is_public: false,
      });

      await apiService.addBookToGroup(group.id, newBook.id);

      const bList = await apiService.getBooks(group.id);
      setGroupBooks(bList);

      setBookFile(null);
      setBookTitle('');
      setBookAuthor('');
      setBookSummary('');
      setShowAddBookModal(false);
    } catch (err) {
      console.error('Error uploading group book:', err);
    } finally {
      setIsUploadingBook(false);
    }
  };

  const handleRemoveBookSubmit = async () => {
    if (!group || !deletingBook) return;
    setIsRemovingBook(true);
    try {
      await apiService.removeBookFromGroup(group.id, deletingBook.id);
      setGroupBooks(groupBooks.filter((b) => b.id !== deletingBook.id));
      setDeletingBook(null);
    } catch (err) {
      console.error('Error removing book from group:', err);
    } finally {
      setIsRemovingBook(false);
    }
  };

  const copyInviteCode = () => {
    if (!group) return;
    navigator.clipboard.writeText(group.invite_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  if (isLoading || !group) {
    return (
      <div className="py-20 text-center text-xs text-gray-400 font-mono">
        Carregando detalhes do clube de leitura...
      </div>
    );
  }

  const groupBookIds = new Set(groupBooks.map((b) => b.id));
  const parsedSchedule = parseMeetingSchedule(group.meeting_schedule);
  const scheduleSummaryStr = formatScheduleSummary(group.meeting_schedule);

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-8 pb-16">
      
      {/* NAVIGATION BACK BUTTON */}
      <div className="flex items-center justify-between">
        <Link
          to="/groups"
          className="text-xs font-bold text-gray-400 hover:text-amber-400 flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para Clubes de Leitura</span>
        </Link>
      </div>

      {/* HERO BANNER & HEADER */}
      <div className="relative rounded-3xl glass-panel bg-[#131722] border border-white/10 overflow-hidden shadow-2xl">
        <div className="h-48 sm:h-64 w-full relative">
          <img
            src={group.cover_url || 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80'}
            alt={group.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#131722] via-[#131722]/50 to-transparent" />

          {/* TOP FLOATING BADGES */}
          <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-black/70 backdrop-blur-md text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 shadow-lg">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Clube Privado
              </span>
              <button
                onClick={copyInviteCode}
                className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-black/70 backdrop-blur-md text-amber-300 border border-amber-500/30 flex items-center gap-1.5 hover:border-amber-400 transition-all cursor-pointer shadow-lg"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
                <span>Código: {group.invite_code}</span>
              </button>
            </div>

            {isOwner && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowEditModal(true)}
                  className="p-2.5 rounded-2xl bg-black/70 backdrop-blur-md hover:bg-amber-500 hover:text-black text-amber-300 border border-white/15 transition-colors cursor-pointer shadow-lg"
                  title="Editar Clube & Agenda"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowDeleteModal(true)}
                  className="p-2.5 rounded-2xl bg-black/70 backdrop-blur-md hover:bg-red-500 hover:text-white text-gray-300 border border-white/15 transition-colors cursor-pointer shadow-lg"
                  title="Excluir Clube"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* HERO DETAILS OVERLAPPING BANNER */}
        <div className="p-6 sm:p-8 pt-0 relative z-10 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 -mt-16 sm:-mt-20">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-5">
            <img
              src={group.image_url || 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80'}
              alt={group.name}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-4 border-[#131722] shadow-2xl bg-[#131722] shrink-0"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80';
              }}
            />

            <div className="flex flex-col gap-1 text-left">
              <span className="text-xs text-amber-400 font-mono">
                Criado por {group.owner_name || 'Moderador do Clube'}
              </span>
              <h1 className="font-serif-title text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {group.name}
              </h1>
              <p className="text-xs text-gray-400 font-light max-w-2xl leading-relaxed">
                {group.description || 'Sem descrição cadastrada.'}
              </p>
            </div>
          </div>
        </div>

        {/* AGENDA QUICK ACCESS BANNER */}
        {parsedSchedule && (
          <div className="mx-6 sm:mx-8 mb-6 p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-black/40 to-indigo-500/15 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="flex flex-col text-left">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-white">Próximo Encontro do Clube</span>
                </div>
                <span className="text-xs text-amber-300 font-medium mt-0.5">{scheduleSummaryStr}</span>
              </div>
            </div>

            {parsedSchedule.meeting_link && (
              <a
                href={parsedSchedule.meeting_link}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-2 transition-all shadow-lg shrink-0 cursor-pointer"
              >
                <Video className="w-4 h-4" />
                <span>Entrar na Reunião Online</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* TABS SELECTOR */}
      <div className="flex bg-black/40 p-1.5 rounded-2xl border border-white/10 max-w-xl overflow-x-auto custom-scrollbar">
        <button
          onClick={() => setActiveTab('books')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'books' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Acervo ({groupBooks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('agenda')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'agenda' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Agenda de Encontros</span>
        </button>

        <button
          onClick={() => setActiveTab('wall')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'wall' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Mural ({discussions.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('members')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'members' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Membros ({members.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('challenge')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'challenge' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Desafio do Mês</span>
        </button>
      </div>

      {/* TAB 1: GROUP BOOKS */}
      {activeTab === 'books' && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-title text-xl font-bold text-white">Acervo de Livros do Clube</h2>
            <button
              onClick={() => setShowAddBookModal(true)}
              className="px-4 py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs flex items-center gap-1.5 hover:bg-amber-400 transition-all cursor-pointer shadow-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Livro ao Clube</span>
            </button>
          </div>

          {groupBooks.length === 0 ? (
            <div className="glass-panel p-12 rounded-3xl bg-[#131722] border border-white/10 text-center flex flex-col items-center gap-3">
              <BookOpen className="w-10 h-10 text-amber-400" />
              <h3 className="font-serif-title text-base font-bold text-white">Nenhum livro vinculado a este clube ainda</h3>
              <p className="text-xs text-gray-400 font-light max-w-sm">
                Selecione livros da biblioteca pública ou faça o upload de um PDF exclusivo para os membros do clube.
              </p>
              <button
                onClick={() => setShowAddBookModal(true)}
                className="px-4 py-2 bg-amber-500 text-black font-bold text-xs rounded-xl mt-2 cursor-pointer"
              >
                Adicionar Primeiro Livro
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {groupBooks.map((b) => (
                <div
                  key={b.id}
                  className="glass-panel bg-[#131722] border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-amber-500/40 transition-all shadow-lg relative group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-4 truncate">
                      <img
                        src={b.cover_url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80'}
                        alt={b.title}
                        className="w-16 h-24 object-cover rounded-xl border border-white/10 shrink-0"
                      />
                      <div className="flex flex-col truncate">
                        <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">{b.category}</span>
                        <h4 className="font-serif-title text-base font-bold text-white truncate mt-0.5">{b.title}</h4>
                        <span className="text-xs text-gray-400 font-light truncate">{b.author}</span>
                        <span className="text-[10px] text-gray-500 font-mono mt-2">{b.pages_count} páginas</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeletingBook(b)}
                      title="Remover livro do clube"
                      className="p-2 rounded-xl text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/groups/${group.id}/read/${b.id}`}
                      className="w-full py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500 hover:text-black text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Ler no Clube</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: AGENDA DE ENCONTROS */}
      {activeTab === 'agenda' && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-title text-xl font-bold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-amber-400" />
              <span>Agenda Oficial de Encontros do Clube</span>
            </h2>

            {isOwner && (
              <button
                onClick={() => setShowEditModal(true)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs flex items-center gap-1.5 hover:bg-amber-400 transition-all cursor-pointer shadow-lg"
              >
                <Edit3 className="w-4 h-4" />
                <span>Configurar Agenda</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* LEFT COLUMN: SCHEDULE SUMMARY CARD */}
            <div className="md:col-span-1 glass-panel p-6 rounded-3xl bg-[#131722] border border-white/10 flex flex-col gap-5 shadow-xl h-fit">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>

              <div className="flex flex-col gap-1 text-left">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">Frequência dos Encontros</span>
                <h3 className="font-serif-title text-lg font-bold text-white">{scheduleSummaryStr}</h3>
              </div>

              {parsedSchedule?.meeting_link && (
                <a
                  href={parsedSchedule.meeting_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer"
                >
                  <Video className="w-4 h-4 text-black" />
                  <span>Acessar Sala do Google Meet / Zoom</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {/* RIGHT COLUMN: CALENDAR LIST OF MEETINGS */}
            <div className="md:col-span-2 glass-panel p-6 sm:p-8 rounded-3xl bg-[#131722] border border-white/10 flex flex-col gap-6 shadow-xl text-left">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <h3 className="font-serif-title text-base font-bold text-white flex items-center gap-2">
                  <Calendar className="w-4.5 h-4.5 text-indigo-400" />
                  <span>Próximas Datas de Reunião</span>
                </h3>
              </div>

              {!parsedSchedule ? (
                <div className="py-8 text-center text-xs text-gray-400">
                  Nenhuma agenda cadastrada. O moderador do clube pode configurar os dias no menu de edição.
                </div>
              ) : parsedSchedule.frequency === 'weekly' ? (
                <div className="flex flex-col gap-3">
                  {parsedSchedule.days_of_week?.map((day: string) => (
                    <div
                      key={day}
                      className="p-4 rounded-2xl bg-black/30 border border-amber-500/20 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 font-bold text-xs flex items-center justify-center shrink-0">
                          {day.substring(0, 3)}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-white">{day}</span>
                          <span className="text-xs text-gray-400 font-mono">
                            Horário: {parsedSchedule.meeting_time || '20:00'} (Encontro Semanal)
                          </span>
                        </div>
                      </div>

                      <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                        🔄 Recorrente
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {parsedSchedule.specific_dates?.map((dateStr: string, idx: number) => {
                    const d = new Date(dateStr + 'T00:00:00');
                    const isFirst = idx === 0;

                    return (
                      <div
                        key={dateStr}
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
                          isFirst ? 'bg-amber-500/10 border-amber-500/40' : 'bg-black/30 border-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 ${
                            isFirst ? 'bg-amber-500 text-black' : 'bg-white/10 text-white'
                          }`}>
                            {d.getDate()}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-white">
                              {d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
                            </span>
                            <span className="text-xs text-gray-400 font-mono">
                              Horário: {parsedSchedule.meeting_time || '20:00'}
                            </span>
                          </div>
                        </div>

                        {isFirst ? (
                          <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                            Próximo Encontro
                          </span>
                        ) : (
                          <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-white/5 text-gray-400 border border-white/10">
                            Agendado
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* TAB 3: DISCUSSION WALL WITH MENTIONS */}
      {activeTab === 'wall' && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-title text-xl font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-amber-400" />
              <span>Mural de Debates do Clube</span>
            </h2>
          </div>

          {/* POST NEW DISCUSSION FORM WITH @MENTION SELECTOR */}
          <form onSubmit={handlePostDiscussion} className="glass-panel p-6 rounded-3xl bg-[#131722] border border-white/10 flex flex-col gap-4 shadow-xl">
            
            {/* QUICK MENTION BAR */}
            {members.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-gray-400">
                  <span className="flex items-center gap-1">
                    <AtSign className="w-3.5 h-3.5 text-amber-400" />
                    <span>Marcar / Mencionar um Leitor no Post:</span>
                  </span>
                  <span className="text-[10px] text-gray-500 font-light">Clique para inserir @Nome</span>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1">
                  {members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleInsertMention(m.user_name)}
                      className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-amber-500/20 text-gray-300 hover:text-amber-300 border border-white/10 hover:border-amber-500/40 text-[11px] font-medium flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
                    >
                      <img
                        src={m.user_avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(m.user_name)}`}
                        alt={m.user_name}
                        className="w-4 h-4 rounded-full object-cover"
                      />
                      <span>@{m.user_name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <textarea
              ref={textareaRef}
              rows={3}
              placeholder="Inicie um debate ou mencione um membro com @Nome..."
              value={newDiscussionText}
              onChange={(e) => setNewDiscussionText(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs text-white leading-relaxed focus:outline-none focus:border-amber-500/50 font-serif"
            />

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <select
                value={selectedBookForDiscussion}
                onChange={(e) => setSelectedBookForDiscussion(e.target.value)}
                className="w-full sm:w-auto bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-amber-300 font-medium focus:outline-none cursor-pointer"
              >
                <option value="">Nenhum livro específico selecionado</option>
                {groupBooks.map((b) => (
                  <option key={b.id} value={b.title}>
                    Debater: {b.title}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={!newDiscussionText.trim() || isPostingDiscussion}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 shadow-md"
              >
                <Send className="w-3.5 h-3.5 text-black" />
                <span>{isPostingDiscussion ? 'Publicando...' : 'Publicar no Mural'}</span>
              </button>
            </div>
          </form>

          {/* DISCUSSIONS LIST WITH MENTION HIGHLIGHTING */}
          {discussions.length === 0 ? (
            <div className="glass-panel p-12 rounded-3xl bg-[#131722] border border-white/10 text-center text-xs text-gray-400">
              Nenhuma discussão iniciada ainda. Seja o primeiro a publicar no mural!
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {discussions.map((d) => {
                const isUserMentioned = user?.full_name && d.content.toLowerCase().includes(`@${user.full_name.toLowerCase()}`);

                return (
                  <div
                    key={d.id}
                    className={`glass-panel p-6 rounded-3xl transition-all flex flex-col gap-3 text-left shadow-lg ${
                      isUserMentioned
                        ? 'bg-gradient-to-r from-amber-500/10 via-[#131722] to-amber-500/5 border-2 border-amber-500/50 shadow-amber-500/10'
                        : 'bg-[#131722] border border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img
                          src={d.user_avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(d.user_name)}`}
                          alt={d.user_name}
                          className="w-9 h-9 rounded-full object-cover border border-amber-500/30"
                        />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-white flex items-center gap-2">
                            <span>{d.user_name}</span>
                            {isUserMentioned && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500 text-black flex items-center gap-1">
                                <Bell className="w-2.5 h-2.5 text-black" />
                                Você foi marcado!
                              </span>
                            )}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">
                            {new Date(d.created_at).toLocaleDateString('pt-BR')} às {new Date(d.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      {d.book_title && (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20">
                          📖 {d.book_title}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-gray-300 leading-relaxed font-serif pt-2 border-t border-white/5 whitespace-pre-wrap">
                      {renderFormattedContent(d.content)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MEMBERS */}
      {activeTab === 'members' && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-title text-xl font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-400" />
              <span>Participantes do Clube ({members.length})</span>
            </h2>

            {isOwner && (
              <button
                onClick={() => setShowAddMemberModal(true)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
              >
                <UserPlus className="w-4 h-4 text-black" />
                <span>Vincular Outro Usuário</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {members.map((m) => (
              <div
                key={m.id}
                className="glass-panel p-4 rounded-2xl bg-[#131722] border border-white/10 flex items-center justify-between gap-3 text-left shadow-md"
              >
                <div className="flex items-center gap-3 truncate">
                  <img
                    src={m.user_avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(m.user_name)}`}
                    alt={m.user_name}
                    className="w-10 h-10 rounded-full object-cover border border-amber-500/30 shrink-0"
                  />
                  <div className="flex flex-col truncate">
                    <span className="text-xs font-bold text-white truncate">{m.user_name}</span>
                    <span className="text-[10px] text-gray-400 font-mono">
                      Membro desde {new Date(m.joined_at).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                    m.role === 'owner'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-white/5 text-gray-400 border border-white/10'
                  }`}
                >
                  {m.role === 'owner' ? 'Moderador' : 'Leitor'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: READ-A-THON CHALLENGE */}
      {activeTab === 'challenge' && (
        <GroupChallengeCard
          challenge={challenge}
          participants={participants}
          isOwner={isOwner}
          onCreateChallenge={handleCreateChallenge}
        />
      )}

      {/* EDIT GROUP MODAL WITH SCHEDULE */}
      {showEditModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-lg glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif-title text-lg font-bold text-white">Editar Clube de Leitura</h3>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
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

              {/* FOTO E CAPA EDIT INPUTS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300">Foto / Logo do Clube</label>
                  <input
                    ref={editImageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleEditImageSelect}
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
                    onChange={handleEditCoverSelect}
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

              <button
                type="submit"
                disabled={!editGroupName.trim()}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
              >
                <Save className="w-4 h-4 text-black" />
                <span>Salvar Alterações</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DELETE GROUP MODAL */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-sm glass-panel bg-[#131722] border border-red-500/30 rounded-3xl p-6 flex flex-col items-center gap-4 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 border border-red-500/30 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-serif-title text-lg font-bold text-white">Excluir Clube Privado?</h3>
              <p className="text-xs text-gray-400 leading-relaxed font-light">
                Tem certeza que deseja excluir este clube de leitura? Esta ação removerá o clube da plataforma.
              </p>
            </div>
            <div className="flex items-center gap-3 w-full mt-2">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteGroup}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                Sim, Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD MEMBER DIRECTLY MODAL */}
      {showAddMemberModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif-title text-lg font-bold text-white">Vincular Novo Leitor ao Clube</h3>
              </div>
              <button
                onClick={() => setShowAddMemberModal(false)}
                className="p-1 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMemberByOwner} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Nome do Leitor / Participante *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Carlos Andrade, Marina Silva..."
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <button
                type="submit"
                disabled={!newMemberName.trim() || isAddingMember}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer mt-2 disabled:opacity-50 shadow-lg"
              >
                <UserPlus className="w-4 h-4 text-black" />
                <span>{isAddingMember ? 'Vinculando...' : 'Adicionar ao Clube'}</span>
              </button>
            </form>

          </div>
        </div>
      )}

      {/* ADD BOOK MODAL WITH DUAL TABS */}
      {showAddBookModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-xl glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif-title text-lg font-bold text-white">Adicionar Livro ao Clube</h3>
              </div>
              <button
                onClick={() => setShowAddBookModal(false)}
                className="p-1 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex bg-black/40 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => setAddBookMode('select_public')}
                className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  addBookMode === 'select_public' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Globe className="w-4 h-4" />
                <span>Biblioteca Pública</span>
              </button>
              <button
                onClick={() => setAddBookMode('upload_new')}
                className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  addBookMode === 'upload_new' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>Upload PDF Exclusivo</span>
              </button>
            </div>

            {addBookMode === 'select_public' && (
              <div className="flex flex-col gap-4">
                <p className="text-xs text-gray-400 font-light">
                  Selecione livros disponíveis na biblioteca pública para disponibilizar aos membros deste clube:
                </p>

                {publicBooks.length === 0 ? (
                  <div className="py-8 text-center text-xs text-gray-400 italic">
                    Nenhum livro público encontrado na plataforma.
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 max-h-80 overflow-y-auto custom-scrollbar pr-1">
                    {publicBooks.map((pb) => {
                      const isLinked = groupBookIds.has(pb.id);
                      return (
                        <div
                          key={pb.id}
                          className="p-3.5 rounded-2xl bg-black/30 border border-white/10 flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3 truncate">
                            <img
                              src={pb.cover_url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80'}
                              alt={pb.title}
                              className="w-10 h-14 object-cover rounded-lg border border-white/10 shrink-0"
                            />
                            <div className="flex flex-col truncate">
                              <span className="text-xs font-bold text-white truncate">{pb.title}</span>
                              <span className="text-[11px] text-gray-400 font-light truncate">{pb.author}</span>
                              <span className="text-[10px] text-amber-400/80 font-mono">{pb.category}</span>
                            </div>
                          </div>

                          <button
                            onClick={() => handleLinkPublicBook(pb.id)}
                            disabled={isLinked}
                            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                              isLinked
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                                : 'bg-amber-500 text-black hover:bg-amber-400 shadow-md'
                            }`}
                          >
                            {isLinked ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Vinculado</span>
                              </>
                            ) : (
                              <>
                                <Link2 className="w-3.5 h-3.5" />
                                <span>Vincular ao Clube</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {addBookMode === 'upload_new' && (
              <form onSubmit={handleUploadGroupBook} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300">Arquivo PDF do Livro *</label>
                  <input
                    type="file"
                    accept="application/pdf"
                    required
                    onChange={(e) => e.target.files?.[0] && handleGroupBookSelect(e.target.files[0])}
                    className="text-xs text-gray-300 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-amber-500 file:text-black hover:file:bg-amber-400 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-gray-300">Título *</label>
                    <input
                      type="text"
                      required
                      value={bookTitle}
                      onChange={(e) => setBookTitle(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-gray-300">Autor *</label>
                    <input
                      type="text"
                      required
                      value={bookAuthor}
                      onChange={(e) => setBookAuthor(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300">Resumo Gerado pela IA</label>
                  <textarea
                    rows={3}
                    value={bookSummary}
                    onChange={(e) => setBookSummary(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white leading-relaxed focus:outline-none font-serif"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!bookFile || isUploadingBook || isParsingBook}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer mt-2 disabled:opacity-50 shadow-lg"
                >
                  <Upload className="w-4 h-4 text-black" />
                  <span>{isUploadingBook ? 'Enviando Livro Exclusivo...' : 'Salvar no Acervo do Clube'}</span>
                </button>
              </form>
            )}

          </div>
        </div>
      )}

      {/* REMOVE BOOK CONFIRMATION MODAL */}
      {deletingBook && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="glass-panel p-6 sm:p-8 rounded-3xl bg-[#131722] border border-red-500/30 max-w-md w-full flex flex-col gap-6 shadow-2xl">
            <div className="flex items-center gap-3 text-red-400">
              <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/20">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Remover Livro do Clube</h3>
                <p className="text-xs text-gray-400">Esta ação desvinculará o livro deste clube de leitura.</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#0c0e14] border border-white/5 flex items-center gap-3">
              <img
                src={deletingBook.cover_url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80'}
                alt={deletingBook.title}
                className="w-12 h-16 object-cover rounded-lg border border-white/10 shrink-0"
              />
              <div className="flex flex-col truncate">
                <span className="text-xs font-bold text-white truncate">{deletingBook.title}</span>
                <span className="text-[11px] text-gray-400 truncate">{deletingBook.author}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setDeletingBook(null)}
                disabled={isRemovingBook}
                className="px-4 py-2.5 rounded-xl border border-white/10 text-xs font-bold text-gray-300 hover:bg-white/5 transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleRemoveBookSubmit}
                disabled={isRemovingBook}
                className="px-4 py-2.5 rounded-xl bg-red-500 text-white font-bold text-xs hover:bg-red-600 transition-all cursor-pointer shadow-lg disabled:opacity-50 flex items-center gap-1.5"
              >
                {isRemovingBook ? 'Removendo...' : 'Remover do Clube'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
