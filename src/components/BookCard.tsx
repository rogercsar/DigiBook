import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, FileText, Bot, ArrowRight, CheckCircle, Edit3, Trash2, X, Save, Upload, Image as ImageIcon, Plus, Check, AlertTriangle } from 'lucide-react';
import type { Book, BookCategory } from '../types';
import { apiService } from '../lib/supabase';

interface BookCardProps {
  book: Book;
  onBookDeleted?: (bookId: string) => void;
  onBookUpdated?: (updatedBook: Book) => void;
}

export const BookCard: React.FC<BookCardProps> = ({ book, onBookDeleted, onBookUpdated }) => {
  const [imgError, setImgError] = useState(false);
  const [currentBook, setCurrentBook] = useState<Book>(book);
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);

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

  const handleCoverSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    try {
      const uploadedUrl = await apiService.uploadFileToStorage(file, 'covers');
      setEditCoverUrl(uploadedUrl);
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

  return (
    <>
      <div className="group relative rounded-2xl glass-panel bg-[#131722] border border-white/10 overflow-hidden flex flex-col justify-between glass-panel-hover">
        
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
            <div className="w-full h-full p-6 bg-gradient-to-br from-[#1e2330] via-[#151924] to-[#0c0e14] border-b border-white/10 flex flex-col justify-between items-start text-left relative">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mb-2">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="flex flex-col gap-1">
                <h4 className="font-serif-title text-base font-bold text-white line-clamp-2 leading-tight">
                  {currentBook.title}
                </h4>
                <span className="text-[11px] text-gray-400 font-light">{currentBook.author}</span>
              </div>
              <div className="w-full pt-2 border-t border-white/10 flex justify-between text-[10px] text-amber-400/80 font-mono">
                <span>DiBook PDF</span>
                <span>{currentBook.pages_count} pág</span>
              </div>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#131722] via-[#131722]/30 to-transparent pointer-events-none" />

          {/* Category Pill */}
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/70 backdrop-blur-md text-amber-300 border border-amber-500/30 uppercase tracking-wide z-10">
            {currentBook.category}
          </span>

          {/* Completion Status / Quick Actions */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
            {progress?.is_completed && (
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 backdrop-blur-md text-emerald-300 border border-emerald-500/40">
                <CheckCircle className="w-3 h-3 text-emerald-400" />
                Lido
              </span>
            )}

            <button
              onClick={() => setIsEditing(true)}
              className="p-1.5 rounded-lg bg-black/60 hover:bg-amber-500 hover:text-black text-gray-300 backdrop-blur-md border border-white/20 transition-all cursor-pointer"
              title="Editar informações do livro"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setIsDeleting(true)}
              className="p-1.5 rounded-lg bg-black/60 hover:bg-red-500 hover:text-white text-gray-300 backdrop-blur-md border border-white/20 transition-all cursor-pointer"
              title="Excluir livro"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* DETAILS BODY */}
        <div className="p-5 flex flex-col gap-3 flex-1">
          <div>
            <Link to={`/books/${currentBook.id}`} className="hover:text-amber-400 transition-colors">
              <h3 className="font-serif-title text-lg font-bold text-white line-clamp-1 leading-snug">
                {currentBook.title}
              </h3>
            </Link>
            <p className="text-xs text-gray-400 font-light mt-0.5">{currentBook.author}</p>
          </div>

          <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed font-light">
            {currentBook.summary || currentBook.description}
          </p>

          {/* METRICS ROW */}
          <div className="flex items-center justify-between text-[11px] text-gray-400 py-2 border-y border-white/5">
            <div className="flex items-center gap-1.5" title="Número de páginas">
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>{currentBook.pages_count} págs</span>
            </div>

            <div className="flex items-center gap-1.5" title="Tempo estimado de leitura">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span>~{currentBook.estimated_read_time_min} min</span>
            </div>
          </div>

          {/* READING PROGRESS BAR */}
          {progress && (
            <div className="flex flex-col gap-1 mt-1">
              <div className="flex justify-between items-center text-[10px] text-gray-400 font-medium">
                <span>Progresso (pág {currentPage}/{totalPages})</span>
                <span className="text-amber-400 font-bold">{percentage}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-300"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* FOOTER ACTIONS */}
        <div className="p-4 bg-black/20 border-t border-white/5 flex items-center justify-between gap-2">
          <Link
            to={`/chat?bookId=${currentBook.id}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-indigo-300 hover:text-indigo-200 hover:bg-indigo-500/10 transition-colors border border-indigo-500/20"
            title="Fazer perguntas ao Chat IA sobre este livro"
          >
            <Bot className="w-3.5 h-3.5 text-indigo-400" />
            <span>Chat IA</span>
          </Link>

          <Link
            to={`/read/${currentBook.id}`}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30 transition-all"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>{progress ? 'Continuar' : 'Ler Livro'}</span>
            <ArrowRight className="w-3 h-3 text-amber-400" />
          </Link>
        </div>
      </div>

      {/* FULL-SCREEN VIEWPORT EDIT MODAL VIA REACT PORTAL */}
      {isEditing && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="glass-panel p-6 sm:p-8 rounded-3xl bg-[#131722] border border-white/15 w-full max-w-3xl flex flex-col gap-6 shadow-2xl relative text-left my-auto animate-fadeIn">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-serif-title text-xl font-bold text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                Editar Livro — {currentBook.title}
              </h3>
              <button
                onClick={() => setIsEditing(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-5">
              
              {/* COVER UPLOAD FIELD */}
              <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-black/30 border border-white/5">
                <div className="w-24 h-32 rounded-xl bg-black/50 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center shadow-lg">
                  {editCoverUrl ? (
                    <img src={editCoverUrl} alt="Capa" className="w-full h-full object-cover" />
                  ) : (
                    <BookOpen className="w-8 h-8 text-amber-400" />
                  )}
                </div>

                <div className="flex flex-col gap-2 flex-1 text-center sm:text-left">
                  <span className="text-xs font-semibold text-gray-300 flex items-center justify-center sm:justify-start gap-1.5">
                    <ImageIcon className="w-4 h-4 text-amber-400" />
                    <span>Imagem da Capa do Livro</span>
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
                    className="px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500 hover:text-black text-amber-300 font-bold text-xs flex items-center gap-2 border border-amber-500/30 transition-all self-center sm:self-start disabled:opacity-50 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{isUploadingPhoto ? 'Enviando Capa...' : 'Alterar Imagem da Capa'}</span>
                  </button>

                  <span className="text-[11px] text-gray-400 font-light">
                    Selecione uma imagem do seu computador para atualizar a capa.
                  </span>
                </div>
              </div>

              {/* TITLE & AUTHOR GRID */}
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

              {/* CATEGORY SELECT DROPDOWN */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-gray-300">Sessão / Categoria *</label>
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
                    onChange={(e) => setEditCategory(e.target.value)}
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
                      placeholder="Nome da nova categoria..."
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      className="flex-1 bg-black/60 border border-amber-500/50 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCreateCategory}
                      className="px-3 py-2 bg-amber-500 text-black font-bold rounded-xl text-xs flex items-center gap-1 shrink-0 cursor-pointer"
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
                  rows={4}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  placeholder="Resumo ou síntese do livro..."
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-xs text-white leading-relaxed focus:outline-none focus:border-amber-500/50"
                />
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex items-center gap-3 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-300 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-4 h-4 text-black" />
                  <span>{isSaving ? 'Salvar Alterações...' : 'Salvar Alterações'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* DELETE MODAL VIA PORTAL */}
      {isDeleting && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel p-6 rounded-3xl bg-[#131722] border border-red-500/30 w-full max-w-sm flex flex-col gap-4 text-center shadow-2xl">
            <div className="w-10 h-10 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5" />
            </div>
            
            <h3 className="font-serif-title text-lg font-bold text-white">Excluir Livro?</h3>
            <p className="text-xs text-gray-400">
              Tem certeza que deseja excluir <strong>"{currentBook.title}"</strong> da sua biblioteca?
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsDeleting(false)}
                className="flex-1 py-2 rounded-xl bg-white/5 text-xs text-gray-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeletingLoading}
                onClick={handleDeleteBook}
                className="flex-1 py-2 rounded-xl bg-red-500 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingLoading ? 'Excluindo...' : 'Sim, Excluir'}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
