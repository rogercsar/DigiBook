import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, FileText, Edit3, Trash2, X, Save, Image as ImageIcon, Plus, Check, AlertTriangle, Star, MessageSquare } from 'lucide-react';
import type { Book, BookCategory, UserProfile } from '../types';
import { apiService } from '../lib/supabase';
import { BookReviewModal } from './BookReviewModal';

interface BookCardProps {
  book: Book;
  user?: UserProfile | null;
  onBookDeleted?: (bookId: string) => void;
  onBookUpdated?: (updatedBook: Book) => void;
}

export const BookCard: React.FC<BookCardProps> = ({ book, user = null, onBookDeleted, onBookUpdated }) => {
  const [imgError, setImgError] = useState(false);
  const [currentBook, setCurrentBook] = useState<Book>(book);
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);

  // Review Modal State
  const [showReviewModal, setShowReviewModal] = useState(false);

  // Edit Modal
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(book.title);
  const [editAuthor, setEditAuthor] = useState(book.author);
  const [editCategory, setEditCategory] = useState<BookCategory>(book.category || 'Outros');
  const [editSummary, setEditSummary] = useState(book.summary || book.description || '');
  const [editCoverUrl, setEditCoverUrl] = useState(book.cover_url || '');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Categories State
  const [categories, setCategories] = useState<string[]>([]);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Delete Modal
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeletingLoading, setIsDeletingLoading] = useState(false);

  useEffect(() => {
    setCurrentBook(book);
    setImgError(false);
  }, [book]);

  useEffect(() => {
    async function loadCats() {
      const catList = await apiService.getCategories();
      setCategories(catList);
    }
    loadCats();
  }, []);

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

  const progress = currentBook.user_progress;
  const currentPage = progress?.current_page || 1;
  const totalPages = currentBook.pages_count || 1;
  const percentage = Math.min(100, Math.round((currentPage / totalPages) * 100));

  const ratingAvg = currentBook.average_rating || 5.0;
  const reviewsCount = currentBook.total_reviews || 0;

  const handleCoverSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    try {
      const uploadedUrl = await apiService.uploadFileToStorage(file, 'covers');
      setEditCoverUrl(uploadedUrl);
      setImgError(false);
    } catch (err) {
      console.error('Erro ao enviar imagem de capa:', err);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const updated = await apiService.updateBook(currentBook.id, {
        title: editTitle,
        author: editAuthor,
        category: editCategory,
        summary: editSummary,
        description: editSummary,
        cover_url: editCoverUrl,
      });

      setCurrentBook(updated);
      setImgError(false);
      if (onBookUpdated) onBookUpdated(updated);
      setIsEditing(false);
    } catch (err) {
      console.error('Error updating book:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBook = async () => {
    setIsDeletingLoading(true);
    try {
      await apiService.deleteBook(currentBook.id);
      if (onBookDeleted) onBookDeleted(currentBook.id);
      setIsDeleting(false);
    } catch (err) {
      console.error('Error deleting book:', err);
    } finally {
      setIsDeletingLoading(false);
    }
  };

  const handleReviewSubmitted = async () => {
    const freshBook = await apiService.getBookById(currentBook.id);
    if (freshBook) setCurrentBook(freshBook);
  };

  return (
    <>
      <div className="group relative rounded-2xl glass-panel bg-[#131722] border border-white/10 overflow-hidden flex flex-col justify-between glass-panel-hover shadow-xl">
        
        {/* COVER & HEADER */}
        <div className="relative h-56 w-full overflow-hidden bg-gradient-to-t from-[#131722] to-black/60 flex items-center justify-center">
          {!imgError && currentBook.cover_url ? (
            <img
              src={currentBook.cover_url}
              alt={currentBook.title}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100"
            />
          ) : (
            <div className="w-full h-full p-5 bg-gradient-to-br from-amber-950/40 via-[#181d2a] to-[#0c0e14] border-b border-amber-500/20 flex flex-col justify-between items-start text-left relative overflow-hidden group-hover:scale-105 transition-transform duration-500">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent pointer-events-none" />
              
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center justify-center shadow-md">
                <BookOpen className="w-5 h-5" />
              </div>

              <div className="flex flex-col gap-1.5 z-10 my-auto">
                <h4 className="font-serif-title text-base font-bold text-white line-clamp-2 leading-snug tracking-tight group-hover:text-amber-300 transition-colors">
                  {currentBook.title}
                </h4>
                <span className="text-[11px] text-gray-300 font-medium">por {currentBook.author}</span>
              </div>

              <div className="w-full pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-amber-400 font-mono z-10">
                <span className="flex items-center gap-1 font-bold">
                  <BookOpen className="w-3 h-3 text-amber-400" />
                  DiBook PDF
                </span>
                <span>{currentBook.pages_count || 1} pág</span>
              </div>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#131722] via-[#131722]/30 to-transparent pointer-events-none" />

          {/* Category Pill */}
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/70 backdrop-blur-md text-amber-300 border border-amber-500/30 uppercase tracking-wide z-10">
            {currentBook.category}
          </span>

          {/* RATING BUTTON OVERLAY TOP RIGHT */}
          <button
            onClick={() => setShowReviewModal(true)}
            className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/80 backdrop-blur-md text-amber-400 border border-amber-500/40 flex items-center gap-1 hover:scale-105 transition-all z-10 cursor-pointer shadow-lg"
            title="Ver e adicionar avaliações"
          >
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{ratingAvg}</span>
            <span className="text-gray-400 font-light">({reviewsCount})</span>
          </button>

          {/* EDIT & DELETE TOOLBAR BUTTONS */}
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 z-10 opacity-90 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => setIsEditing(true)}
              className="p-2 rounded-xl bg-black/70 hover:bg-amber-500 hover:text-black text-amber-300 backdrop-blur-md border border-white/10 transition-all cursor-pointer shadow-lg"
              title="Editar Título, Autor ou Capa"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsDeleting(true)}
              className="p-2 rounded-xl bg-black/70 hover:bg-red-500 hover:text-white text-gray-300 backdrop-blur-md border border-white/10 transition-all cursor-pointer shadow-lg"
              title="Excluir Livro"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* METADATA CONTENT */}
        <div className="p-5 flex flex-col justify-between flex-1 gap-4 text-left">
          
          <div className="flex flex-col gap-1.5">
            <h3 className="font-serif-title text-base font-bold text-white line-clamp-1 group-hover:text-amber-300 transition-colors">
              {currentBook.title}
            </h3>
            <span className="text-xs text-gray-400 font-light line-clamp-1">
              por <strong className="text-gray-300 font-semibold">{currentBook.author}</strong>
            </span>

            <p className="text-xs text-gray-400 font-serif leading-relaxed line-clamp-2 mt-1">
              {currentBook.summary || currentBook.description || 'Sem resumo cadastrado.'}
            </p>
          </div>

          {/* PROGRESS BAR & STATS */}
          <div className="flex flex-col gap-3 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-[11px] text-gray-400 font-mono">
              <span className="flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                {currentBook.pages_count} Páginas
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-400" />
                ~{currentBook.estimated_read_time_min || 15} Min
              </span>
            </div>

            {/* READING PROGRESS BAR */}
            {progress && (
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-gray-400">Progresso</span>
                  <span className="text-amber-400 font-bold">{percentage}%</span>
                </div>
                <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden border border-white/5">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-300 rounded-full"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            )}

            {/* ACTION BUTTONS */}
            <div className="grid grid-cols-2 gap-2 mt-1">
              <Link
                to={`/read/${currentBook.id}`}
                className="py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-black" />
                <span>{progress ? 'Continuar' : 'Ler Agora'}</span>
              </Link>

              <button
                onClick={() => setShowReviewModal(true)}
                className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-amber-300 border border-white/10 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                <span>Avaliações</span>
              </button>
            </div>

          </div>

        </div>

      </div>

      {/* FULLSCREEN REVIEW MODAL */}
      {showReviewModal && (
        <BookReviewModal
          book={currentBook}
          user={user}
          onClose={() => setShowReviewModal(false)}
          onReviewSubmitted={handleReviewSubmitted}
        />
      )}

      {/* FULLSCREEN EDIT MODAL VIA REACT PORTAL */}
      {isEditing && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-lg glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif-title text-lg font-bold text-white">Editar Informações do Livro</h3>
              </div>
              <button
                onClick={() => setIsEditing(false)}
                className="p-1 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Título *</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Autor *</label>
                <input
                  type="text"
                  required
                  value={editAuthor}
                  onChange={(e) => setEditAuthor(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>

              {/* CATEGORY SELECTOR */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-gray-300">Categoria *</label>
                  <button
                    type="button"
                    onClick={() => setShowAddCategory(!showAddCategory)}
                    className="text-[11px] text-amber-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+ Criar Categoria</span>
                  </button>
                </div>

                {!showAddCategory ? (
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as BookCategory)}
                    className="w-full bg-[#0c0e14] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-amber-300 focus:outline-none focus:border-amber-500/50 cursor-pointer font-medium"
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
                      placeholder="Nova categoria..."
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      className="flex-1 bg-black/60 border border-amber-500/50 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCreateCategory}
                      className="px-3.5 py-2 bg-amber-500 text-black font-bold rounded-xl text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                )}
              </div>

              {/* RESUMO */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Resumo / Descrição</label>
                <textarea
                  rows={4}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white leading-relaxed focus:outline-none focus:border-amber-500/50 font-serif"
                />
              </div>

              {/* CAPA URL E UPLOAD */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-gray-300">Imagem de Capa</label>
                <div className="flex items-center gap-3">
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
                    className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500 hover:text-black text-amber-300 font-semibold text-xs flex items-center gap-1.5 border border-amber-500/30 transition-all disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{isUploadingPhoto ? 'Enviando Capa...' : 'Upload de Foto'}</span>
                  </button>
                  <input
                    type="text"
                    placeholder="ou cole a URL da imagem..."
                    value={editCoverUrl}
                    onChange={(e) => setEditCoverUrl(e.target.value)}
                    className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer mt-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4 text-black" />
                <span>{isSaving ? 'Salvar Alterações...' : 'Salvar Alterações'}</span>
              </button>
            </form>

          </div>
        </div>,
        document.body
      )}

      {/* FULLSCREEN DELETE CONFIRM MODAL VIA REACT PORTAL */}
      {isDeleting && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-sm glass-panel bg-[#131722] border border-red-500/30 rounded-3xl p-6 flex flex-col items-center gap-4 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 border border-red-500/30 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-serif-title text-lg font-bold text-white">Excluir Livro?</h3>
              <p className="text-xs text-gray-400 leading-relaxed font-light">
                Tem certeza que deseja remover <strong className="text-white">"{currentBook.title}"</strong> da biblioteca? Esta ação não pode ser desfeita.
              </p>
            </div>
            <div className="flex items-center gap-3 w-full mt-2">
              <button
                onClick={() => setIsDeleting(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteBook}
                disabled={isDeletingLoading}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeletingLoading ? 'Excluindo...' : 'Sim, Excluir'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
