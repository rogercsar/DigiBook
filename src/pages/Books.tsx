import React, { useEffect, useState } from 'react';
import { Search, Filter, BookOpen, Plus, Globe, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { BookCard } from '../components/BookCard';
import type { Book, UserProfile } from '../types';
import { apiService } from '../lib/supabase';
import { Link } from 'react-router-dom';

interface BooksProps {
  user: UserProfile | null;
}

/**
 * Generates smart pagination array with ellipsis for large page counts
 */
function getPageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | '...')[] = [1];

  if (current > 3) {
    pages.push('...');
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) {
    pages.push('...');
  }

  pages.push(total);

  return pages;
}

export const Books: React.FC<BooksProps> = ({ user }) => {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<string[]>(['Todas']);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [loading, setLoading] = useState(true);

  // Pagination State (20 books per page)
  const ITEMS_PER_PAGE = 20;
  const [currentPage, setCurrentPage] = useState(1);

  const loadData = async (forceRefresh = false) => {
    if (books.length === 0) {
      setLoading(true);
    }
    try {
      const [bookList, catList, progressMap] = await Promise.all([
        apiService.getBooks(undefined, forceRefresh),
        apiService.getCategories(forceRefresh),
        user ? apiService.getAllUserReadingProgress(user.id, forceRefresh) : Promise.resolve(new Map()),
      ]);

      setCategories(['Todas', ...catList]);

      const booksWithProgress = bookList.map((b) => ({
        ...b,
        user_progress: progressMap.get(b.id),
      }));

      setBooks(booksWithProgress);
    } catch (err) {
      console.error('Error fetching books and categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory]);

  const handleBookDeleted = (deletedId: string) => {
    setBooks((prev) => prev.filter((b) => b.id !== deletedId));
  };

  const handleBookUpdated = (updatedBook: Book) => {
    setBooks((prev) => prev.map((b) => (b.id === updatedBook.id ? { ...b, ...updatedBook } : b)));
    apiService.getCategories().then((cats) => setCategories(['Todas', ...cats]));
  };

  // Filter logic
  const filteredBooks = books.filter((book) => {
    const matchesSearch =
      book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.summary?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === 'Todas' ||
      (book.category && book.category.trim().toLowerCase() === selectedCategory.trim().toLowerCase());

    return matchesSearch && matchesCategory;
  });

  // Pagination Calculations
  const totalPages = Math.ceil(filteredBooks.length / ITEMS_PER_PAGE) || 1;
  const paginatedBooks = filteredBooks.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="flex flex-col gap-8 pb-12">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs uppercase tracking-wider mb-1">
            <Globe className="w-4 h-4" />
            <span>Acervo Público & Compartilhado</span>
          </div>
          <h1 className="font-serif-title text-3xl font-bold text-white tracking-tight">
            Biblioteca de Livros
          </h1>
          <p className="text-xs text-gray-400 font-light mt-1">
            Explore o acervo completo em PDF e EPUB. Todos os livros cadastrados na comunidade ficam disponíveis para todos os leitores.
          </p>
        </div>

        <Link
          to="/upload"
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center gap-2 transition-all self-start md:self-auto"
        >
          <Plus className="w-4 h-4 text-black" />
          <span>Fazer Upload de Livro</span>
        </Link>
      </div>

      {/* SEARCH AND FILTER BAR */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Search Input */}
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-gray-500 absolute left-4 top-3.5" />
          <input
            type="text"
            placeholder="Pesquisar por título, autor ou trecho do resumo..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#131722] border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50 shadow-md transition-all"
          />
        </div>

        {/* Category Filter Dropdown */}
        <div className="relative">
          <Filter className="w-4 h-4 text-amber-400 absolute left-4 top-3.5 pointer-events-none" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full bg-[#131722] border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-xs text-amber-300 font-semibold focus:outline-none focus:border-amber-500/50 shadow-md transition-all cursor-pointer appearance-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat} className="bg-[#131722] text-white">
                Sessão: {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* CATEGORY QUICK FILTER PILLS FOR DESKTOP */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === cat
                ? 'bg-amber-500 text-black font-bold shadow-md shadow-amber-500/20'
                : 'bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* BOOKS GRID */}
      {loading ? (
        <div className="py-20 text-center text-gray-400 flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs">Carregando acervo público da comunidade...</span>
        </div>
      ) : filteredBooks.length > 0 ? (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {paginatedBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onBookDeleted={handleBookDeleted}
                onBookUpdated={handleBookUpdated}
              />
            ))}
          </div>

          {/* PAGINATION CONTROLS */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-4 border-t border-white/10 glass-panel p-4 rounded-2xl bg-[#131722] shadow-xl">
            
            {/* Info & Items per page indicator */}
            <div className="flex items-center gap-3">
              <div className="text-xs text-gray-400 font-mono">
                Exibindo <span className="text-amber-400 font-bold">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span>–
                <span className="text-amber-400 font-bold">{Math.min(currentPage * ITEMS_PER_PAGE, filteredBooks.length)}</span> de{' '}
                <span className="text-white font-bold">{filteredBooks.length}</span> livros
              </div>
            </div>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                
                {/* First Page */}
                <button
                  type="button"
                  onClick={() => handlePageChange(1)}
                  disabled={currentPage <= 1}
                  className="p-2 rounded-xl bg-black/40 text-gray-400 hover:text-amber-400 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-black/40 disabled:hover:text-gray-400 transition-colors border border-white/10 cursor-pointer"
                  title="Primeira Página"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </button>

                {/* Prev Page */}
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="p-2 rounded-xl bg-black/40 text-gray-400 hover:text-amber-400 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-black/40 disabled:hover:text-gray-400 transition-colors border border-white/10 cursor-pointer"
                  title="Página Anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Page Buttons with Smart Ellipsis */}
                <div className="flex items-center gap-1">
                  {getPageNumbers(currentPage, totalPages).map((p, i) =>
                    p === '...' ? (
                      <span key={`dots-${i}`} className="w-7 text-center font-mono text-xs text-gray-500 font-bold select-none">
                        ...
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handlePageChange(p as number)}
                        className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer ${
                          currentPage === p
                            ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20 scale-105 font-extrabold'
                            : 'bg-black/40 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>

                {/* Next Page */}
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="p-2 rounded-xl bg-black/40 text-gray-400 hover:text-amber-400 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-black/40 disabled:hover:text-gray-400 transition-colors border border-white/10 cursor-pointer"
                  title="Próxima Página"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* Last Page */}
                <button
                  type="button"
                  onClick={() => handlePageChange(totalPages)}
                  disabled={currentPage >= totalPages}
                  className="p-2 rounded-xl bg-black/40 text-gray-400 hover:text-amber-400 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-black/40 disabled:hover:text-gray-400 transition-colors border border-white/10 cursor-pointer"
                  title="Última Página"
                >
                  <ChevronsRight className="w-4 h-4" />
                </button>

                {/* Direct Jump Selector */}
                {totalPages > 5 && (
                  <div className="flex items-center gap-1.5 ml-2 border-l border-white/10 pl-3">
                    <span className="text-xs text-gray-400 font-mono hidden sm:inline">Página:</span>
                    <select
                      value={currentPage}
                      onChange={(e) => handlePageChange(Number(e.target.value))}
                      className="bg-black/60 border border-white/10 rounded-xl px-2 py-1 text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-500/50 cursor-pointer"
                    >
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                        <option key={num} value={num} className="bg-[#131722] text-white">
                          {num} / {totalPages}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="py-16 px-6 rounded-3xl glass-panel text-center flex flex-col items-center gap-3">
          <BookOpen className="w-12 h-12 text-gray-600 mb-1" />
          <h3 className="font-serif-title text-xl font-bold text-white">Nenhum livro encontrado</h3>
          <p className="text-xs text-gray-400 max-w-md">
            Não encontramos resultados para a busca com a categoria "{selectedCategory}". Tente pesquisar outro termo ou adicionar um novo livro.
          </p>
          <Link
            to="/upload"
            className="mt-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shadow-md shadow-amber-500/20"
          >
            Fazer Upload de Livro
          </Link>
        </div>
      )}

    </div>
  );
};
