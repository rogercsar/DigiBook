-- ==========================================
-- DIBOOK PLATFORM SCHEMA (SUPABASE POSTGRES)
-- Copy and run this script in Supabase SQL Editor
-- ==========================================

-- 1. DROP EXISTING TABLES & POLICIES WITH CASCADE
DROP TABLE IF EXISTS public.book_notes CASCADE;
DROP TABLE IF EXISTS public.book_highlights CASCADE;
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

-- 8. BOOK HIGHLIGHTS TABLE (DESTAQUES / GRIFOS)
CREATE TABLE public.book_highlights (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL,
  selected_text TEXT NOT NULL,
  color TEXT DEFAULT 'amber',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 9. BOOK NOTES TABLE (NOTAS DE LEITURA)
CREATE TABLE public.book_notes (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL,
  note_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 10. ENABLE ROW LEVEL SECURITY & POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_highlights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_notes ENABLE ROW LEVEL SECURITY;

-- POLICIES
CREATE POLICY "Public profiles viewable" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Profiles insertable" ON public.profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "Profiles updatable" ON public.profiles FOR UPDATE USING (true);

CREATE POLICY "Books viewable by everyone" ON public.books FOR SELECT USING (true);
CREATE POLICY "Books insertable by everyone" ON public.books FOR INSERT WITH CHECK (true);
CREATE POLICY "Books updatable by everyone" ON public.books FOR UPDATE USING (true);
CREATE POLICY "Books deletable by everyone" ON public.books FOR DELETE USING (true);

CREATE POLICY "Progress viewable" ON public.reading_progress FOR SELECT USING (true);
CREATE POLICY "Progress insertable" ON public.reading_progress FOR INSERT WITH CHECK (true);
CREATE POLICY "Progress updatable" ON public.reading_progress FOR UPDATE USING (true);
CREATE POLICY "Progress deletable" ON public.reading_progress FOR DELETE USING (true);

CREATE POLICY "Logs viewable" ON public.reading_logs FOR SELECT USING (true);
CREATE POLICY "Logs insertable" ON public.reading_logs FOR INSERT WITH CHECK (true);

CREATE POLICY "Chunks viewable" ON public.book_chunks FOR SELECT USING (true);
CREATE POLICY "Chunks insertable" ON public.book_chunks FOR INSERT WITH CHECK (true);
CREATE POLICY "Chunks deletable" ON public.book_chunks FOR DELETE USING (true);

CREATE POLICY "Goals viewable" ON public.reading_goals FOR SELECT USING (true);
CREATE POLICY "Goals insertable" ON public.reading_goals FOR INSERT WITH CHECK (true);
CREATE POLICY "Goals updatable" ON public.reading_goals FOR UPDATE USING (true);
CREATE POLICY "Goals deletable" ON public.reading_goals FOR DELETE USING (true);

CREATE POLICY "Highlights viewable" ON public.book_highlights FOR SELECT USING (true);
CREATE POLICY "Highlights insertable" ON public.book_highlights FOR INSERT WITH CHECK (true);
CREATE POLICY "Highlights deletable" ON public.book_highlights FOR DELETE USING (true);

CREATE POLICY "Notes viewable" ON public.book_notes FOR SELECT USING (true);
CREATE POLICY "Notes insertable" ON public.book_notes FOR INSERT WITH CHECK (true);
CREATE POLICY "Notes deletable" ON public.book_notes FOR DELETE USING (true);

-- STORAGE BUCKET CONFIGURATION FOR BOOKS & COVERS
INSERT INTO storage.buckets (id, name, public) 
VALUES ('books-pdf', 'books-pdf', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public storage view policy" ON storage.objects FOR SELECT USING (bucket_id = 'books-pdf');
CREATE POLICY "Public storage insert policy" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'books-pdf');
CREATE POLICY "Public storage update policy" ON storage.objects FOR UPDATE USING (bucket_id = 'books-pdf');
CREATE POLICY "Public storage delete policy" ON storage.objects FOR DELETE USING (bucket_id = 'books-pdf');
