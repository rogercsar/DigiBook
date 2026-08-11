import { createClient } from '@supabase/supabase-js';
import type { Book, DashboardStats, ReadingLog, ReadingProgress, UserProfile, BookChunk, ReadingGoal } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

function getLocalStore<T>(key: string, initial: T): T {
  try {
    const item = localStorage.getItem(`dibook_${key}`) || localStorage.getItem(`digibook_${key}`);
    if (item) {
      return JSON.parse(item);
    }
    return initial;
  } catch {
    return initial;
  }
}

function setLocalStore<T>(key: string, value: T) {
  try {
    let cleanValue = value;
    if (key === 'books' && Array.isArray(value)) {
      cleanValue = value.map((b: any) => {
        // Strip huge base64 data URIs from localStorage to prevent QuotaExceededError
        if (b.cover_url && b.cover_url.startsWith('data:image') && b.cover_url.length > 30000) {
          return {
            ...b,
            cover_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
          };
        }
        return b;
      }) as any;
    }
    localStorage.setItem(`dibook_${key}`, JSON.stringify(cleanValue));
  } catch (err) {
    console.warn('Local storage quota warning:', err);
  }
}

// Maps JS Book object to clean PostgreSQL columns (filtering out non-column keys like is_public or user_progress)
function toDbBook(book: Partial<Book>) {
  const dbObj: Record<string, any> = {};
  if (book.id !== undefined) dbObj.id = book.id;
  if (book.user_id !== undefined) dbObj.user_id = book.user_id;
  if (book.title !== undefined) dbObj.title = book.title;
  if (book.author !== undefined) dbObj.author = book.author;
  if (book.category !== undefined) dbObj.category = book.category;
  if (book.description !== undefined) dbObj.description = book.description;
  if (book.summary !== undefined) dbObj.summary = book.summary;
  if (book.cover_url !== undefined) dbObj.cover_url = book.cover_url;
  if (book.file_url !== undefined) dbObj.file_url = book.file_url;
  if (book.pages_count !== undefined) dbObj.pages_count = book.pages_count;
  if (book.estimated_read_time_min !== undefined) dbObj.estimated_read_time_min = book.estimated_read_time_min;
  if (book.created_at !== undefined) dbObj.created_at = book.created_at;
  return dbObj;
}

// Default initial category list
const DEFAULT_CATEGORIES = [
  'Ficção',
  'Tecnologia',
  'Negócios & Carreira',
  'Filosofia',
  'Ciência',
  'Desenvolvimento Pessoal',
  'História',
  'Outros',
];

