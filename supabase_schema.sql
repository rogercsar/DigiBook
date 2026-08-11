-- ==========================================
-- DIBOOK PLATFORM SCHEMA (SUPABASE POSTGRES)
-- Copy and run this script in Supabase SQL Editor
-- ==========================================

-- 1. DROP EXISTING TABLES & POLICIES WITH CASCADE
DROP TABLE IF EXISTS public.reading_goals CASCADE;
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

-- 7. READING GOALS TABLE (METAS DE LEITURA)
CREATE TABLE public.reading_goals (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  timeframe TEXT NOT NULL, -- 'daily', 'weekly', 'monthly', 'annual'
  target_type TEXT NOT NULL, -- 'time', 'pages', 'books'
  target_value INTEGER NOT NULL,
  category TEXT DEFAULT 'Todas',
  book_ids TEXT[] DEFAULT '{}',
  is_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. ENABLE ROW LEVEL SECURITY & POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_goals ENABLE ROW LEVEL SECURITY;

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

-- POLICIES FOR READING GOALS
CREATE POLICY "Goals viewable by everyone" ON public.reading_goals FOR SELECT USING (true);
CREATE POLICY "Goals insertable by everyone" ON public.reading_goals FOR INSERT WITH CHECK (true);
CREATE POLICY "Goals updatable by everyone" ON public.reading_goals FOR UPDATE USING (true);
CREATE POLICY "Goals deletable by everyone" ON public.reading_goals FOR DELETE USING (true);

-- 9. STORAGE BUCKET CONFIGURATION FOR BOOKS & COVERS
INSERT INTO storage.buckets (id, name, public) 
VALUES ('books-pdf', 'books-pdf', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public storage view policy" ON storage.objects FOR SELECT USING (bucket_id = 'books-pdf');
CREATE POLICY "Public storage insert policy" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'books-pdf');
CREATE POLICY "Public storage update policy" ON storage.objects FOR UPDATE USING (bucket_id = 'books-pdf');
CREATE POLICY "Public storage delete policy" ON storage.objects FOR DELETE USING (bucket_id = 'books-pdf');
