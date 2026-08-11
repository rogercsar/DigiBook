import React, { useEffect, useState } from 'react';
import { Search, Filter, BookOpen, Plus } from 'lucide-react';
import { BookCard } from '../components/BookCard';
import type { Book, BookCategory, UserProfile } from '../types';
import { apiService } from '../lib/supabase';
import { Link } from 'react-router-dom';

interface BooksProps {
  user: UserProfile | null;
}

export const Books: React.FC<BooksProps> = ({ user }) => {
  const [books, setBooks] = useState<Book[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [loading, setLoading] = useState(true);

  const categories: (string | BookCategory)[] = [
    'Todas',
    'Ficção',
    'Tecnologia',
    'Negócios & Carreira',
    'Filosofia',
    'Ciência',
    'Desenvolvimento Pessoal',
    'História',
    'Outros',
  ];

  const loadBooks = async () => {
    setLoading(true);
    try {
      const bookList = await apiService.getBooks();
      if (user) {
        const booksWithProgress = await Promise.all(
          bookList.map(async (b) => {
            const progress = await apiService.getReadingProgress(b.id, user.id);
            return { ...b, user_progress: progress || undefined };
          })
        );
        setBooks(booksWithProgress);
      } else {
        setBooks(bookList);
      }
    } catch (err) {
      console.error('Error fetching books:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBooks();
  }, [user]);

  const handleBookDeleted = (deletedId: string) => {
    setBooks((prev) => prev.filter((b) => b.id !== deletedId));
  };

  const handleBookUpdated = (updatedBook: Book) => {
    setBooks((prev) => prev.map((b) => (b.id === updatedBook.id ? { ...b, ...updatedBook } : b)));
  };

  // Filter logic
  const filteredBooks = books.filter((book) => {
    const matchesSearch =
      book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.summary?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === 'Todas' || book.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex flex-col gap-8 pb-12">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-title text-3xl font-bold text-white tracking-tight">
            Biblioteca de Livros
          </h1>
          <p className="text-xs text-gray-400 font-light mt-1">
            Explore seu acervo completo em PDF, filtre por sessões ou pesquise por títulos e autores.
          </p>
        </div>

        <Link
          to="/upload"
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center gap-2 transition-all self-start md:self-auto"
        >
          <Plus className="w-4 h-4 text-black" />
          <span>Fazer Upload PDF</span>
        </Link>
      </div>

      {/* SEARCH AND FILTER BAR */}
      <div className="flex flex-col md:flex-row gap-4">
        
        {/* SEARCH INPUT */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-4 top-3.5" />
          <input
            type="text"
            placeholder="Pesquisar por título, autor ou palavras-chave..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#131722] border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50 transition-colors shadow-inner"
          />
        </div>

        {/* CATEGORY FILTER DROPDOWN */}
        <div className="flex items-center gap-2 bg-[#131722] border border-white/10 rounded-2xl px-4 py-2 shrink-0">
          <Filter className="w-4 h-4 text-amber-400" />
          <span className="text-xs text-gray-400 font-medium hidden sm:inline">Sessão:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-transparent text-xs text-white font-semibold focus:outline-none cursor-pointer"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat} className="bg-[#131722] text-white">
                {cat}
              </option>
            ))}
          </select>
        </div>

      </div>

      {/* CATEGORIES PILLS SCROLLABLE */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* BOOKS GRID */}
      {loading ? (
        <div className="py-24 text-center text-gray-400 flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs">Carregando livros da biblioteca...</span>
        </div>
      ) : filteredBooks.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onBookDeleted={handleBookDeleted}
              onBookUpdated={handleBookUpdated}
            />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center flex flex-col items-center gap-3 glass-panel rounded-3xl p-8 bg-[#131722]/50 border border-white/10">
          <BookOpen className="w-12 h-12 text-gray-600 mb-2" />
          <h3 className="font-serif-title text-xl font-bold text-white">Nenhum livro encontrado</h3>
          <p className="text-xs text-gray-400 max-w-md">
            {searchQuery || selectedCategory !== 'Todas'
              ? 'Tente alterar os termos da busca ou selecionar outra categoria.'
              : 'Sua biblioteca ainda não tem livros cadastrados. Faça o upload do seu primeiro PDF!'}
          </p>
          <Link
            to="/upload"
            className="mt-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs"
          >
            Fazer Upload de Livro PDF
          </Link>
        </div>
      )}

    </div>
  );
};
