import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  Users, ShieldCheck, Copy, Check, Plus, BookOpen, MessageSquare, Send, ArrowLeft, Upload, X, Globe, Link2, Edit3, Trash2, Save, AlertCircle, UserPlus, Image as ImageIcon 
} from 'lucide-react';
import type { Book, GroupDiscussion, GroupMember, ReadingGroup, UserProfile } from '../types';
import { apiService } from '../lib/supabase';
import { parsePDFFile } from '../lib/pdfUtils';
import { generateAISummaryAndChapters } from '../lib/aiSearch';

interface GroupDetailProps {
  user: UserProfile | null;
}

export const GroupDetail: React.FC<GroupDetailProps> = ({ user }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [group, setGroup] = useState<ReadingGroup | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [groupBooks, setGroupBooks] = useState<Book[]>([]);
  const [publicBooks, setPublicBooks] = useState<Book[]>([]);
  const [discussions, setDiscussions] = useState<GroupDiscussion[]>([]);

  const [activeTab, setActiveTab] = useState<'books' | 'wall' | 'members'>('books');
  const [isLoading, setIsLoading] = useState(true);

  // Edit / Delete Group States
  const [showEditModal, setShowEditModal] = useState(false);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupDesc, setEditGroupDesc] = useState('');
  const [editGroupImage, setEditGroupImage] = useState('');
  const [editGroupCover, setEditGroupCover] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const editImageInputRef = React.useRef<HTMLInputElement | null>(null);
  const editCoverInputRef = React.useRef<HTMLInputElement | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Add Member Modal State
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [isAddingMember, setIsAddingMember] = useState(false);

  // New Discussion Form State
  const [newDiscussionText, setNewDiscussionText] = useState('');
  const [selectedBookForDiscussion, setSelectedBookForDiscussion] = useState<string>('');
  const [isPostingDiscussion, setIsPostingDiscussion] = useState(false);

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
        const groupList = await apiService.getReadingGroups(user.id);
        const found = groupList.find((g) => g.id === id);

        if (!found) {
          navigate('/groups');
          return;
        }

        setGroup(found);
        setEditGroupName(found.name);
        setEditGroupDesc(found.description || '');

        const [mList, bList, allPublic, dList] = await Promise.all([
          apiService.getGroupMembers(id),
          apiService.getBooks(id),
          apiService.getBooks(),
          apiService.getGroupDiscussions(id),
        ]);

        setMembers(mList);
        setGroupBooks(bList);
        setPublicBooks(allPublic);
        setDiscussions(dList);
      } catch (err) {
        console.error('Error loading group detail:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadGroupData();
  }, [id, user, navigate]);

  const refreshGroupBooks = async () => {
    if (!group) return;
    const updatedBooks = await apiService.getBooks(group.id);
    setGroupBooks(updatedBooks);
  };

  const refreshGroupMembers = async () => {
    if (!group) return;
    const updatedMembers = await apiService.getGroupMembers(group.id);
    setMembers(updatedMembers);
  };

  const copyInviteCode = () => {
    if (!group) return;
    navigator.clipboard.writeText(group.invite_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  // Add Member Directly
  const handleAddMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !newMemberName.trim() || isAddingMember) return;

    setIsAddingMember(true);
    try {
      await apiService.addMemberToGroup(group.id, newMemberName.trim());
      setNewMemberName('');
      setShowAddMemberModal(false);
      await refreshGroupMembers();
    } catch (err) {
      console.error('Error adding member to group:', err);
    } finally {
      setIsAddingMember(false);
    }
  };

  const handleEditImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingImage(true);
    try {
      const url = await apiService.uploadFileToStorage(file, 'groups');
      setEditGroupImage(url);
    } catch (err) {
      console.error('Erro ao subir imagem:', err);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleEditCoverSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const url = await apiService.uploadFileToStorage(file, 'groups');
      setEditGroupCover(url);
    } catch (err) {
      console.error('Erro ao subir capa:', err);
    } finally {
      setIsUploadingCover(false);
    }
  };

  // Save Edit Group
  const handleSaveEditGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !editGroupName.trim()) return;

    try {
      const updated = await apiService.updateReadingGroup(group.id, {
        name: editGroupName.trim(),
        description: editGroupDesc.trim(),
        image_url: editGroupImage || undefined,
        cover_url: editGroupCover || undefined,
      });
      setGroup(updated);
      setShowEditModal(false);
    } catch (err) {
      console.error('Error updating group:', err);
    }
  };

  // Delete Group
  const handleDeleteGroup = async () => {
    if (!group) return;
    try {
      await apiService.deleteReadingGroup(group.id);
      navigate('/groups');
    } catch (err) {
      console.error('Error deleting group:', err);
    }
  };

  // Submit Discussion
  const handlePostDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !user || !newDiscussionText.trim() || isPostingDiscussion) return;

    setIsPostingDiscussion(true);
    try {
      const selectedB = groupBooks.find((b) => b.id === selectedBookForDiscussion);
      await apiService.addGroupDiscussion(
        group.id,
        user,
        newDiscussionText.trim(),
        selectedB?.id,
        selectedB?.title
      );

      setNewDiscussionText('');
      setSelectedBookForDiscussion('');
      const updatedD = await apiService.getGroupDiscussions(group.id);
      setDiscussions(updatedD);
    } catch (err) {
      console.error('Error posting discussion:', err);
    } finally {
      setIsPostingDiscussion(false);
    }
  };

  // Link Public Book to Group
  const handleLinkPublicBook = async (bookId: string) => {
    if (!group) return;
    try {
      await apiService.linkBookToGroup(group.id, bookId);
      await refreshGroupBooks();
    } catch (err) {
      console.error('Error linking public book:', err);
    }
  };

  // Remove Book from Group
  const handleRemoveBookSubmit = async () => {
    if (!group || !deletingBook || isRemovingBook) return;
    setIsRemovingBook(true);
    try {
      await apiService.removeBookFromGroup(group.id, deletingBook.id);
      setDeletingBook(null);
      await refreshGroupBooks();
    } catch (err) {
      console.error('Error removing book from group:', err);
    } finally {
      setIsRemovingBook(false);
    }
  };

  // Handle Book File Selection for Group
  const handleGroupBookSelect = async (file: File) => {
    setBookFile(file);
    const cleanTitle = file.name.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ');
    setBookTitle(cleanTitle);

    setIsParsingBook(true);
    try {
      const parsed = await parsePDFFile(file);
      const fullText = parsed.chunks ? parsed.chunks.map((c) => c.content).join(' ') : parsed.rawText;
      const aiRes = await generateAISummaryAndChapters(fullText, cleanTitle, bookAuthor || 'Autor');
      setBookSummary(aiRes.summary);
    } catch (err) {
      console.warn('Error parsing PDF for group:', err);
    } finally {
      setIsParsingBook(false);
    }
  };

  // Submit Exclusive Group Book
  const handleUploadGroupBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !user || !bookFile || isUploadingBook) return;

    setIsUploadingBook(true);
    try {
      const pdfPublicUrl = await apiService.uploadPDFToStorage(bookFile);

      await apiService.addBook({
        user_id: user.id,
        group_id: group.id,
        title: bookTitle || bookFile.name.replace(/\.pdf$/i, ''),
        author: bookAuthor || 'Autor Desconhecido',
        category: bookCategory,
        description: bookSummary || 'Livro exclusivo do grupo.',
        summary: bookSummary || 'Livro exclusivo do grupo.',
        cover_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
        file_url: pdfPublicUrl,
        pages_count: 100,
        estimated_read_time_min: 60,
        file_size_bytes: bookFile.size,
        is_public: false,
      });

      setShowAddBookModal(false);
      setBookFile(null);
      setBookTitle('');
      setBookAuthor('');
      setBookSummary('');

      await refreshGroupBooks();
    } catch (err) {
      console.error('Error uploading group book:', err);
    } finally {
      setIsUploadingBook(false);
    }
  };

  if (isLoading) {
    return <div className="py-24 text-center text-xs text-gray-400">Carregando detalhes do clube...</div>;
  }

  if (!group) return null;

  const isOwner = group.owner_id === user?.id;
  const groupBookIds = new Set(groupBooks.map((b) => b.id));

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-8 pb-12">
      
      {/* HEADER HERO WITH COVER BANNER AND GROUP LOGO */}
      <div className="relative rounded-3xl glass-panel bg-[#131722] border border-white/10 overflow-hidden shadow-2xl">
        {/* COVER BANNER */}
        <div className="h-44 sm:h-56 w-full relative overflow-hidden bg-gradient-to-r from-amber-500/20 via-indigo-500/20 to-amber-500/20">
          {group.cover_url ? (
            <img
              src={group.cover_url}
              alt={group.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-tr from-amber-500/20 via-[#131722] to-indigo-500/30" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#131722] via-[#131722]/60 to-black/30" />

          {/* BACK BUTTON */}
          <Link
            to="/groups"
            className="absolute top-4 left-4 z-20 p-2.5 rounded-2xl bg-black/60 backdrop-blur-md text-gray-300 hover:text-white border border-white/15 transition-colors shadow-lg"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          {/* CODE SHARE & EDIT ACTIONS AT TOP RIGHT */}
          <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
            <div className="flex items-center gap-3 bg-black/70 backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-white/15 shadow-lg">
              <div className="flex flex-col">
                <span className="text-[9px] text-gray-400 uppercase font-semibold">Código</span>
                <span className="text-xs font-bold text-amber-300 font-mono">{group.invite_code}</span>
              </div>
              <button
                onClick={copyInviteCode}
                className="p-1.5 rounded-xl bg-amber-500 text-black hover:bg-amber-400 transition-all cursor-pointer shadow-md"
                title="Copiar código"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            {isOwner && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setEditGroupName(group.name);
                    setEditGroupDesc(group.description || '');
                    setEditGroupImage(group.image_url || '');
                    setEditGroupCover(group.cover_url || '');
                    setShowEditModal(true);
                  }}
                  className="p-2.5 rounded-2xl bg-black/70 backdrop-blur-md hover:bg-amber-500 hover:text-black text-amber-300 border border-white/15 transition-colors cursor-pointer shadow-lg"
                  title="Editar Clube"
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

        {/* HERO DETAILS CONTENT OVERLAPPING BANNER */}
        <div className="p-6 sm:p-8 pt-0 relative z-10 flex flex-col sm:flex-row items-start sm:items-end gap-5 -mt-10 sm:-mt-14">
          {/* GROUP LOGO / AVATAR */}
          <div className="shrink-0">
            {group.image_url ? (
              <img
                src={group.image_url}
                alt={group.name}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl object-cover border-4 border-[#131722] shadow-2xl bg-[#131722]"
              />
            ) : (
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-[#131722] border-4 border-[#131722] flex items-center justify-center shadow-2xl">
                <Users className="w-10 h-10 text-amber-400" />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Clube Privado Exclusivo
              </span>
            </div>

            <h1 className="font-serif-title text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {group.name}
            </h1>
            <p className="text-xs text-gray-400 font-light max-w-2xl leading-relaxed">
              {group.description || 'Sem descrição cadastrada.'}
            </p>
          </div>
        </div>
      </div>

      {/* TABS SELECTOR */}
      <div className="flex bg-black/40 p-1.5 rounded-2xl border border-white/10 max-w-md">
        <button
          onClick={() => setActiveTab('books')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'books' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Livros do Clube ({groupBooks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('wall')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'wall' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Mural de Debates ({discussions.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('members')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'members' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Membros ({members.length})</span>
        </button>
      </div>

      {/* TAB 1: GROUP BOOKS */}
      {activeTab === 'books' && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-title text-xl font-bold text-white">Acervo do Clube</h2>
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
                Selecione livros existentes da biblioteca pública ou faça o upload de um PDF exclusivo para os membros do clube.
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
                      className="flex-1 py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-amber-400 transition-all cursor-pointer shadow-md"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Entrar na Sala de Leitura</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeletingBook(b)}
                      title="Remover do clube"
                      className="px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-all cursor-pointer font-bold text-xs flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WALL & DISCUSSIONS */}
      {activeTab === 'wall' && (
        <div className="flex flex-col gap-6">
          <form onSubmit={handlePostDiscussion} className="glass-panel p-5 rounded-3xl bg-[#131722] border border-white/10 flex flex-col gap-3">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-amber-400" />
              <span>Publicar Comentário no Mural do Clube</span>
            </span>

            {groupBooks.length > 0 && (
              <select
                value={selectedBookForDiscussion}
                onChange={(e) => setSelectedBookForDiscussion(e.target.value)}
                className="bg-[#0c0e14] border border-white/10 rounded-xl px-3 py-2 text-xs text-amber-300 focus:outline-none max-w-xs font-medium cursor-pointer"
              >
                <option value="">Debate Geral (Sem livro específico)</option>
                {groupBooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    Relacionado a: {b.title}
                  </option>
                ))}
              </select>
            )}

            <textarea
              rows={3}
              required
              placeholder="Compartilhe seus pensamentos, trechos marcantes ou dúvidas sobre os livros com o clube..."
              value={newDiscussionText}
              onChange={(e) => setNewDiscussionText(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 text-xs text-white leading-relaxed focus:outline-none focus:border-amber-500/50"
            />

            <button
              type="submit"
              disabled={!newDiscussionText.trim() || isPostingDiscussion}
              className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-xs font-bold flex items-center justify-center gap-2 transition-all self-end disabled:opacity-50 cursor-pointer shadow-lg"
            >
              <Send className="w-3.5 h-3.5 text-black" />
              <span>{isPostingDiscussion ? 'Publicando...' : 'Publicar no Mural'}</span>
            </button>
          </form>

          {discussions.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-400 italic">
              Nenhuma publicação no mural ainda. Seja o primeiro a iniciar o debate!
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {discussions.map((dsc) => (
                <div
                  key={dsc.id}
                  className="glass-panel p-5 rounded-2xl bg-[#131722] border border-white/10 flex flex-col gap-3 text-left"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={dsc.user_avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(dsc.user_name)}`}
                        alt={dsc.user_name}
                        className="w-8 h-8 rounded-full object-cover border border-amber-500/30"
                      />
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-white">{dsc.user_name}</span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          {new Date(dsc.created_at).toLocaleDateString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>

                    {dsc.book_title && (
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[10px] font-mono">
                        📖 {dsc.book_title}
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-gray-200 leading-relaxed font-sans whitespace-pre-wrap">
                    {dsc.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MEMBERS LIST */}
      {activeTab === 'members' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-title text-xl font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-400" />
              <span>Participantes do Clube ({members.length})</span>
            </h2>

            <button
              onClick={() => setShowAddMemberModal(true)}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
            >
              <UserPlus className="w-4 h-4" />
              <span>Vincular Membro ao Clube</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {members.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-2xl glass-panel bg-[#131722] border border-white/10 flex items-center gap-3.5"
              >
                <img
                  src={m.user_avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(m.user_name)}`}
                  alt={m.user_name}
                  className="w-10 h-10 rounded-full object-cover border border-amber-500/40"
                />
                <div className="flex flex-col truncate">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white truncate">{m.user_name}</span>
                    {m.role === 'owner' && (
                      <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        Dono do Clube
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-400 font-mono">
                    Entrou em {new Date(m.joined_at).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ADD / LINK MEMBER MODAL */}
      {showAddMemberModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif-title text-lg font-bold text-white">Vincular Membro ao Clube</h3>
              </div>
              <button
                onClick={() => setShowAddMemberModal(false)}
                className="p-1 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMemberSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Nome Completo do Leitor *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Maria Silva, Lucas Andrade..."
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <p className="text-[11px] text-gray-400 leading-relaxed font-light">
                O leitor será vinculado instantaneamente como participante ativo deste clube e terá acesso aos livros e discussões exclusivas.
              </p>

              <button
                type="submit"
                disabled={!newMemberName.trim() || isAddingMember}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer mt-2 disabled:opacity-50 shadow-lg"
              >
                <UserPlus className="w-4 h-4 text-black" />
                <span>{isAddingMember ? 'Adicionando...' : 'Confirmar & Vincular Membro'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT GROUP MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl">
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
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none"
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
