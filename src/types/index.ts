export type BookCategory = string;

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  bio?: string;
  favorite_categories?: string[];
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
  file_format?: 'pdf' | 'epub';
  pages_count: number;
  estimated_read_time_min: number;
  file_size_bytes?: number;
  is_public?: boolean;
  group_id?: string;
  average_rating?: number;
  total_reviews?: number;
  created_at: string;
  user_progress?: ReadingProgress;
}

export interface BookReview {
  id: string;
  book_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  rating: number; // 1 to 5
  comment: string;
  created_at: string;
}

export interface GroupMeetingSchedule {
  frequency: 'weekly' | 'monthly' | 'specific_dates';
  days_of_week?: string[];
  meeting_time?: string;
  specific_dates?: string[];
  meeting_link?: string;
  notes?: string;
}

export interface ReadingGroup {
  id: string;
  name: string;
  description?: string;
  owner_id: string;
  owner_name?: string;
  invite_code: string;
  is_private: boolean;
  image_url?: string;
  cover_url?: string;
  meeting_schedule?: GroupMeetingSchedule | string;
  members_count?: number;
  books_count?: number;
  created_at: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  role: 'owner' | 'member';
  joined_at: string;
}

export interface GroupDiscussion {
  id: string;
  group_id: string;
  book_id?: string;
  book_title?: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  content: string;
  created_at: string;
}

export interface LiveChatMessage {
  id: string;
  group_id?: string;
  book_id?: string;
  user_id?: string;
  user_name: string;
  user_avatar?: string;
  text: string;
  page_number: number;
  created_at?: string;
  timestamp?: string;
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

export type GoalTimeframe = 'daily' | 'weekly' | 'monthly' | 'annual';
export type GoalType = 'time' | 'pages' | 'books';

export interface ReadingGoal {
  id: string;
  user_id: string;
  title: string;
  timeframe: GoalTimeframe;
  target_type: GoalType;
  target_value: number;
  category?: string;
  book_ids?: string[];
  is_completed?: boolean;
  created_at: string;
}

export interface BookHighlight {
  id: string;
  user_id: string;
  book_id: string;
  page_number: number;
  selected_text: string;
  color?: string;
  created_at: string;
}

export interface BookNote {
  id: string;
  user_id: string;
  book_id: string;
  page_number: number;
  note_text: string;
  created_at: string;
}

export interface ReadingStreak {
  currentStreak: number;
  longestStreak: number;
  lastReadDate?: string;
  totalActiveDays: number;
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
  isAuthorMode?: boolean;
  authorName?: string;
}

export interface DashboardStats {
  totalBooks: number;
  totalReadingTimeMinutes: number;
  booksReadToday: number;
  booksReadThisWeek: number;
  booksReadThisMonth: number;
  totalRegisteredUsers: number;
  totalReadingGroups?: number;
  streak?: ReadingStreak;
}

export interface Badge {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  category: 'reading' | 'streak' | 'social' | 'ai' | 'notes';
  target_value: number;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_code: string;
  unlocked_at: string;
}

export interface QuoteCardConfig {
  quote: string;
  bookTitle: string;
  author: string;
  pageNumber?: number;
  coverUrl?: string;
  theme: 'neon' | 'sepia' | 'gold' | 'minimal';
  format: 'story' | 'feed';
}

export interface ReadingChallenge {
  id: string;
  group_id: string;
  title: string;
  description?: string;
  target_pages: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
}

export interface ChallengeParticipant {
  id: string;
  challenge_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  pages_read: number;
  last_updated_at: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export interface QuizResult {
  bookId: string;
  score: number;
  totalQuestions: number;
  completedAt: string;
}

export interface UploadQueueItem {
  id: string;
  file: File;
  fileName: string;
  fileSize: number;
  format: 'pdf' | 'epub';
  title: string;
  author: string;
  category: string;
  status: 'pending' | 'parsing' | 'uploading' | 'completed' | 'error';
  progress: number;
  errorMsg?: string;
  coverUrl?: string;
  pagesCount?: number;
  readTimeMin?: number;
  addedAt: string;
}
