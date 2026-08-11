-- ==========================================
-- DIBOOK PLATFORM SCHEMA (SUPABASE POSTGRES)
-- Copy and run this script in Supabase SQL Editor
-- ==========================================

-- 1. DROP EXISTING TABLES & POLICIES WITH CASCADE
DROP TABLE IF EXISTS public.reading_logs CASCADE;
DROP TABLE IF EXISTS public.reading_progress CASCADE;
DROP TABLE IF EXISTS public.book_chunks CASCADE;
DROP TABLE IF EXISTS public.books CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- 2. PROFILES TABLE (TEXT PRIMARY KEY)
CREATE TABLE public.profiles (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. BOOKS TABLE (TEXT PRIMARY KEY & USER_ID)
CREATE TABLE public.books (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Outros',
  description TEXT,
  summary TEXT,
  cover_url TEXT,
  file_url TEXT NOT NULL,
  pages_count INTEGER DEFAULT 1,
  estimated_read_time_min INTEGER DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. READING PROGRESS TABLE (TEXT PRIMARY KEY)
CREATE TABLE public.reading_progress (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  current_page INTEGER DEFAULT 1,
  is_completed BOOLEAN DEFAULT false,
  total_time_seconds INTEGER DEFAULT 0,
  last_read_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, book_id)
);

-- 5. READING LOGS TABLE
CREATE TABLE public.reading_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  read_date DATE NOT NULL DEFAULT CURRENT_DATE,
  duration_seconds INTEGER DEFAULT 0,
  pages_read INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. BOOK CHUNKS TABLE FOR AI SEARCH
CREATE TABLE public.book_chunks (
  id TEXT PRIMARY KEY,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL,
  content TEXT NOT NULL
);

-- 7. ENABLE ROW LEVEL SECURITY & POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_chunks ENABLE ROW LEVEL SECURITY;

-- POLICIES FOR PROFILES
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert profiles" ON public.profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update profiles" ON public.profiles FOR UPDATE USING (true);

-- POLICIES FOR BOOKS
CREATE POLICY "Books viewable by everyone" ON public.books FOR SELECT USING (true);
CREATE POLICY "Books insertable by everyone" ON public.books FOR INSERT WITH CHECK (true);
CREATE POLICY "Books updatable by everyone" ON public.books FOR UPDATE USING (true);
CREATE POLICY "Books deletable by everyone" ON public.books FOR DELETE USING (true);

-- POLICIES FOR READING PROGRESS
CREATE POLICY "Progress viewable by everyone" ON public.reading_progress FOR SELECT USING (true);
CREATE POLICY "Progress insertable by everyone" ON public.reading_progress FOR INSERT WITH CHECK (true);
CREATE POLICY "Progress updatable by everyone" ON public.reading_progress FOR UPDATE USING (true);
CREATE POLICY "Progress deletable by everyone" ON public.reading_progress FOR DELETE USING (true);

-- POLICIES FOR READING LOGS
CREATE POLICY "Logs viewable by everyone" ON public.reading_logs FOR SELECT USING (true);
CREATE POLICY "Logs insertable by everyone" ON public.reading_logs FOR INSERT WITH CHECK (true);

-- POLICIES FOR BOOK CHUNKS
CREATE POLICY "Chunks viewable by everyone" ON public.book_chunks FOR SELECT USING (true);
CREATE POLICY "Chunks insertable by everyone" ON public.book_chunks FOR INSERT WITH CHECK (true);
CREATE POLICY "Chunks deletable by everyone" ON public.book_chunks FOR DELETE USING (true);

-- 8. SEED INITIAL REAL BOOKS (OPTIONAL SEED DATA)
INSERT INTO public.books (id, title, author, category, description, summary, cover_url, file_url, pages_count, estimated_read_time_min)
VALUES 
(
  'bk_codigos_milhao',
  'Códigos do Milhão',
  'Pablo Marçal',
  'Desenvolvimento Pessoal',
  'Um guia prático sobre mentalidade de prosperidade, inteligência emocional e chaves para desbloqueio financeiro.',
  'Um guia prático sobre mentalidade de prosperidade, inteligência emocional e chaves para desbloqueio financeiro.',
  'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
  'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf',
  162,
  45
),
(
  'bk_poder_habito',
  'O Poder do Hábito',
  'Charles Duhigg',
  'Desenvolvimento Pessoal',
  'Por que fazemos o que fazemos na vida e nos negócios. Uma investigação profunda sobre o loop do hábito: deixa, rotina e recompensa.',
  'Por que fazemos o que fazemos na vida e nos negócios. Uma investigação profunda sobre o loop do hábito: deixa, rotina e recompensa.',
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=600&q=80',
  'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf',
  408,
  120
)
ON CONFLICT (id) DO NOTHING;
