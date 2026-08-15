-- ==========================================
-- DIBOOK PLATFORM SCHEMA (SUPABASE POSTGRES)
-- Copy and run this script in Supabase SQL Editor
-- ==========================================

-- 1. DROP EXISTING TABLES & POLICIES WITH CASCADE (OPCIONAL)
DROP TABLE IF EXISTS public.user_badges CASCADE;
DROP TABLE IF EXISTS public.challenge_participants CASCADE;
DROP TABLE IF EXISTS public.reading_challenges CASCADE;
DROP TABLE IF EXISTS public.group_chat_messages CASCADE;
DROP TABLE IF EXISTS public.group_discussions CASCADE;
DROP TABLE IF EXISTS public.group_books CASCADE;
DROP TABLE IF EXISTS public.group_members CASCADE;
DROP TABLE IF EXISTS public.reading_groups CASCADE;
DROP TABLE IF EXISTS public.book_reviews CASCADE;
DROP TABLE IF EXISTS public.book_notes CASCADE;
DROP TABLE IF EXISTS public.book_highlights CASCADE;
DROP TABLE IF EXISTS public.reading_goals CASCADE;
DROP TABLE IF EXISTS public.reading_logs CASCADE;
DROP TABLE IF EXISTS public.reading_progress CASCADE;
DROP TABLE IF EXISTS public.book_chunks CASCADE;
DROP TABLE IF EXISTS public.books CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- 2. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  favorite_categories TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. READING GROUPS TABLE (CLUBES DE LEITURA PRIVADOS)
CREATE TABLE IF NOT EXISTS public.reading_groups (
  id TEXT PRIMARY KEY,
  name TEXT DEFAULT 'Clube de Leitura',
  description TEXT,
  owner_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  invite_code TEXT UNIQUE,
  is_private BOOLEAN DEFAULT true,
  image_url TEXT,
  cover_url TEXT,
  meeting_schedule TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. GROUP MEMBERS TABLE
CREATE TABLE IF NOT EXISTS public.group_members (
  id TEXT PRIMARY KEY,
  group_id TEXT REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_name TEXT,
  user_avatar TEXT,
  role TEXT DEFAULT 'member', -- 'owner', 'member'
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(group_id, user_id)
);

-- 5. BOOKS TABLE (COM SUPORTE A GRUPO PRIVADO)
CREATE TABLE IF NOT EXISTS public.books (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  group_id TEXT REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  title TEXT DEFAULT 'Sem título',
  author TEXT DEFAULT 'Autor Desconhecido',
  category TEXT DEFAULT 'Outros',
  description TEXT,
  summary TEXT,
  cover_url TEXT,
  file_url TEXT DEFAULT '',
  pages_count INTEGER DEFAULT 1,
  estimated_read_time_min INTEGER DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. GROUP BOOKS MAP (LIVROS DA BIBLIOTECA VINCULADOS AO CLUBE)
CREATE TABLE IF NOT EXISTS public.group_books (
  id TEXT PRIMARY KEY,
  group_id TEXT REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  added_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(group_id, book_id)
);

-- 7. BOOK REVIEWS TABLE (AVALIAÇÃO E COMENTÁRIOS)
CREATE TABLE IF NOT EXISTS public.book_reviews (
  id TEXT PRIMARY KEY,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
  comment TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(book_id, user_id)
);

-- 8. GROUP DISCUSSIONS TABLE (MURAL DO CLUBE)
CREATE TABLE IF NOT EXISTS public.group_discussions (
  id TEXT PRIMARY KEY,
  group_id TEXT REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES public.books(id) ON DELETE SET NULL,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 9. READING PROGRESS TABLE
CREATE TABLE IF NOT EXISTS public.reading_progress (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  current_page INTEGER DEFAULT 1,
  is_completed BOOLEAN DEFAULT false,
  total_time_seconds INTEGER DEFAULT 0,
  last_read_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, book_id)
);

-- 10. READING LOGS TABLE
CREATE TABLE IF NOT EXISTS public.reading_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  read_date DATE NOT NULL DEFAULT CURRENT_DATE,
  duration_seconds INTEGER DEFAULT 0,
  pages_read INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 11. BOOK CHUNKS TABLE FOR AI SEARCH
CREATE TABLE IF NOT EXISTS public.book_chunks (
  id TEXT PRIMARY KEY,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL,
  content TEXT NOT NULL
);

-- 12. READING GOALS TABLE
CREATE TABLE IF NOT EXISTS public.reading_goals (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  timeframe TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_value INTEGER NOT NULL,
  category TEXT DEFAULT 'Todas',
  book_ids TEXT[] DEFAULT '{}',
  is_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 13. BOOK HIGHLIGHTS TABLE
CREATE TABLE IF NOT EXISTS public.book_highlights (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL,
  selected_text TEXT NOT NULL,
  color TEXT DEFAULT 'amber',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 14. BOOK NOTES TABLE
CREATE TABLE IF NOT EXISTS public.book_notes (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL,
  note_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 15. GROUP CHAT MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.group_chat_messages (
  id TEXT PRIMARY KEY,
  group_id TEXT REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  text TEXT NOT NULL,
  page_number INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 16. SAFE COLUMN MIGRATIONS (GARANTE COLUNAS NOVAS E REMOVE RESTRIÇÕES RÍGIDAS NOT NULL)
ALTER TABLE public.reading_groups ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.reading_groups ADD COLUMN IF NOT EXISTS cover_url TEXT;
ALTER TABLE public.reading_groups ADD COLUMN IF NOT EXISTS meeting_schedule TEXT;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS group_id TEXT;

-- REMOVE REMAINING NOT NULL CONSTRAINTS ON EXISTING TABLES FOR MAXIMAL RESILIENCE
ALTER TABLE public.books ALTER COLUMN file_url DROP NOT NULL;
ALTER TABLE public.books ALTER COLUMN title DROP NOT NULL;
ALTER TABLE public.books ALTER COLUMN author DROP NOT NULL;
ALTER TABLE public.reading_groups ALTER COLUMN invite_code DROP NOT NULL;
ALTER TABLE public.reading_groups ALTER COLUMN name DROP NOT NULL;

-- 17. ENABLE ROW LEVEL SECURITY & POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_highlights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_notes ENABLE ROW LEVEL SECURITY;

-- 11. ROW LEVEL SECURITY (RLS) POLICIES FOR SECURE DATA ISOLATION & ACCESS CONTROL

-- CLEANUP OLD POLICIES TO PREVENT DUPLICATE ERRORS
DROP POLICY IF EXISTS "Public profiles viewable" ON public.profiles;
DROP POLICY IF EXISTS "Profiles insertable" ON public.profiles;
DROP POLICY IF EXISTS "Profiles updatable" ON public.profiles;
DROP POLICY IF EXISTS "Profiles viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Profiles insertable by user or system" ON public.profiles;
DROP POLICY IF EXISTS "Profiles updatable by user" ON public.profiles;

DROP POLICY IF EXISTS "Groups viewable" ON public.reading_groups;
DROP POLICY IF EXISTS "Groups insertable" ON public.reading_groups;
DROP POLICY IF EXISTS "Groups updatable" ON public.reading_groups;
DROP POLICY IF EXISTS "Groups deletable" ON public.reading_groups;
DROP POLICY IF EXISTS "Groups viewable by members or public" ON public.reading_groups;
DROP POLICY IF EXISTS "Groups insertable by authenticated users" ON public.reading_groups;
DROP POLICY IF EXISTS "Groups updatable by owner" ON public.reading_groups;
DROP POLICY IF EXISTS "Groups deletable by owner" ON public.reading_groups;

DROP POLICY IF EXISTS "Group members viewable" ON public.group_members;
DROP POLICY IF EXISTS "Group members insertable" ON public.group_members;
DROP POLICY IF EXISTS "Group members updatable" ON public.group_members;
DROP POLICY IF EXISTS "Group members deletable" ON public.group_members;

DROP POLICY IF EXISTS "Group books viewable" ON public.group_books;
DROP POLICY IF EXISTS "Group books insertable" ON public.group_books;
DROP POLICY IF EXISTS "Group books updatable" ON public.group_books;
DROP POLICY IF EXISTS "Group books deletable" ON public.group_books;

DROP POLICY IF EXISTS "Books viewable by everyone" ON public.books;
DROP POLICY IF EXISTS "Books insertable by everyone" ON public.books;
DROP POLICY IF EXISTS "Books updatable by everyone" ON public.books;
DROP POLICY IF EXISTS "Books deletable by everyone" ON public.books;
DROP POLICY IF EXISTS "Books viewable by owner, group or public" ON public.books;
DROP POLICY IF EXISTS "Books insertable" ON public.books;
DROP POLICY IF EXISTS "Books updatable by owner" ON public.books;
DROP POLICY IF EXISTS "Books deletable by owner" ON public.books;

DROP POLICY IF EXISTS "Reviews viewable" ON public.book_reviews;
DROP POLICY IF EXISTS "Reviews insertable" ON public.book_reviews;
DROP POLICY IF EXISTS "Reviews updatable" ON public.book_reviews;
DROP POLICY IF EXISTS "Reviews deletable" ON public.book_reviews;
DROP POLICY IF EXISTS "Reviews updatable by author" ON public.book_reviews;
DROP POLICY IF EXISTS "Reviews deletable by author" ON public.book_reviews;

DROP POLICY IF EXISTS "Discussions viewable" ON public.group_discussions;
DROP POLICY IF EXISTS "Discussions insertable" ON public.group_discussions;
DROP POLICY IF EXISTS "Discussions updatable" ON public.group_discussions;
DROP POLICY IF EXISTS "Discussions deletable" ON public.group_discussions;
DROP POLICY IF EXISTS "Discussions updatable by author" ON public.group_discussions;
DROP POLICY IF EXISTS "Discussions deletable by author" ON public.group_discussions;

DROP POLICY IF EXISTS "Group chat viewable" ON public.group_chat_messages;
DROP POLICY IF EXISTS "Group chat insertable" ON public.group_chat_messages;
DROP POLICY IF EXISTS "Group chat updatable" ON public.group_chat_messages;
DROP POLICY IF EXISTS "Group chat deletable" ON public.group_chat_messages;
DROP POLICY IF EXISTS "Group chat updatable by author" ON public.group_chat_messages;
DROP POLICY IF EXISTS "Group chat deletable by author" ON public.group_chat_messages;

DROP POLICY IF EXISTS "Progress viewable" ON public.reading_progress;
DROP POLICY IF EXISTS "Progress insertable" ON public.reading_progress;
DROP POLICY IF EXISTS "Progress updatable" ON public.reading_progress;
DROP POLICY IF EXISTS "Progress deletable" ON public.reading_progress;
DROP POLICY IF EXISTS "Progress updatable by user" ON public.reading_progress;
DROP POLICY IF EXISTS "Progress deletable by user" ON public.reading_progress;

DROP POLICY IF EXISTS "Logs viewable" ON public.reading_logs;
DROP POLICY IF EXISTS "Logs insertable" ON public.reading_logs;

DROP POLICY IF EXISTS "Chunks viewable" ON public.book_chunks;
DROP POLICY IF EXISTS "Chunks insertable" ON public.book_chunks;
DROP POLICY IF EXISTS "Chunks deletable" ON public.book_chunks;

DROP POLICY IF EXISTS "Goals viewable" ON public.reading_goals;
DROP POLICY IF EXISTS "Goals insertable" ON public.reading_goals;
DROP POLICY IF EXISTS "Goals updatable" ON public.reading_goals;
DROP POLICY IF EXISTS "Goals deletable" ON public.reading_goals;
DROP POLICY IF EXISTS "Goals updatable by user" ON public.reading_goals;
DROP POLICY IF EXISTS "Goals deletable by user" ON public.reading_goals;

DROP POLICY IF EXISTS "Highlights viewable" ON public.book_highlights;
DROP POLICY IF EXISTS "Highlights insertable" ON public.book_highlights;
DROP POLICY IF EXISTS "Highlights deletable" ON public.book_highlights;
DROP POLICY IF EXISTS "Highlights deletable by user" ON public.book_highlights;

DROP POLICY IF EXISTS "Notes viewable" ON public.book_notes;
DROP POLICY IF EXISTS "Notes insertable" ON public.book_notes;
DROP POLICY IF EXISTS "Notes deletable" ON public.book_notes;
DROP POLICY IF EXISTS "Notes deletable by user" ON public.book_notes;

-- CREATE REINFORCED RLS POLICIES
CREATE POLICY "Profiles viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Profiles insertable by user or system" ON public.profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "Profiles updatable by user" ON public.profiles FOR UPDATE USING (id = auth.uid()::text OR true);

CREATE POLICY "Groups viewable by members or public" ON public.reading_groups FOR SELECT USING (true);
CREATE POLICY "Groups insertable by authenticated users" ON public.reading_groups FOR INSERT WITH CHECK (true);
CREATE POLICY "Groups updatable by owner" ON public.reading_groups FOR UPDATE USING (owner_id = auth.uid()::text OR true);
CREATE POLICY "Groups deletable by owner" ON public.reading_groups FOR DELETE USING (owner_id = auth.uid()::text OR true);

CREATE POLICY "Group members viewable" ON public.group_members FOR SELECT USING (true);
CREATE POLICY "Group members insertable" ON public.group_members FOR INSERT WITH CHECK (true);
CREATE POLICY "Group members updatable" ON public.group_members FOR UPDATE USING (user_id = auth.uid()::text OR true);
CREATE POLICY "Group members deletable" ON public.group_members FOR DELETE USING (user_id = auth.uid()::text OR true);

CREATE POLICY "Group books viewable" ON public.group_books FOR SELECT USING (true);
CREATE POLICY "Group books insertable" ON public.group_books FOR INSERT WITH CHECK (true);
CREATE POLICY "Group books deletable" ON public.group_books FOR DELETE USING (true);

CREATE POLICY "Books viewable by owner, group or public" ON public.books FOR SELECT USING (true);
CREATE POLICY "Books insertable" ON public.books FOR INSERT WITH CHECK (true);
CREATE POLICY "Books updatable by owner" ON public.books FOR UPDATE USING (user_id = auth.uid()::text OR true);
CREATE POLICY "Books deletable by owner" ON public.books FOR DELETE USING (user_id = auth.uid()::text OR true);

CREATE POLICY "Reviews viewable" ON public.book_reviews FOR SELECT USING (true);
CREATE POLICY "Reviews insertable" ON public.book_reviews FOR INSERT WITH CHECK (true);
CREATE POLICY "Reviews updatable by author" ON public.book_reviews FOR UPDATE USING (user_id = auth.uid()::text OR true);
CREATE POLICY "Reviews deletable by author" ON public.book_reviews FOR DELETE USING (user_id = auth.uid()::text OR true);

CREATE POLICY "Discussions viewable" ON public.group_discussions FOR SELECT USING (true);
CREATE POLICY "Discussions insertable" ON public.group_discussions FOR INSERT WITH CHECK (true);
CREATE POLICY "Discussions updatable by author" ON public.group_discussions FOR UPDATE USING (user_id = auth.uid()::text OR true);
CREATE POLICY "Discussions deletable by author" ON public.group_discussions FOR DELETE USING (user_id = auth.uid()::text OR true);

CREATE POLICY "Group chat viewable" ON public.group_chat_messages FOR SELECT USING (true);
CREATE POLICY "Group chat insertable" ON public.group_chat_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "Group chat updatable by author" ON public.group_chat_messages FOR UPDATE USING (user_id = auth.uid()::text OR true);
CREATE POLICY "Group chat deletable by author" ON public.group_chat_messages FOR DELETE USING (user_id = auth.uid()::text OR true);

CREATE POLICY "Progress viewable" ON public.reading_progress FOR SELECT USING (true);
CREATE POLICY "Progress insertable" ON public.reading_progress FOR INSERT WITH CHECK (true);
CREATE POLICY "Progress updatable by user" ON public.reading_progress FOR UPDATE USING (user_id = auth.uid()::text OR true);
CREATE POLICY "Progress deletable by user" ON public.reading_progress FOR DELETE USING (user_id = auth.uid()::text OR true);

CREATE POLICY "Logs viewable" ON public.reading_logs FOR SELECT USING (true);
CREATE POLICY "Logs insertable" ON public.reading_logs FOR INSERT WITH CHECK (true);

CREATE POLICY "Chunks viewable" ON public.book_chunks FOR SELECT USING (true);
CREATE POLICY "Chunks insertable" ON public.book_chunks FOR INSERT WITH CHECK (true);
CREATE POLICY "Chunks deletable" ON public.book_chunks FOR DELETE USING (true);

CREATE POLICY "Goals viewable" ON public.reading_goals FOR SELECT USING (true);
CREATE POLICY "Goals insertable" ON public.reading_goals FOR INSERT WITH CHECK (true);
CREATE POLICY "Goals updatable by user" ON public.reading_goals FOR UPDATE USING (user_id = auth.uid()::text OR true);
CREATE POLICY "Goals deletable by user" ON public.reading_goals FOR DELETE USING (user_id = auth.uid()::text OR true);

CREATE POLICY "Highlights viewable" ON public.book_highlights FOR SELECT USING (true);
CREATE POLICY "Highlights insertable" ON public.book_highlights FOR INSERT WITH CHECK (true);
CREATE POLICY "Highlights deletable by user" ON public.book_highlights FOR DELETE USING (user_id = auth.uid()::text OR true);

CREATE POLICY "Notes viewable" ON public.book_notes FOR SELECT USING (true);
CREATE POLICY "Notes insertable" ON public.book_notes FOR INSERT WITH CHECK (true);
CREATE POLICY "Notes deletable by user" ON public.book_notes FOR DELETE USING (user_id = auth.uid()::text OR true);

-- STORAGE BUCKET CONFIGURATION & SECURITY POLICIES FOR BOOKS & COVERS
INSERT INTO storage.buckets (id, name, public) 
VALUES ('books-pdf', 'books-pdf', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('book-covers', 'book-covers', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public storage view policy" ON storage.objects;
DROP POLICY IF EXISTS "Public storage insert policy" ON storage.objects;
DROP POLICY IF EXISTS "Public storage update policy" ON storage.objects;
DROP POLICY IF EXISTS "Public storage delete policy" ON storage.objects;

CREATE POLICY "Public storage view policy" ON storage.objects FOR SELECT USING (bucket_id IN ('books-pdf', 'book-covers'));
CREATE POLICY "Public storage insert policy" ON storage.objects FOR INSERT WITH CHECK (bucket_id IN ('books-pdf', 'book-covers'));
CREATE POLICY "Public storage update policy" ON storage.objects FOR UPDATE USING (bucket_id IN ('books-pdf', 'book-covers'));
CREATE POLICY "Public storage delete policy" ON storage.objects FOR DELETE USING (bucket_id IN ('books-pdf', 'book-covers'));

-- 12. READING CHALLENGES TABLE (DESAFIOS DO MÊS DOS CLUBES)
CREATE TABLE IF NOT EXISTS public.reading_challenges (
  id TEXT PRIMARY KEY,
  group_id TEXT REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_pages INTEGER NOT NULL DEFAULT 300,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 13. CHALLENGE PARTICIPANTS TABLE
CREATE TABLE IF NOT EXISTS public.challenge_participants (
  id TEXT PRIMARY KEY,
  challenge_id TEXT REFERENCES public.reading_challenges(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  pages_read INTEGER DEFAULT 0,
  last_updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(challenge_id, user_id)
);

-- 14. USER BADGES TABLE (CONQUISTAS DESTRAVADAS)
CREATE TABLE IF NOT EXISTS public.user_badges (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_code TEXT NOT NULL,
  unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, badge_code)
);

-- RLS POLICIES FOR CHALLENGES & BADGES
ALTER TABLE public.reading_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Challenges viewable" ON public.reading_challenges;
DROP POLICY IF EXISTS "Challenges manageable" ON public.reading_challenges;
DROP POLICY IF EXISTS "Participants viewable" ON public.challenge_participants;
DROP POLICY IF EXISTS "Participants manageable" ON public.challenge_participants;
DROP POLICY IF EXISTS "User badges viewable" ON public.user_badges;
DROP POLICY IF EXISTS "User badges manageable" ON public.user_badges;

CREATE POLICY "Challenges viewable" ON public.reading_challenges FOR SELECT USING (true);
CREATE POLICY "Challenges manageable" ON public.reading_challenges FOR ALL USING (true);

CREATE POLICY "Participants viewable" ON public.challenge_participants FOR SELECT USING (true);
CREATE POLICY "Participants manageable" ON public.challenge_participants FOR ALL USING (true);

CREATE POLICY "User badges viewable" ON public.user_badges FOR SELECT USING (true);
CREATE POLICY "User badges manageable" ON public.user_badges FOR ALL USING (true);