// Initial default real books if database and local storage are empty
const INITIAL_REAL_BOOKS: Book[] = [
  {
    id: 'bk_codigos_milhao',
    title: 'Códigos do Milhão',
    author: 'Pablo Marçal',
    category: 'Desenvolvimento Pessoal',
    description: 'Um guia prático sobre mentalidade de prosperidade, inteligência emocional e chaves para desbloqueio financeiro.',
    summary: 'Um guia prático sobre mentalidade de prosperidade, inteligência emocional e chaves para desbloqueio financeiro.',
    cover_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
    file_url: 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf',
    pages_count: 162,
    estimated_read_time_min: 45,
    is_public: true,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'bk_poder_habito',
    title: 'O Poder do Hábito',
    author: 'Charles Duhigg',
    category: 'Desenvolvimento Pessoal',
    description: 'Por que fazemos o que fazemos na vida e nos negócios. Uma investigação profunda sobre o loop do hábito: deixa, rotina e recompensa.',
    summary: 'Por que fazemos o que fazemos na vida e nos negócios. Uma investigação profunda sobre o loop do hábito: deixa, rotina e recompensa.',
    cover_url: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=600&q=80',
    file_url: 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf',
    pages_count: 408,
    estimated_read_time_min: 120,
    is_public: true,
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
];

// Clean initial storage from old sample mock books or auto-generated raw timestamp items if present
const existingLocal = getLocalStore<Book[]>('books', []);
const cleanedLocal = existingLocal.filter(
  (b) =>
    !['bk_1', 'bk_2', 'bk_3', 'bk_4'].includes(b.id) &&
    !b.id.startsWith('bk_stg_') &&
    !/^\d{10,}_/.test(b.title)
);

if (existingLocal.length !== cleanedLocal.length) {
  setLocalStore('books', cleanedLocal);
}

export const apiService = {
  // CATEGORIES MANAGEMENT
  async getCategories(): Promise<string[]> {
    const customCats = getLocalStore<string[]>('custom_categories', []);
    const localBooks = getLocalStore<Book[]>('books', []);
    const bookCats = localBooks.map((b) => b.category).filter(Boolean);

    const merged = Array.from(new Set([...DEFAULT_CATEGORIES, ...customCats, ...bookCats]));
    return merged;
  },

  async addCategory(newCat: string): Promise<string[]> {
    const cleanName = newCat.trim();
    if (!cleanName) return this.getCategories();

    const customCats = getLocalStore<string[]>('custom_categories', []);
    if (!customCats.includes(cleanName) && !DEFAULT_CATEGORIES.includes(cleanName)) {
      customCats.push(cleanName);
      setLocalStore('custom_categories', customCats);
    }
    return this.getCategories();
  },

  // USER / AUTHENTICATION (SUPABASE AUTH)
  async getCurrentUser(): Promise<UserProfile | null> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (!authError && user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (profile) return profile;

        const newProfile: UserProfile = {
          id: user.id,
          email: user.email || '',
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Leitor DiBook',
          avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.email || 'User')}`,
          created_at: user.created_at || new Date().toISOString(),
        };

        await supabase.from('profiles').upsert([newProfile], { onConflict: 'id' });
        setLocalStore('current_user', newProfile);
        return newProfile;
      }
    } catch {}

    return getLocalStore<UserProfile | null>('current_user', null);
  },

  async login(email: string, password: string): Promise<UserProfile> {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw new Error(error.message || 'Falha ao realizar login. Verifique seu e-mail e senha.');
    }

    const userProfile = await this.getCurrentUser();
    if (!userProfile) {
      throw new Error('Não foi possível carregar o perfil do usuário.');
    }
    return userProfile;
  },

  async register(email: string, fullName: string, password: string): Promise<UserProfile> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      throw new Error(error.message || 'Falha ao criar conta. Tente utilizar outra senha ou e-mail.');
    }

    const user = data.user;
    const newProfile: UserProfile = {
      id: user?.id || 'usr_' + Date.now(),
      email: user?.email || email,
      full_name: fullName || email.split('@')[0],
      avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName)}`,
      created_at: new Date().toISOString(),
    };

    try {
      await supabase.from('profiles').upsert([newProfile], { onConflict: 'id' });
    } catch {}

    setLocalStore('current_user', newProfile);
    return newProfile;
  },

  async updateProfile(userProfile: UserProfile): Promise<UserProfile> {
    setLocalStore('current_user', userProfile);

    try {
      const { data } = await supabase
        .from('profiles')
        .upsert(
          [
            {
              id: userProfile.id,
              email: userProfile.email,
              full_name: userProfile.full_name,
              avatar_url: userProfile.avatar_url,
              created_at: userProfile.created_at || new Date().toISOString(),
            },
          ],
          { onConflict: 'id' }
        )
        .select();

      if (data && data.length > 0) {
        return data[0];
      }
    } catch (err) {
      console.warn('Erro ao atualizar perfil no Supabase DB:', err);
    }

    return userProfile;
  },

  async logout(): Promise<void> {
    try {
      await supabase.auth.signOut();
    } catch {}
    localStorage.removeItem('dibook_current_user');
    localStorage.removeItem('digibook_current_user');
  },

  // UPLOAD FILE (PDF OR AVATAR) TO SUPABASE BUCKET
  async uploadFileToStorage(file: File, folder = 'pdfs'): Promise<string> {
    try {
      const fileExt = file.name.split('.').pop() || 'png';
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
      const filePath = `${folder}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('books-pdf')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
        });

      if (!uploadError) {
        const { data } = supabase.storage.from('books-pdf').getPublicUrl(filePath);
        if (data?.publicUrl) {
          return data.publicUrl;
        }
      }
    } catch {}

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  },

  async uploadPDFToStorage(file: File): Promise<string> {
    return this.uploadFileToStorage(file, 'pdfs');
  },

  // BOOKS
  async getBooks(): Promise<Book[]> {
    let supabaseBooks: Book[] = [];
    try {
      const { data, error } = await supabase
        .from('books')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        supabaseBooks = data.filter(
          (b) => !b.id.startsWith('bk_stg_') && !/^\d{10,}_/.test(b.title)
        );
      }
    } catch {}

    let localBooks = getLocalStore<Book[]>('books', []).filter(
      (b) =>
        !['bk_1', 'bk_2', 'bk_3', 'bk_4'].includes(b.id) &&
        !b.id.startsWith('bk_stg_') &&
        !/^\d{10,}_/.test(b.title)
    );

    // Deduplicate by ID and by file_url to prevent duplicate cards
    const bookMap = new Map<string, Book>();
    const seenUrls = new Set<string>();

    // 1. Add Supabase DB books first (authoritative)
    for (const b of supabaseBooks) {
      if (!bookMap.has(b.id) && (!b.file_url || !seenUrls.has(b.file_url))) {
        bookMap.set(b.id, b);
        if (b.file_url) seenUrls.add(b.file_url);
      }
    }

    // 2. Add local books if not already in Supabase
    for (const b of localBooks) {
      if (!bookMap.has(b.id) && (!b.file_url || !seenUrls.has(b.file_url))) {
        bookMap.set(b.id, b);
        if (b.file_url) seenUrls.add(b.file_url);
      }
    }

    // 3. Fallback to default real books if no books at all
    if (bookMap.size === 0) {
      for (const b of INITIAL_REAL_BOOKS) {
        bookMap.set(b.id, b);
      }
      setLocalStore('books', INITIAL_REAL_BOOKS);
    }

    const resultBooks = Array.from(bookMap.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    setLocalStore('books', resultBooks);
    return resultBooks;
  },

  async getBookById(id: string): Promise<Book | null> {
    const books = await this.getBooks();
    return books.find((b) => b.id === id) || null;
  },

  async addBook(bookData: Omit<Book, 'id' | 'created_at'>): Promise<Book> {
    const newBook: Book = {
      id: 'bk_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
      ...bookData,
      is_public: true,
      created_at: new Date().toISOString(),
    };

    const localBooks = getLocalStore<Book[]>('books', []).filter(
      (b) => !['bk_1', 'bk_2', 'bk_3', 'bk_4'].includes(b.id)
    );
    setLocalStore('books', [newBook, ...localBooks]);

    // Register category
    if (bookData.category) {
      await this.addCategory(bookData.category);
    }

    try {
      const dbPayload = toDbBook(newBook);
      const { data, error } = await supabase
        .from('books')
        .insert([dbPayload])
        .select();

      if (!error && data && data.length > 0) {
        return data[0];
      }
    } catch {}

    return newBook;
  },

  async updateBook(id: string, updates: Partial<Book>): Promise<Book> {
    const localBooks = getLocalStore<Book[]>('books', []);
    const idx = localBooks.findIndex((b) => b.id === id);
    let updatedBook: Book;

    if (idx >= 0) {
      updatedBook = { ...localBooks[idx], ...updates };
      localBooks[idx] = updatedBook;
      setLocalStore('books', localBooks);
    } else {
      const existing = await this.getBookById(id);
      updatedBook = { ...existing!, ...updates };
      setLocalStore('books', [updatedBook, ...localBooks]);
    }

    if (updates.category) {
      await this.addCategory(updates.category);
    }

    try {
      const dbPayload = toDbBook(updates);
      const { data } = await supabase
        .from('books')
        .update(dbPayload)
        .eq('id', id)
        .select();

      if (data && data.length > 0) {
        return data[0];
      }
    } catch {}

    return updatedBook;
  },

  async deleteBook(id: string): Promise<void> {
    const localBooks = getLocalStore<Book[]>('books', []);
    setLocalStore('books', localBooks.filter((b) => b.id !== id));

    const localProgresses = getLocalStore<ReadingProgress[]>('progress', []);
    setLocalStore('progress', localProgresses.filter((p) => p.book_id !== id));

    const localChunks = getLocalStore<BookChunk[]>('chunks', []);
    setLocalStore('chunks', localChunks.filter((c) => c.book_id !== id));

    try {
      await supabase.from('book_chunks').delete().eq('book_id', id);
      await supabase.from('reading_progress').delete().eq('book_id', id);
      await supabase.from('reading_logs').delete().eq('book_id', id);
      await supabase.from('books').delete().eq('id', id);
    } catch (err) {
      console.warn('Erro ao deletar livro do Supabase:', err);
    }
  },

  // READING PROGRESS & LOGS
  async getReadingProgress(bookId: string, userId: string): Promise<ReadingProgress | null> {
    try {
      const { data } = await supabase
        .from('reading_progress')
        .select('*')
        .eq('book_id', bookId)
        .eq('user_id', userId)
        .maybeSingle();
      if (data) return data;
    } catch {}

    const progresses = getLocalStore<ReadingProgress[]>('progress', []);
    return progresses.find((p) => p.book_id === bookId && p.user_id === userId) || null;
  },

  async saveReadingProgress(
    userId: string,
    bookId: string,
    currentPage: number,
    additionalSeconds: number,
    totalPages: number
  ): Promise<ReadingProgress> {
    const isCompleted = currentPage >= totalPages;
    const existing = await this.getReadingProgress(bookId, userId);
    const totalTime = (existing?.total_time_seconds || 0) + additionalSeconds;

    const updatedProgress: ReadingProgress = {
      id: existing?.id || 'prg_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
      user_id: userId,
      book_id: bookId,
      current_page: currentPage,
      is_completed: isCompleted,
      total_time_seconds: totalTime,
      last_read_at: new Date().toISOString(),
    };

    const localProgresses = getLocalStore<ReadingProgress[]>('progress', []);
    const idx = localProgresses.findIndex((p) => p.book_id === bookId && p.user_id === userId);
    if (idx >= 0) localProgresses[idx] = updatedProgress;
    else localProgresses.push(updatedProgress);
    setLocalStore('progress', localProgresses);

    try {
      await supabase.from('reading_progress').upsert([updatedProgress], {
        onConflict: 'user_id,book_id',
      });
    } catch {}

    await this.recordReadingLog(userId, bookId, additionalSeconds, 1);
    return updatedProgress;
  },

  async recordReadingLog(userId: string, bookId: string, seconds: number, pages: number) {
    if (seconds <= 0) return;
    const today = new Date().toISOString().split('T')[0];
    const log: ReadingLog = {
      id: 'log_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
      user_id: userId,
      book_id: bookId,
      read_date: today,
      duration_seconds: seconds,
      pages_read: pages,
      created_at: new Date().toISOString(),
    };

    const localLogs = getLocalStore<ReadingLog[]>('logs', []);
    setLocalStore('logs', [log, ...localLogs]);

    try {
      await supabase.from('reading_logs').insert([log]);
    } catch {}
  },

  // READING GOALS (METAS DE LEITURA)
  async getReadingGoals(userId: string): Promise<ReadingGoal[]> {
    let dbGoals: ReadingGoal[] = [];
    try {
      const { data, error } = await supabase
        .from('reading_goals')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (!error && data) dbGoals = data;
    } catch {}

    const localGoals = getLocalStore<ReadingGoal[]>('goals', []).filter((g) => g.user_id === userId);

    const goalMap = new Map<string, ReadingGoal>();
    for (const g of localGoals) goalMap.set(g.id, g);
    for (const g of dbGoals) goalMap.set(g.id, g);

    return Array.from(goalMap.values());
  },

  async createReadingGoal(goalData: Omit<ReadingGoal, 'id' | 'created_at'>): Promise<ReadingGoal> {
    const newGoal: ReadingGoal = {
      id: 'gol_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
      ...goalData,
      is_completed: false,
      created_at: new Date().toISOString(),
    };

    const localGoals = getLocalStore<ReadingGoal[]>('goals', []);
    setLocalStore('goals', [newGoal, ...localGoals]);

    try {
      await supabase.from('reading_goals').insert([newGoal]);
    } catch {}

    return newGoal;
  },

  async updateReadingGoal(id: string, updates: Partial<ReadingGoal>): Promise<ReadingGoal> {
    const localGoals = getLocalStore<ReadingGoal[]>('goals', []);
    const idx = localGoals.findIndex((g) => g.id === id);
    let updated: ReadingGoal;

    if (idx >= 0) {
      updated = { ...localGoals[idx], ...updates };
      localGoals[idx] = updated;
      setLocalStore('goals', localGoals);
    } else {
      updated = { id, ...updates } as ReadingGoal;
    }

    try {
      await supabase.from('reading_goals').update(updates).eq('id', id);
    } catch {}

    return updated;
  },

  async deleteReadingGoal(id: string): Promise<void> {
    const localGoals = getLocalStore<ReadingGoal[]>('goals', []);
    setLocalStore('goals', localGoals.filter((g) => g.id !== id));

    try {
      await supabase.from('reading_goals').delete().eq('id', id);
    } catch {}
  },

  // Calculate live progress for a given goal
  async calculateGoalProgress(goal: ReadingGoal, userId: string): Promise<{ current: number; percentage: number; isCompleted: boolean }> {
    const books = await this.getBooks();
    const localLogs = getLocalStore<ReadingLog[]>('logs', []).filter((l) => l.user_id === userId);
    const localProgresses = getLocalStore<ReadingProgress[]>('progress', []).filter((p) => p.user_id === userId);

    // 1. Filter books based on category and book_ids
    let matchingBooks = books;
    if (goal.category && goal.category !== 'Todas') {
      matchingBooks = matchingBooks.filter((b) => b.category === goal.category);
    }
    if (goal.book_ids && goal.book_ids.length > 0) {
      matchingBooks = matchingBooks.filter((b) => goal.book_ids?.includes(b.id));
    }
    const matchingBookIds = new Set(matchingBooks.map((b) => b.id));

    // 2. Compute date threshold for timeframe
    const now = new Date();
    let startDate = new Date();

    if (goal.timeframe === 'daily') {
      startDate.setHours(0, 0, 0, 0);
    } else if (goal.timeframe === 'weekly') {
      startDate.setDate(now.getDate() - 7);
    } else if (goal.timeframe === 'monthly') {
      startDate.setDate(now.getDate() - 30);
    } else if (goal.timeframe === 'annual') {
      startDate.setDate(now.getDate() - 365);
    }

    const startDateStr = startDate.toISOString().split('T')[0];

    // 3. Compute metric value
    let currentVal = 0;

    if (goal.target_type === 'time') {
      // Sum duration in minutes from logs within timeframe
      const relevantLogs = localLogs.filter(
        (l) => matchingBookIds.has(l.book_id) && l.read_date >= startDateStr
      );
      const totalSeconds = relevantLogs.reduce((acc, log) => acc + (log.duration_seconds || 0), 0);
      currentVal = Math.round(totalSeconds / 60);

      // Fallback: If no logs recorded yet, check overall reading progress
      if (currentVal === 0) {
        const relevantProgresses = localProgresses.filter((p) => matchingBookIds.has(p.book_id));
        const progSeconds = relevantProgresses.reduce((acc, p) => acc + (p.total_time_seconds || 0), 0);
        currentVal = Math.round(progSeconds / 60);
      }
    } else if (goal.target_type === 'pages') {
      // Sum pages read from logs within timeframe
      const relevantLogs = localLogs.filter(
        (l) => matchingBookIds.has(l.book_id) && l.read_date >= startDateStr
      );
      currentVal = relevantLogs.reduce((acc, log) => acc + (log.pages_read || 0), 0);

      // Fallback: sum current pages from reading progress
      if (currentVal === 0) {
        const relevantProgresses = localProgresses.filter((p) => matchingBookIds.has(p.book_id));
        currentVal = relevantProgresses.reduce((acc, p) => acc + (p.current_page || 1), 0);
      }
    } else if (goal.target_type === 'books') {
      // Count completed books within timeframe
      const relevantProgresses = localProgresses.filter(
        (p) => matchingBookIds.has(p.book_id) && p.is_completed && new Date(p.last_read_at) >= startDate
      );
      currentVal = relevantProgresses.length;
    }

    const percentage = Math.min(100, Math.round((currentVal / (goal.target_value || 1)) * 100));
    const isCompleted = currentVal >= goal.target_value;

    return { current: currentVal, percentage, isCompleted };
  },

  // DASHBOARD STATS CALCULATOR
  async getDashboardStats(userId: string): Promise<DashboardStats> {
    const books = await this.getBooks();
    const localProgresses = getLocalStore<ReadingProgress[]>('progress', []);

    let dbProgresses: ReadingProgress[] = [];
    try {
      const { data } = await supabase
        .from('reading_progress')
        .select('*')
        .eq('user_id', userId);
      if (data) dbProgresses = data;
    } catch {}

    const progressMap = new Map<string, ReadingProgress>();
    for (const p of localProgresses) progressMap.set(p.book_id, p);
    for (const p of dbProgresses) progressMap.set(p.book_id, p);

    const progresses = Array.from(progressMap.values());

    const totalBooks = books.length;
    const totalSeconds = progresses.reduce((acc, curr) => acc + (curr.total_time_seconds || 0), 0);
    const totalReadingTimeMinutes = Math.round(totalSeconds / 60);

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(now.getDate() - 7);
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(now.getMonth() - 1);

    const completed = progresses.filter((p) => p.is_completed);

    const booksReadToday = completed.filter((p) => p.last_read_at?.startsWith(todayStr)).length;
    const booksReadThisWeek = completed.filter((p) => new Date(p.last_read_at) >= oneWeekAgo).length;
    const booksReadThisMonth = completed.filter((p) => new Date(p.last_read_at) >= oneMonthAgo).length;

    let totalUsers = 1;
    try {
      const { count } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
      if (count) totalUsers = count;
    } catch {}

    return {
      totalBooks,
      totalReadingTimeMinutes,
      booksReadToday,
      booksReadThisWeek,
      booksReadThisMonth,
      totalRegisteredUsers: totalUsers,
    };
  },

  // CHUNKS FOR AI RAG & SEARCH ALGORITHM
  async saveBookChunks(bookId: string, chunks: { page_number: number; content: string }[]) {
    if (chunks.length === 0) return;

    const newChunks: BookChunk[] = chunks.map((c) => ({
      id: 'chk_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
      book_id: bookId,
      page_number: c.page_number,
      content: c.content,
    }));

    const localChunks = getLocalStore<BookChunk[]>('chunks', []);
    setLocalStore('chunks', [...localChunks, ...newChunks]);

    try {
      await supabase.from('book_chunks').upsert(newChunks, { onConflict: 'id' });
    } catch {}
  },

  async getBookChunks(bookId?: string): Promise<BookChunk[]> {
    let dbChunks: BookChunk[] = [];
    try {
      let query = supabase.from('book_chunks').select('*');
      if (bookId) query = query.eq('book_id', bookId);
      const { data } = await query;
      if (data) dbChunks = data;
    } catch {}

    const localChunks = getLocalStore<BookChunk[]>('chunks', []);
    const filteredLocal = bookId ? localChunks.filter((c) => c.book_id === bookId) : localChunks;

    const chunkMap = new Map<string, BookChunk>();
    for (const c of filteredLocal) chunkMap.set(c.id, c);
    for (const c of dbChunks) chunkMap.set(c.id, c);

    return Array.from(chunkMap.values());
  }
};
