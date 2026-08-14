import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { BookOpen, Clock, FileText, Bot, ArrowLeft, CheckCircle, Sparkles, Edit3, Trash2, X, Save, AlertTriangle, Upload, Image as ImageIcon, Plus, Check } from 'lucide-react';
import type { Book, UserProfile, BookCategory } from '../types';
import { apiService } from '../lib/supabase';
import { formatReadingTime } from '../lib/pdfUtils';

interface BookDetailProps {
  user: UserProfile | null;
}

export const BookDetail: React.FC<BookDetailProps> = ({ user }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit Modal State
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [editCategory, setEditCategory] = useState<BookCategory>('Outros');
  const [editSummary, setEditSummary] = useState('');
  const [editCoverUrl, setEditCoverUrl] = useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Categories State
  const [categories, setCategories] = useState<string[]>([]);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Delete Modal State
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeletingLoading, setIsDeletingLoading] = useState(false);

  useEffect(() => {
    async function loadBook() {
      if (!id) return;
      setLoading(true);
      try {
        const fetched = await apiService.getBookById(id);
        const catList = await apiService.getCategories();
        setCategories(catList);

        if (fetched && user) {
          const progress = await apiService.getReadingProgress(fetched.id, user.id);
          fetched.user_progress = progress || undefined;
          
          setEditTitle(fetched.title);
          setEditAuthor(fetched.author);
          setEditCategory(fetched.category || 'Outros');
          setEditSummary(fetched.summary || fetched.description || '');
          setEditCoverUrl(fetched.cover_url || '');
        }
        setBook(fetched);
      } catch (err) {
        console.error('Error loading book details:', err);
      } finally {
        setLoading(false);
      }
    }
    loadBook();
  }, [id, user]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    const nameClean = newCategoryName.trim();
    const updatedCats = await apiService.addCategory(nameClean);
    setCategories(updatedCats);
    setEditCategory(nameClean);
    setNewCategoryName('');
    setShowAddCategory(false);
  };

  const handleCoverSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    try {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (dataUrl) {
          setEditCoverUrl(dataUrl);
        }
      };
      reader.readAsDataURL(file);

      const uploadedUrl = await apiService.uploadCoverToStorage(file);
      if (uploadedUrl && !uploadedUrl.startsWith('data:image')) {
        setEditCoverUrl(uploadedUrl);
      }
    } catch (err) {
      console.error('Erro ao enviar foto de capa:', err);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!book) return;

    setIsSaving(true);
    try {
      const updated = await apiService.updateBook(book.id, {
        title: editTitle,
        author: editAuthor,
        category: editCategory,
        summary: editSummary,
        description: editSummary,
        cover_url: editCoverUrl,
      });

      setBook((prev) => (prev ? { ...prev, ...updated } : null));
      setIsEditing(false);
    } catch (err) {
      console.error('Error updating book:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBook = async () => {
    if (!book) return;
    setIsDeletingLoading(true);
    try {
      await apiService.deleteBook(book.id);
      navigate('/books');
    } catch (err) {
      console.error('Error deleting book:', err);
    } finally {
      setIsDeletingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-gray-400 flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs">Carregando detalhes do livro...</span>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="py-20 text-center flex flex-col items-center gap-3">
        <h2 className="font-serif-title text-2xl font-bold text-white">Livro não encontrado</h2>
        <p className="text-xs text-gray-400">O livro solicitado não existe ou foi removido.</p>
        <Link to="/books" className="text-xs font-bold text-amber-400 hover:underline">
          Voltar para a biblioteca
        </Link>
      </div>
    );
  }

  const progress = book.user_progress;
  const currentPage = progress?.current_page || 1;
  const totalPages = book.pages_count || 1;
  const percentage = Math.min(100, Math.round((currentPage / totalPages) * 100));

  return (
    <div className="flex flex-col gap-8 pb-12 max-w-5xl mx-auto">
      
      {/* HEADER TOP ACTIONS BAR */}
      <div className="flex items-center justify-between">
        <Link
          to="/books"
          className="flex items-center gap-2 text-xs text-gray-400 hover:text-amber-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para a biblioteca</span>
        </Link>

        {/* EDIT & DELETE BUTTONS */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 transition-all"
            title="Editar informações do livro"
          >
            <Edit3 className="w-3.5 h-3.5 text-amber-400" />
            <span>Editar Livro</span>
          </button>

          <button
            onClick={() => setIsDeleting(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 transition-all"
            title="Excluir livro permanentemente"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-400" />
            <span>Excluir</span>
          </button>
        </div>
      </div>

      {/* HERO SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 p-8 rounded-3xl glass-panel bg-[#131722] border border-white/10 relative overflow-hidden">
        
        {/* LEFT COLUMN: COVER */}
        <div className="flex flex-col items-center md:items-start gap-4">
          <div className="relative w-48 md:w-full aspect-[2/3] rounded-2xl overflow-hidden book-shadow border border-white/10 bg-black/40 flex items-center justify-center">
            {book.cover_url ? (
              <img
                src={book.cover_url}
                alt={book.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full p-6 bg-gradient-to-br from-[#1e2330] via-[#151924] to-[#0c0e14] flex flex-col justify-between items-start text-left">
                <BookOpen className="w-8 h-8 text-amber-400" />
                <div>
                  <h4 className="font-serif-title text-base font-bold text-white leading-tight">{book.title}</h4>
                  <span className="text-xs text-gray-400">{book.author}</span>
                </div>
                <span className="text-[10px] text-amber-400/80 font-mono">{book.pages_count} páginas</span>
              </div>
            )}
          </div>

          <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20 uppercase tracking-wide">
            Sessão: {book.category}
          </span>
        </div>

        {/* RIGHT COLUMN: METADATA & ACTIONS */}
        <div className="md:col-span-2 flex flex-col justify-between gap-6">
          
          <div className="flex flex-col gap-3">
            <div>
              <h1 className="font-serif-title text-3xl md:text-4xl font-bold text-white leading-tight">
                {book.title}
              </h1>
              <p className="text-sm text-gray-400 font-light mt-1">Por {book.author}</p>
            </div>

            {/* METRICS BADGES */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-2">
              <div className="p-3 rounded-2xl bg-black/30 border border-white/5 flex flex-col gap-1">
                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-amber-400" />
                  Páginas
                </span>
                <span className="font-serif-title text-xl font-bold text-white">{book.pages_count}</span>
              </div>

              <div className="p-3 rounded-2xl bg-black/30 border border-white/5 flex flex-col gap-1">
                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-indigo-400" />
                  Tempo Estimado
                </span>
                <span className="font-serif-title text-xl font-bold text-white">~{book.estimated_read_time_min} min</span>
              </div>

              <div className="p-3 rounded-2xl bg-black/30 border border-white/5 flex flex-col gap-1 col-span-2 sm:col-span-1">
                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                  Progresso
                </span>
                <span className="font-serif-title text-xl font-bold text-emerald-400">{percentage}%</span>
              </div>
            </div>

            {/* PROGRESS BAR */}
            {progress && (
              <div className="flex flex-col gap-1.5 p-3.5 rounded-2xl bg-black/20 border border-white/5">
                <div className="flex justify-between text-xs text-gray-300">
                  <span>Sua leitura atual</span>
                  <span className="font-bold text-amber-400">Página {currentPage} de {totalPages}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-amber-300"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                {progress.total_time_seconds > 0 && (
                  <span className="text-[11px] text-gray-400 mt-0.5">
                    Tempo investido neste livro: {formatReadingTime(progress.total_time_seconds)}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* MAIN CALL TO ACTION BUTTONS */}
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Link
              to={`/read/${book.id}`}
              className="w-full sm:flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xl shadow-amber-500/20"
            >
              <BookOpen className="w-4 h-4 fill-black" />
              <span>{progress ? 'Continuar Leitura do PDF' : 'Iniciar Leitura Agora'}</span>
            </Link>

            <Link
              to={`/chat?bookId=${book.id}`}
              className="w-full sm:flex-1 py-3.5 px-6 rounded-2xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 font-bold text-xs border border-indigo-500/30 flex items-center justify-center gap-2 transition-all"
            >
              <Bot className="w-4 h-4 text-indigo-400" />
              <span>Perguntar à IA sobre este Livro</span>
            </Link>
          </div>

        </div>

      </div>

      {/* SUMMARY & SYNOPSIS SECTION */}
      <div className="p-8 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs uppercase tracking-wider">
          <Sparkles className="w-4 h-4" />
          <span>Resumo Inteligente & Síntese</span>
        </div>
        <h2 className="font-serif-title text-2xl font-bold text-white">Sobre esta obra</h2>
        
        <div className="text-xs text-gray-300 font-light leading-relaxed whitespace-pre-line space-y-4">
          <p>{book.summary || book.description}</p>
        </div>
      </div>

      {/* LARGER EDIT BOOK MODAL */}
      {isEditing && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="glass-panel p-6 sm:p-8 rounded-3xl bg-[#131722] border border-white/15 w-full max-w-2xl flex flex-col gap-6 shadow-2xl relative my-auto">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-serif-title text-xl font-bold text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                Editar Informações do Livro
              </h3>
              <button
                onClick={() => setIsEditing(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-5">
              
              {/* COVER UPLOAD FIELD */}
              <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-black/30 border border-white/5">
                <div className="w-20 h-28 rounded-xl bg-black/50 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center shadow-lg">
                  {editCoverUrl ? (
                    <img src={editCoverUrl} alt="Capa Preview" className="w-full h-full object-cover" />
                  ) : (
                    <BookOpen className="w-8 h-8 text-amber-400" />
                  )}
                </div>

                <div className="flex flex-col gap-2 flex-1 text-center sm:text-left">
                  <span className="text-xs font-semibold text-gray-300 flex items-center justify-center sm:justify-start gap-1.5">
                    <ImageIcon className="w-4 h-4 text-amber-400" />
                    <span>Imagem de Capa da Obra</span>
                  </span>

                  <input
                    ref={coverFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCoverSelect}
                    className="hidden"
                  />

                  <button
                    type="button"
                    disabled={isUploadingPhoto}
                    onClick={() => coverFileInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500 hover:text-black text-amber-300 font-bold text-xs flex items-center gap-2 border border-amber-500/30 transition-all self-center sm:self-start disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{isUploadingPhoto ? 'Enviando Capa...' : 'Alterar Imagem da Capa'}</span>
                  </button>

                  <span className="text-[11px] text-gray-400 font-light">
                    Selecione um arquivo de imagem (PNG, JPG, WebP) para atualizar a capa do livro.
                  </span>
                </div>
              </div>

              {/* TITLE & AUTHOR FIELDS GRID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300">Título do Livro *</label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300">Autor(a) *</label>
                  <input
                    type="text"
                    required
                    value={editAuthor}
                    onChange={(e) => setEditAuthor(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              {/* CATEGORY SELECT DROPDOWN WITH CUSTOM CATEGORY CREATION */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-gray-300">Sessão / Categoria *</label>
                  <button
                    type="button"
                    onClick={() => setShowAddCategory(!showAddCategory)}
                    className="text-[11px] text-amber-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+ Criar Categoria</span>
                  </button>
                </div>

                {!showAddCategory ? (
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full bg-[#0c0e14] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50 cursor-pointer font-medium"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat} className="bg-[#131722] text-white">
                        {cat}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Nome da nova categoria..."
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      className="flex-1 bg-black/60 border border-amber-500/50 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCreateCategory}
                      className="px-3 py-2 bg-amber-500 text-black font-bold rounded-xl text-xs flex items-center gap-1 shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                )}
              </div>

              {/* SUMMARY TEXTAREA */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Resumo / Síntese da Obra</label>
                <textarea
                  rows={5}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  placeholder="Escreva ou edite a síntese da obra..."
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-xs text-white leading-relaxed focus:outline-none focus:border-amber-500/50"
                />
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex items-center gap-3 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-300 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50"
                >
                  <Save className="w-4 h-4 text-black" />
                  <span>{isSaving ? 'Salvar Alterações...' : 'Salvar Alterações'}</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {isDeleting && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel p-6 sm:p-8 rounded-3xl bg-[#131722] border border-red-500/30 w-full max-w-md flex flex-col gap-4 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            
            <h3 className="font-serif-title text-xl font-bold text-white">Excluir Livro?</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Tem certeza que deseja excluir o livro <strong className="text-white">"{book.title}"</strong> da sua biblioteca? Esta ação não pode ser desfeita.
            </p>

            <div className="flex gap-3 mt-2">
              <button
                type="button"
                onClick={() => setIsDeleting(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeletingLoading}
                onClick={handleDeleteBook}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-red-500/20"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingLoading ? 'Excluindo...' : 'Sim, Excluir'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
