export type BookCategory =
  | 'Ficção'
  | 'Tecnologia'
  | 'Negócios & Carreira'
  | 'Filosofia'
  | 'Ciência'
  | 'Desenvolvimento Pessoal'
  | 'História'
  | 'Outros';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  created_at?: string;
}

export interface ReadingProgress {
  id: string;
  user_id: string;
  book_id: string;
  current_page: number;
  is_completed: boolean;
  total_time_seconds: number;
  last_read_at: string;
}

export interface Book {
  id: string;
  user_id?: string;
  title: string;
  author: string;
  category: BookCategory;
  description?: string;
  summary?: string;
  cover_url?: string;
  file_url: string;
  pages_count: number;
  estimated_read_time_min: number;
  file_size_bytes?: number;
  is_public?: boolean;
  created_at: string;
  user_progress?: ReadingProgress;
}

export interface ReadingLog {
  id: string;
  user_id: string;
  book_id: string;
  read_date: string;
  duration_seconds: number;
  pages_read: number;
  created_at: string;
}

export interface BookChunk {
  id: string;
  book_id: string;
  page_number: number;
  content: string;
  embedding?: number[];
}

export interface ChatCitation {
  bookId: string;
  pageNumber: number;
  snippet: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  citations?: ChatCitation[];
}

export interface DashboardStats {
  totalBooks: number;
  totalReadingTimeMinutes: number;
  booksReadToday: number;
  booksReadThisWeek: number;
  booksReadThisMonth: number;
  totalRegisteredUsers: number;
}
