import { createClient } from '@supabase/supabase-js';
import type {
  Book, DashboardStats, ReadingLog, ReadingProgress, UserProfile, BookChunk,
  ReadingGoal, BookHighlight, BookNote, ReadingStreak, BookReview, ReadingGroup,
  GroupMember, GroupDiscussion, GroupMeetingSchedule, LiveChatMessage,
  ReadingChallenge, ChallengeParticipant
} from '../types';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.ITE_SUPABASE_URL ||
  'https://bcritcsxbbxbkgbqzuhx.supabase.co';

const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_-enVgDFrQ8GN6ABEYpuAPg_KXmb33lZ';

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

export const DEFAULT_GROUP_COVER = 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80';
export const DEFAULT_GROUP_IMAGE = 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80';

function setLocalStore<T>(key: string, value: T) {
  try {
    const jsonStr = JSON.stringify(value);
    localStorage.setItem(`dibook_${key}`, jsonStr);
    localStorage.setItem(`digibook_${key}`, jsonStr);
  } catch (err) {
    console.warn('Local storage quota warning:', err);
  }
}

// Maps JS Book object to clean PostgreSQL columns
function toDbBook(book: Partial<Book>) {
  const DEFAULT_COVER = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';
  const DEFAULT_FILE = 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf';

  const dbObj: Record<string, any> = {};
  if (book.id !== undefined) dbObj.id = book.id;
  if (book.user_id !== undefined) dbObj.user_id = book.user_id;
  if (book.group_id !== undefined) dbObj.group_id = book.group_id;
  if (book.title !== undefined) dbObj.title = book.title || 'Livro sem título';
  if (book.author !== undefined) dbObj.author = book.author || 'Autor Desconhecido';
  if (book.category !== undefined) dbObj.category = book.category || 'Geral';
  if (book.description !== undefined) dbObj.description = book.description;
  if (book.summary !== undefined) dbObj.summary = book.summary;
  if (book.cover_url !== undefined) dbObj.cover_url = book.cover_url || DEFAULT_COVER;
  
  const effectiveFileUrl = (book.file_url && book.file_url.trim() !== '') 
    ? book.file_url 
    : (book.cover_url && book.cover_url.trim() !== '' ? book.cover_url : DEFAULT_FILE);
  dbObj.file_url = effectiveFileUrl;

  if (book.pages_count !== undefined) dbObj.pages_count = book.pages_count;
  if (book.estimated_read_time_min !== undefined) dbObj.estimated_read_time_min = book.estimated_read_time_min;
  if (book.created_at !== undefined) dbObj.created_at = book.created_at;
  return dbObj;
}

function toDbReadingGroup(group: Partial<ReadingGroup>) {
  const dbObj: Record<string, any> = {};
  if (group.id !== undefined) dbObj.id = group.id;
  if (group.name !== undefined) dbObj.name = group.name;
  if (group.description !== undefined) dbObj.description = group.description;
  if (group.owner_id !== undefined) dbObj.owner_id = group.owner_id;
  if (group.invite_code !== undefined) dbObj.invite_code = group.invite_code;
  if (group.is_private !== undefined) dbObj.is_private = group.is_private;
  if (group.image_url !== undefined) dbObj.image_url = group.image_url;
  if (group.cover_url !== undefined) dbObj.cover_url = group.cover_url;
  if (group.meeting_schedule !== undefined) {
    dbObj.meeting_schedule = typeof group.meeting_schedule === 'string'
      ? group.meeting_schedule
      : JSON.stringify(group.meeting_schedule);
  }
  if (group.created_at !== undefined) dbObj.created_at = group.created_at;
  return dbObj;
}

export function parseMeetingSchedule(schedule?: GroupMeetingSchedule | string): GroupMeetingSchedule | undefined {
  if (!schedule) return undefined;
  if (typeof schedule === 'object') return schedule;
  try {
    return JSON.parse(schedule);
  } catch {
    return undefined;
  }
}

export function formatScheduleSummary(scheduleObj?: GroupMeetingSchedule | string): string {
  const s = parseMeetingSchedule(scheduleObj);
  if (!s) return 'Sem agendamento cadastrado.';

  const timeStr = s.meeting_time ? `às ${s.meeting_time}` : '';

  if (s.frequency === 'weekly') {
    const days = (s.days_of_week && s.days_of_week.length > 0) ? s.days_of_week.join(', ') : 'Dias a definir';
    return `Toda ${days} ${timeStr}`.trim();
  }

  if (s.frequency === 'specific_dates') {
    const count = s.specific_dates?.length || 0;
    return `${count} ${count === 1 ? 'encontro agendado' : 'encontros agendados'} ${timeStr}`.trim();
  }

  return 'Encontros do Clube';
}

function toDbGroupMember(member: Partial<GroupMember>) {
  const dbObj: Record<string, any> = {};
  if (member.id !== undefined) dbObj.id = member.id;
  if (member.group_id !== undefined) dbObj.group_id = member.group_id;
  if (member.user_id !== undefined) dbObj.user_id = member.user_id;
  if (member.user_name !== undefined) dbObj.user_name = member.user_name;
  if (member.user_avatar !== undefined) dbObj.user_avatar = member.user_avatar;
  if (member.role !== undefined) dbObj.role = member.role;
  if (member.joined_at !== undefined) dbObj.joined_at = member.joined_at;
  return dbObj;
}

function toDbGroupDiscussion(discussion: Partial<GroupDiscussion>) {
  const dbObj: Record<string, any> = {};
  if (discussion.id !== undefined) dbObj.id = discussion.id;
  if (discussion.group_id !== undefined) dbObj.group_id = discussion.group_id;
  if (discussion.book_id !== undefined) dbObj.book_id = discussion.book_id;
  if (discussion.user_id !== undefined) dbObj.user_id = discussion.user_id;
  if (discussion.user_name !== undefined) dbObj.user_name = discussion.user_name;
  if (discussion.user_avatar !== undefined) dbObj.user_avatar = discussion.user_avatar;
  if (discussion.content !== undefined) dbObj.content = discussion.content;
  if (discussion.created_at !== undefined) dbObj.created_at = discussion.created_at;
  return dbObj;
}

function toDbGroupBook(groupBook: { id?: string; group_id?: string; book_id?: string; added_at?: string }) {
  const dbObj: Record<string, any> = {};
  if (groupBook.id !== undefined) dbObj.id = groupBook.id;
  if (groupBook.group_id !== undefined) dbObj.group_id = groupBook.group_id;
  if (groupBook.book_id !== undefined) dbObj.book_id = groupBook.book_id;
  if (groupBook.added_at !== undefined) dbObj.added_at = groupBook.added_at;
  return dbObj;
}

export async function ensureProfileInDb(
  userId: string,
  fullName?: string,
  avatarUrl?: string,
  email?: string
): Promise<void> {
  if (!userId) return;
  try {
    const { data: existing } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url, email')
      .eq('id', userId)
      .maybeSingle();

    if (!existing) {
      const cleanName = fullName && fullName.trim() !== '' && fullName !== 'Leitor DiBook' ? fullName : 'Leitor DiBook';
      const cleanEmail = email && !email.includes('@dibook.local') ? email : `${userId.replace(/[^a-zA-Z0-9]/g, '')}@dibook.local`;
      const cleanAvatar = avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanName)}`;

      const newDbProfile = {
        id: userId,
        full_name: cleanName,
        avatar_url: cleanAvatar,
        email: cleanEmail,
        created_at: new Date().toISOString(),
      };
      await supabase.from('profiles').upsert([newDbProfile], { onConflict: 'id' });
    } else {
      const updatePayload: Record<string, any> = {};

      if (
        fullName &&
        fullName.trim() !== '' &&
        fullName !== 'Leitor DiBook' &&
        (existing.full_name === 'Leitor DiBook' || !existing.full_name || existing.full_name !== fullName)
      ) {
        updatePayload.full_name = fullName;
      }

      if (
        avatarUrl &&
        !avatarUrl.includes('seed=User') &&
        (existing.avatar_url?.includes('seed=User') || !existing.avatar_url || existing.avatar_url !== avatarUrl)
      ) {
        updatePayload.avatar_url = avatarUrl;
      }

      if (
        email &&
        !email.includes('@dibook.local') &&
        (!existing.email || existing.email.includes('@dibook.local') || existing.email !== email)
      ) {
        updatePayload.email = email;
      }

      if (Object.keys(updatePayload).length > 0) {
        await supabase.from('profiles').update(updatePayload).eq('id', userId);
      }
    }
  } catch (err) {
    console.warn('Erro ao garantir perfil no Supabase:', err);
  }
}

export async function ensureGroupInDb(group: Partial<ReadingGroup>): Promise<void> {
  if (!group || !group.id) return;
  try {
    if (group.owner_id) {
      await ensureProfileInDb(group.owner_id, group.owner_name);
    }

    if (group.image_url && group.image_url.startsWith('data:image')) {
      try {
        const publicUrl = await uploadCoverToStorage(group.image_url);
        if (publicUrl && !publicUrl.startsWith('data:image')) group.image_url = publicUrl;
      } catch { }
    }

    if (group.cover_url && group.cover_url.startsWith('data:image')) {
      try {
        const publicUrl = await uploadCoverToStorage(group.cover_url);
        if (publicUrl && !publicUrl.startsWith('data:image')) group.cover_url = publicUrl;
      } catch { }
    }

    const dbPayload = toDbReadingGroup(group);
    dbPayload.id = group.id;

    const { error: upsertErr } = await supabase
      .from('reading_groups')
      .upsert([dbPayload], { onConflict: 'id', ignoreDuplicates: true });
    if (upsertErr && upsertErr.code !== '23505' && (upsertErr as any).status !== 409) {
      delete dbPayload.meeting_schedule;
      delete dbPayload.cover_url;
      await supabase.from('reading_groups').upsert([dbPayload], { onConflict: 'id', ignoreDuplicates: true });
    }
  } catch (err) {
    console.warn('Erro ao garantir grupo no Supabase:', err);
  }
}

export async function ensureBookInDb(book: Partial<Book>): Promise<void> {
  if (!book || !book.id) return;
  try {
    if (book.user_id) {
      await ensureProfileInDb(book.user_id);
    }
    if (book.group_id) {
      const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
      const parentGroup = localGroups.find((g) => g.id === book.group_id);
      if (parentGroup) await ensureGroupInDb(parentGroup);
    }

    if (book.cover_url && book.cover_url.startsWith('data:image')) {
      try {
        const publicUrl = await uploadCoverToStorage(book.cover_url);
        if (publicUrl && !publicUrl.startsWith('data:image')) book.cover_url = publicUrl;
      } catch { }
    }

    const DEFAULT_FILE = 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf';
    const dbPayload = toDbBook(book);
    dbPayload.id = book.id;
    if (!dbPayload.file_url) dbPayload.file_url = dbPayload.cover_url || DEFAULT_FILE;

    const { error: upsertErr } = await supabase.from('books').upsert([dbPayload], { onConflict: 'id' });
    if (upsertErr) {
      console.warn('Aviso ao sincronizar livro no Supabase:', upsertErr);
    }
  } catch (err) {
    console.warn('Erro ao garantir livro no Supabase:', err);
  }
}

export async function syncLocalGroupDataToSupabase(): Promise<void> {
  try {
    const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
    const localMembers = getLocalStore<GroupMember[]>('group_members', []);
    const localBooks = getLocalStore<Book[]>('books', []);
    const localGroupBooks = getLocalStore<any[]>('group_books', []);
    const localDiscussions = getLocalStore<GroupDiscussion[]>('discussions', []);

    for (const book of localBooks) {
      if (!book || !book.id || typeof book.id !== 'string' || book.id.startsWith('bk_stg_')) continue;
      await ensureBookInDb(book);
    }

    for (const group of localGroups) {
      if (!group.id) continue;
      await ensureGroupInDb(group);
    }

    for (const member of localMembers) {
      if (!member.group_id || !member.user_id) continue;
      await saveGroupMemberToDb(member);
    }

    for (const link of localGroupBooks) {
      if (!link.group_id || !link.book_id) continue;
      await linkBookToGroup(link.group_id, link.book_id);
    }

    for (const discussion of localDiscussions) {
      if (!discussion.group_id || !discussion.id) continue;
      try {
        await ensureProfileInDb(discussion.user_id, discussion.user_name, discussion.user_avatar);
        const dbPayload = toDbGroupDiscussion(discussion);
        await supabase.from('group_discussions').upsert([dbPayload], { onConflict: 'id' });
      } catch { }
    }
  } catch (err) {
    console.warn('Erro ao sincronizar dados locais para o Supabase:', err);
  }
}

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

// STANDALONE API HELPER FUNCTIONS FOR MAXIMAL IMPORT RESILIENCE

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const apiMemoryCache: Record<string, CacheEntry<any>> = {};
const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutos de cache em memória

export function clearApiMemoryCache(prefix?: string) {
  if (!prefix) {
    Object.keys(apiMemoryCache).forEach((k) => delete apiMemoryCache[k]);
  } else {
    Object.keys(apiMemoryCache).forEach((k) => {
      if (k.startsWith(prefix)) delete apiMemoryCache[k];
    });
  }
}

export async function getCategories(forceRefresh = false): Promise<string[]> {
  const cacheKey = 'categories';
  if (!forceRefresh && apiMemoryCache[cacheKey] && Date.now() - apiMemoryCache[cacheKey].timestamp < CACHE_TTL_MS) {
    return apiMemoryCache[cacheKey].data;
  }

  const customCats = getLocalStore<string[]>('custom_categories', []);
  const localBooks = getLocalStore<Book[]>('books', []);
  const bookCats = localBooks.map((b) => b.category).filter(Boolean);

  let remoteCats: string[] = [];
  try {
    const { data } = await supabase.from('books').select('category');
    if (data) {
      remoteCats = data.map((b) => b.category).filter((c): c is string => Boolean(c && c.trim() !== ''));
    }
  } catch { }

  const merged = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...customCats, ...bookCats, ...remoteCats])
  );
  apiMemoryCache[cacheKey] = { data: merged, timestamp: Date.now() };
  return merged;
}

export async function addCategory(newCat: string): Promise<string[]> {
  const cleanName = newCat.trim();
  if (!cleanName) return getCategories();

  const customCats = getLocalStore<string[]>('custom_categories', []);
  if (!customCats.includes(cleanName) && !DEFAULT_CATEGORIES.includes(cleanName)) {
    customCats.push(cleanName);
    setLocalStore('custom_categories', customCats);
  }
  return getCategories();
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (!authError && user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      const realEmail = user.email || '';
      const localUser = getLocalStore<UserProfile | null>('current_user', null);
      const authName = user.user_metadata?.full_name;
      const realName = (authName && authName !== 'Leitor DiBook') ? authName : (localUser?.full_name && localUser.full_name !== 'Leitor DiBook' ? localUser.full_name : null);

      if (profile) {
        const updates: Record<string, any> = {};

        if (realEmail && (!profile.email || profile.email.includes('@dibook.local') || profile.email !== realEmail)) {
          profile.email = realEmail;
          updates.email = realEmail;
        }

        if (realName && (profile.full_name === 'Leitor DiBook' || !profile.full_name)) {
          profile.full_name = realName;
          updates.full_name = realName;
        }

        if (Object.keys(updates).length > 0) {
          await supabase.from('profiles').update(updates).eq('id', user.id);
        }

        setLocalStore('current_user', profile);
        return profile;
      }

      const newProfile: UserProfile = {
        id: user.id,
        email: realEmail,
        full_name: realName || realEmail.split('@')[0] || 'Leitor DiBook',
        avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(realName || realEmail || 'User')}`,
        created_at: user.created_at || new Date().toISOString(),
      };

      await supabase.from('profiles').upsert([newProfile], { onConflict: 'id' });
      setLocalStore('current_user', newProfile);
      return newProfile;
    }
  } catch { }

  return getLocalStore<UserProfile | null>('current_user', null);
}

export async function login(email: string, password: string): Promise<UserProfile> {
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new Error(error.message || 'Falha ao realizar login. Verifique seu e-mail e senha.');
  }

  const userProfile = await getCurrentUser();
  if (!userProfile) {
    throw new Error('Não foi possível carregar o perfil do usuário.');
  }
  return userProfile;
}

export async function logout(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch (err) {
    console.warn('Erro ao encerrar sessão no Supabase:', err);
  }
  setLocalStore('current_user', null);
  localStorage.removeItem('dibook_current_user');
  localStorage.removeItem('digibook_current_user');
}

export async function searchBooks(query: string): Promise<Book[]> {
  const books = await getBooks();
  if (!query || !query.trim()) return books;
  const q = query.toLowerCase().trim();
  return books.filter(
    (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.category.toLowerCase().includes(q)
  );
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  const cleanEmail = email.trim();
  if (!cleanEmail) {
    throw new Error('Informe um endereço de e-mail válido.');
  }

  const origin = window.location.origin || `${window.location.protocol}//${window.location.host}`;
  const redirectUrl = `${origin}/reset-password`;

  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: redirectUrl,
  });

  if (error) {
    console.warn('Aviso ao enviar e-mail com redirectUrl dedicado, tentando fallback para origin:', error);

    // Fallback if URL redirect restriction triggered in Supabase Dashboard
    if (
      error.message?.toLowerCase().includes('redirect') ||
      error.message?.toLowerCase().includes('not allowed') ||
      error.status === 400
    ) {
      const { error: fallbackErr } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: origin,
      });

      if (fallbackErr) {
        throw new Error(fallbackErr.message || 'Erro ao enviar e-mail de redefinição.');
      }
      return;
    }

    if (error.message?.includes('rate limit') || error.message?.includes('60 seconds') || error.status === 429) {
      throw new Error('Por segurança, o Supabase exige aguardar 60 segundos antes de solicitar outro e-mail de redefinição.');
    }

    throw new Error(error.message || 'Erro ao enviar e-mail de redefinição de senha.');
  }
}

export async function updatePassword(newPassword: string): Promise<void> {
  if (!newPassword || newPassword.length < 6) {
    throw new Error('A nova senha deve conter pelo menos 6 caracteres.');
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    throw new Error(error.message || 'Erro ao atualizar a senha.');
  }
}

export async function register(email: string, fullName: string, password: string): Promise<UserProfile> {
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
    throw new Error(error.message || 'Falha ao criar conta.');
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
  } catch { }

  setLocalStore('current_user', newProfile);
  return newProfile;
}

export async function updateProfile(userProfile: UserProfile): Promise<UserProfile> {
  setLocalStore('current_user', userProfile);

  try {
    if (userProfile.full_name && userProfile.full_name !== 'Leitor DiBook') {
      await supabase.auth.updateUser({
        data: {
          full_name: userProfile.full_name,
          bio: userProfile.bio || '',
          favorite_categories: userProfile.favorite_categories || [],
        },
      });
    }

    const payload: Record<string, any> = {
      id: userProfile.id,
      email: userProfile.email,
      full_name: userProfile.full_name,
      avatar_url: userProfile.avatar_url,
      bio: userProfile.bio || '',
      created_at: userProfile.created_at || new Date().toISOString(),
    };

    if (Array.isArray(userProfile.favorite_categories)) {
      payload.favorite_categories = userProfile.favorite_categories;
    }

    const { data } = await supabase
      .from('profiles')
      .upsert([payload], { onConflict: 'id' })
      .select();

    if (data && data.length > 0) {
      const merged = { ...userProfile, ...data[0] };
      setLocalStore('current_user', merged);
      return merged;
    }
  } catch (err) {
    console.warn('Erro ao atualizar perfil no Supabase DB:', err);
  }

  return userProfile;
}



async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 600;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => {
        resolve((e.target?.result as string) || '');
      };
      img.src = (e.target?.result as string) || '';
    };
    reader.onerror = () => {
      resolve('');
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadCoverToStorage(cover: File | string): Promise<string> {
  const DEFAULT_COVER = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';
  if (!cover) return DEFAULT_COVER;

  try {
    let fileToUpload: File | Blob;
    let fileExt = 'jpeg';

    if (typeof cover === 'string') {
      if (!cover.startsWith('data:image')) {
        return cover; // Already a Public URL
      }
      // Convert Data URL (Base64) to Blob for fast Storage CDN hosting
      const arr = cover.split(',');
      const mimeMatch = arr[0].match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      fileExt = mime.split('/')[1] || 'jpeg';
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      fileToUpload = new Blob([u8arr], { type: mime });
    } else {
      const compressed = await compressImageFile(cover);
      if (compressed && compressed.startsWith('data:image')) {
        const arr = compressed.split(',');
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        fileToUpload = new Blob([u8arr], { type: 'image/jpeg' });
      } else {
        fileToUpload = cover;
      }
      fileExt = cover.name.split('.').pop() || 'jpeg';
    }

    const fileName = `cover_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
    const filePath = `covers/${fileName}`;

    // Try 'book-covers' bucket first, fallback to 'books-pdf' bucket
    const targetBuckets = ['book-covers', 'books-pdf'];

    for (const bucketName of targetBuckets) {
      try {
        const { error } = await supabase.storage
          .from(bucketName)
          .upload(filePath, fileToUpload, { cacheControl: '3600', upsert: true });

        if (!error) {
          const { data } = supabase.storage.from(bucketName).getPublicUrl(filePath);
          if (data?.publicUrl) {
            return data.publicUrl;
          }
        }
      } catch { }
    }
  } catch (err) {
    console.warn('Erro ao subir imagem de capa para o Supabase Storage:', err);
  }

  // Preserve original base64 if storage is unconfigured/offline so cover is NEVER lost!
  return typeof cover === 'string' ? cover : DEFAULT_COVER;
}

export async function uploadFileToStorage(file: File, folder = 'pdfs'): Promise<string> {
  if (file.type.startsWith('image/')) {
    return await uploadCoverToStorage(file);
  }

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
  } catch { }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string) || '');
    reader.readAsDataURL(file);
  });
}

export async function uploadPDFToStorage(file: File): Promise<string> {
  return uploadFileToStorage(file, 'pdfs');
}

export async function uploadEPUBToStorage(file: File): Promise<string> {
  return uploadFileToStorage(file, 'epubs');
}

// BOOK REVIEWS & RATINGS
export async function getBookReviews(bookId: string): Promise<BookReview[]> {
  let dbReviews: BookReview[] = [];
  try {
    const { data } = await supabase
      .from('book_reviews')
      .select('*')
      .eq('book_id', bookId)
      .order('created_at', { ascending: false });
    if (data) dbReviews = data;
  } catch { }

  const localReviews = getLocalStore<BookReview[]>('reviews', []).filter((r) => r.book_id === bookId);

  const reviewMap = new Map<string, BookReview>();
  for (const r of localReviews) reviewMap.set(r.id, r);
  for (const r of dbReviews) reviewMap.set(r.id, r);

  return Array.from(reviewMap.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function getBookRatingSummary(bookId: string): Promise<{ avg: number; count: number }> {
  const reviews = await getBookReviews(bookId);
  if (reviews.length === 0) return { avg: 0, count: 0 };
  const total = reviews.reduce((sum, r) => sum + r.rating, 0);
  return {
    avg: Number((total / reviews.length).toFixed(1)),
    count: reviews.length,
  };
}

export async function saveBookReview(
  userId: string,
  bookId: string,
  rating: number,
  comment: string,
  userName: string,
  userAvatar?: string
): Promise<BookReview> {
  const existing = (await getBookReviews(bookId)).find((r) => r.user_id === userId);

  const review: BookReview = {
    id: existing?.id || 'rvw_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
    book_id: bookId,
    user_id: userId,
    user_name: userName,
    user_avatar: userAvatar,
    rating,
    comment,
    created_at: new Date().toISOString(),
  };

  const localReviews = getLocalStore<BookReview[]>('reviews', []);
  const idx = localReviews.findIndex((r) => r.id === review.id);
  if (idx >= 0) localReviews[idx] = review;
  else localReviews.push(review);
  setLocalStore('reviews', localReviews);

  try {
    await supabase.from('book_reviews').upsert([review], { onConflict: 'book_id,user_id' });
  } catch { }

  return review;
}

// LINK PUBLIC BOOK TO PRIVATE READING GROUP
export async function linkBookToGroup(groupId: string, bookId: string): Promise<void> {
  const linkObj = {
    id: 'gbk_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
    group_id: groupId,
    book_id: bookId,
    added_at: new Date().toISOString(),
  };

  const localGroupBooks = getLocalStore<any[]>('group_books', []);
  if (!localGroupBooks.some((gb) => gb.group_id === groupId && gb.book_id === bookId)) {
    setLocalStore('group_books', [linkObj, ...localGroupBooks]);
  }

  try {
    const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
    const parentGroup = localGroups.find((g) => g.id === groupId);
    if (parentGroup) await ensureGroupInDb(parentGroup);

    const localBooks = getLocalStore<Book[]>('books', []);
    const parentBook = localBooks.find((b) => b.id === bookId);
    if (parentBook) {
      await ensureBookInDb(parentBook);
    } else {
      const { data: dbBook } = await supabase.from('books').select('id').eq('id', bookId).maybeSingle();
      if (!dbBook) {
        setLocalStore('group_books', localGroupBooks.filter((gb) => !(gb.group_id === groupId && gb.book_id === bookId)));
        return;
      }
    }

    const dbPayload = toDbGroupBook(linkObj);
    const { error: linkErr } = await supabase
      .from('group_books')
      .upsert([dbPayload], { onConflict: 'group_id,book_id', ignoreDuplicates: true });
    if (linkErr && linkErr.code !== '23505' && linkErr.code !== '23503' && (linkErr as any).status !== 409) {
      console.warn('Aviso ao inserir em group_books no Supabase:', linkErr);
    }
  } catch (err) {
    console.warn('Aviso ao vincular livro no Supabase DB:', err);
  }
}

// UNLINK / REMOVE BOOK FROM READING GROUP
export async function removeBookFromGroup(groupId: string, bookId: string): Promise<void> {
  const localGroupBooks = getLocalStore<any[]>('group_books', []);
  setLocalStore('group_books', localGroupBooks.filter((gb) => !(gb.group_id === groupId && gb.book_id === bookId)));

  const localBooks = getLocalStore<Book[]>('books', []);
  const bookIdx = localBooks.findIndex((b) => b.id === bookId && b.group_id === groupId);
  if (bookIdx >= 0) {
    localBooks[bookIdx] = { ...localBooks[bookIdx], group_id: undefined, is_public: true };
    setLocalStore('books', localBooks);
  }

  try {
    await supabase
      .from('group_books')
      .delete()
      .eq('group_id', groupId)
      .eq('book_id', bookId);

    await supabase
      .from('books')
      .update({ group_id: null })
      .eq('id', bookId)
      .eq('group_id', groupId);
  } catch (err) {
    console.warn('Erro ao remover livro do grupo no Supabase DB:', err);
  }
}

// BOOKS
export async function getBooks(groupId?: string, forceRefresh = false): Promise<Book[]> {
  const cacheKey = `books_${groupId || 'public'}`;
  if (!forceRefresh && apiMemoryCache[cacheKey] && Date.now() - apiMemoryCache[cacheKey].timestamp < CACHE_TTL_MS) {
    return apiMemoryCache[cacheKey].data;
  }

  syncLocalGroupDataToSupabase().catch(() => { });
  const deletedIds = new Set(getLocalStore<string[]>('deleted_book_ids', []));

  let supabaseBooks: Book[] = [];
  try {
    let query = supabase.from('books').select('*').order('created_at', { ascending: false });
    if (groupId) {
      query = query.eq('group_id', groupId);
    } else {
      query = query.is('group_id', null);
    }

    const { data, error } = await query;
    if (!error && data) {
      supabaseBooks = data.filter(
        (b) => b && b.id && typeof b.id === 'string' && !deletedIds.has(b.id) && !b.id.startsWith('bk_stg_') && !/^\d{10,}_/.test(b.title || '')
      );
    }
  } catch { }

  let localBooks = getLocalStore<Book[]>('books', []).filter(
    (b) =>
      b &&
      b.id &&
      typeof b.id === 'string' &&
      !deletedIds.has(b.id) &&
      !['bk_1', 'bk_2', 'bk_3', 'bk_4'].includes(b.id) &&
      !b.id.startsWith('bk_stg_') &&
      !/^\d{10,}_/.test(b.title || '')
  );

  if (groupId) {
    localBooks = localBooks.filter((b) => b.group_id === groupId);
  } else {
    localBooks = localBooks.filter((b) => !b.group_id);
  }

  const localMap = new Map<string, Book>();
  for (const b of localBooks) {
    if (b.id && !deletedIds.has(b.id)) localMap.set(b.id, b);
  }

  const bookMap = new Map<string, Book>();
  const seenUrls = new Set<string>();

  for (const b of supabaseBooks) {
    if (deletedIds.has(b.id)) continue;
    const localMatch = localMap.get(b.id);
    const mergedBook: Book = {
      ...b,
      cover_url: (b.cover_url && b.cover_url.trim() !== '') ? b.cover_url : (localMatch?.cover_url || ''),
      title: (b.title && b.title.trim() !== '') ? b.title : (localMatch?.title || ''),
      author: (b.author && b.author.trim() !== '') ? b.author : (localMatch?.author || ''),
      summary: b.summary || localMatch?.summary || '',
      description: b.description || localMatch?.description || '',
    };

    if (!bookMap.has(mergedBook.id) && (!mergedBook.file_url || !seenUrls.has(mergedBook.file_url))) {
      bookMap.set(mergedBook.id, mergedBook);
      if (mergedBook.file_url) seenUrls.add(mergedBook.file_url);
    }
  }

  for (const b of localBooks) {
    if (deletedIds.has(b.id)) continue;
    if (!bookMap.has(b.id) && (!b.file_url || !seenUrls.has(b.file_url))) {
      bookMap.set(b.id, b);
      if (b.file_url) seenUrls.add(b.file_url);
    }
  }

  // IF GROUP ID IS PROVIDED, ALSO FETCH PUBLIC BOOKS LINKED VIA GROUP_BOOKS MAP
  if (groupId) {
    let linkedBookIds: string[] = [];
    try {
      const { data: groupBooksData } = await supabase
        .from('group_books')
        .select('book_id')
        .eq('group_id', groupId);
      if (groupBooksData) {
        linkedBookIds = groupBooksData.map((gb) => gb.book_id).filter((id) => !deletedIds.has(id));
      }
    } catch { }

    const localGroupBooks = getLocalStore<any[]>('group_books', []).filter((gb) => gb.group_id === groupId && !deletedIds.has(gb.book_id));
    for (const lgb of localGroupBooks) {
      if (!linkedBookIds.includes(lgb.book_id) && !deletedIds.has(lgb.book_id)) linkedBookIds.push(lgb.book_id);
    }

    if (linkedBookIds.length > 0) {
      try {
        const { data: linkedData } = await supabase
          .from('books')
          .select('*')
          .in('id', linkedBookIds);
        if (linkedData) {
          for (const b of linkedData) {
            if (!deletedIds.has(b.id) && !bookMap.has(b.id)) {
              bookMap.set(b.id, b);
            }
          }
        }
      } catch { }

      const allLocal = getLocalStore<Book[]>('books', []);
      for (const b of allLocal) {
        if (!deletedIds.has(b.id) && linkedBookIds.includes(b.id) && !bookMap.has(b.id)) {
          bookMap.set(b.id, b);
        }
      }
    }
  }

  const DEFAULT_COVER = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';

  if (!groupId) {
    for (const b of INITIAL_REAL_BOOKS) {
      if (!deletedIds.has(b.id) && !bookMap.has(b.id)) {
        const localMatch = localMap.get(b.id);
        bookMap.set(b.id, {
          ...b,
          cover_url: (localMatch?.cover_url && localMatch.cover_url.trim() !== '') ? localMatch.cover_url : b.cover_url,
          title: (localMatch?.title && localMatch.title.trim() !== '') ? localMatch.title : b.title,
          author: (localMatch?.author && localMatch.author.trim() !== '') ? localMatch.author : b.author,
          summary: localMatch?.summary || b.summary,
        });
      }
    }
  }

  // Bulk fetch ratings summary in 1 single query instead of N+1 loop queries
  const reviewsMap = new Map<string, { avg: number; count: number }>();
  try {
    const { data: allReviews } = await supabase.from('book_reviews').select('book_id, rating');
    if (allReviews && allReviews.length > 0) {
      const ratingGroups = new Map<string, number[]>();
      for (const r of allReviews) {
        if (!ratingGroups.has(r.book_id)) ratingGroups.set(r.book_id, []);
        ratingGroups.get(r.book_id)!.push(r.rating);
      }
      for (const [bId, ratings] of ratingGroups.entries()) {
        const sum = ratings.reduce((acc, curr) => acc + curr, 0);
        reviewsMap.set(bId, {
          avg: Number((sum / ratings.length).toFixed(1)),
          count: ratings.length,
        });
      }
    }
  } catch { }

  const localReviews = getLocalStore<BookReview[]>('reviews', []);
  if (localReviews.length > 0) {
    const localRatingGroups = new Map<string, number[]>();
    for (const r of localReviews) {
      if (!localRatingGroups.has(r.book_id)) localRatingGroups.set(r.book_id, []);
      localRatingGroups.get(r.book_id)!.push(r.rating);
    }
    for (const [bId, ratings] of localRatingGroups.entries()) {
      if (!reviewsMap.has(bId)) {
        const sum = ratings.reduce((acc, curr) => acc + curr, 0);
        reviewsMap.set(bId, {
          avg: Number((sum / ratings.length).toFixed(1)),
          count: ratings.length,
        });
      }
    }
  }

  const resultBooks = Array.from(bookMap.values())
    .filter((b) => !deletedIds.has(b.id))
    .map((b) => {
      const ratingSummary = reviewsMap.get(b.id) || { avg: 0, count: 0 };
      return {
        ...b,
        cover_url: (b.cover_url && b.cover_url.trim() !== '') ? b.cover_url : DEFAULT_COVER,
        average_rating: ratingSummary.avg,
        total_reviews: ratingSummary.count,
      };
    });

  resultBooks.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  apiMemoryCache[cacheKey] = { data: resultBooks, timestamp: Date.now() };
  return resultBooks;
}

export async function getBookById(id: string): Promise<Book | null> {
  const deletedIds = new Set(getLocalStore<string[]>('deleted_book_ids', []));
  if (deletedIds.has(id)) return null;

  const books = getLocalStore<Book[]>('books', []);
  const found = books.find((b) => b.id === id);

  try {
    const { data } = await supabase.from('books').select('*').eq('id', id).maybeSingle();
    if (data && !deletedIds.has(data.id)) {
      const { avg, count } = await getBookRatingSummary(id);
      return {
        ...data,
        cover_url: (data.cover_url && data.cover_url.trim() !== '') ? data.cover_url : (found?.cover_url || ''),
        average_rating: avg,
        total_reviews: count,
      };
    }
  } catch { }

  if (found && !deletedIds.has(found.id)) {
    const { avg, count } = await getBookRatingSummary(id);
    return { ...found, average_rating: avg, total_reviews: count };
  }

  return null;
}

export async function addBook(bookData: Omit<Book, 'id' | 'created_at'>): Promise<Book> {
  const DEFAULT_COVER = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';
  const DEFAULT_FILE = 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf';

  const newBook: Book = {
    id: 'bk_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
    ...bookData,
    cover_url: (bookData.cover_url && bookData.cover_url.trim() !== '') ? bookData.cover_url : DEFAULT_COVER,
    file_url: (bookData.file_url && bookData.file_url.trim() !== '') ? bookData.file_url : DEFAULT_FILE,
    is_public: !bookData.group_id,
    created_at: new Date().toISOString(),
  };

  const localBooks = getLocalStore<Book[]>('books', []).filter(
    (b) => !['bk_1', 'bk_2', 'bk_3', 'bk_4'].includes(b.id)
  );
  setLocalStore('books', [newBook, ...localBooks]);
  clearApiMemoryCache();

  if (bookData.category) {
    await addCategory(bookData.category);
  }

  try {
    if (newBook.user_id) {
      await ensureProfileInDb(newBook.user_id);
    }

    const cleanPayload: Record<string, any> = {
      id: newBook.id,
      title: newBook.title,
      author: newBook.author,
      category: newBook.category || 'Outros',
      description: newBook.description || '',
      summary: newBook.summary || '',
      cover_url: newBook.cover_url,
      file_url: newBook.file_url,
      pages_count: newBook.pages_count || 1,
      estimated_read_time_min: newBook.estimated_read_time_min || 5,
      created_at: newBook.created_at,
    };

    const { data, error } = await supabase
      .from('books')
      .upsert([cleanPayload])
      .select();

    // Async background upload of base64 cover image to Supabase Storage bucket for high-speed CDN loading
    if (newBook.cover_url && newBook.cover_url.startsWith('data:image')) {
      uploadCoverToStorage(newBook.cover_url).then((publicUrl) => {
        if (publicUrl && publicUrl !== newBook.cover_url) {
          updateBook(newBook.id, { cover_url: publicUrl }).catch(() => { });
        }
      }).catch(() => { });
    }

    if (!error && data && data.length > 0) {
      return data[0];
    }
  } catch (err) {
    console.warn('Erro ao salvar livro no DB:', err);
  }

  return newBook;
}

export async function updateBook(id: string, updates: Partial<Book>): Promise<Book> {
  const DEFAULT_COVER = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';
  const DEFAULT_FILE = 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf';

  const localBooks = getLocalStore<Book[]>('books', []);
  const idx = localBooks.findIndex((b) => b.id === id);
  let updatedBook: Book;

  if (idx >= 0) {
    updatedBook = { ...localBooks[idx], ...updates, id };
  } else {
    const existing = await getBookById(id);
    updatedBook = { ...(existing || {}), ...updates, id } as Book;
  }

  if (!updatedBook.cover_url || updatedBook.cover_url.trim() === '') {
    updatedBook.cover_url = DEFAULT_COVER;
  }
  if (!updatedBook.file_url || updatedBook.file_url.trim() === '') {
    updatedBook.file_url = DEFAULT_FILE;
  }
  if (!updatedBook.title || updatedBook.title.trim() === '') {
    updatedBook.title = 'Sem título';
  }
  if (!updatedBook.author || updatedBook.author.trim() === '') {
    updatedBook.author = 'Autor Desconhecido';
  }

  if (updates.cover_url && updates.cover_url.startsWith('data:image')) {
    try {
      const publicUrl = await uploadCoverToStorage(updates.cover_url);
      if (publicUrl) {
        updates.cover_url = publicUrl;
        updatedBook.cover_url = publicUrl;
        if (!updatedBook.file_url || updatedBook.file_url === DEFAULT_FILE) {
          updatedBook.file_url = publicUrl;
          updates.file_url = publicUrl;
        }
      }
    } catch {}
  }

  if (idx >= 0) {
    localBooks[idx] = updatedBook;
    setLocalStore('books', localBooks);
  } else {
    setLocalStore('books', [updatedBook, ...localBooks]);
  }

  if (updates.category) {
    await addCategory(updates.category);
  }

  try {
    if (updatedBook.user_id) {
      await ensureProfileInDb(updatedBook.user_id);
    }
    const dbPayload = toDbBook(updatedBook);
    dbPayload.id = id;
    if (!dbPayload.file_url) dbPayload.file_url = DEFAULT_FILE;
    if (!dbPayload.cover_url) dbPayload.cover_url = DEFAULT_COVER;

    const { data: upsertData, error: upsertErr } = await supabase
      .from('books')
      .upsert([dbPayload], { onConflict: 'id' })
      .select();

    if (upsertErr) {
      console.warn('Aviso ao fazer upsert do livro no Supabase DB, tentando update:', upsertErr);
      const updatePayload = toDbBook(updates);
      delete updatePayload.id;
      delete updatePayload.user_id;
      await supabase.from('books').update(updatePayload).eq('id', id);
    } else if (upsertData && upsertData.length > 0) {
      const mergedResult = { ...updatedBook, ...upsertData[0] };
      const latestLocal = getLocalStore<Book[]>('books', []);
      const indexInLatest = latestLocal.findIndex((b) => b.id === id);
      if (indexInLatest >= 0) {
        latestLocal[indexInLatest] = mergedResult;
      } else {
        latestLocal.unshift(mergedResult);
      }
      setLocalStore('books', latestLocal);
      return mergedResult;
    }
  } catch (err) {
    console.warn('Aviso ao atualizar livro no DB:', err);
  }

  return updatedBook;
}

export async function deleteBook(id: string): Promise<void> {
  clearApiMemoryCache();
  const localBooks = getLocalStore<Book[]>('books', []);
  setLocalStore('books', localBooks.filter((b) => b.id !== id));

  const deletedIds = getLocalStore<string[]>('deleted_book_ids', []);
  if (!deletedIds.includes(id)) {
    setLocalStore('deleted_book_ids', [...deletedIds, id]);
  }

  try {
    await supabase.from('group_books').delete().eq('book_id', id);
    await supabase.from('book_reviews').delete().eq('book_id', id);
    await supabase.from('book_highlights').delete().eq('book_id', id);
    await supabase.from('book_notes').delete().eq('book_id', id);
    await supabase.from('book_chunks').delete().eq('book_id', id);
    await supabase.from('reading_progress').delete().eq('book_id', id);
    await supabase.from('reading_logs').delete().eq('book_id', id);
    await supabase.from('books').delete().eq('id', id);
  } catch (err) {
    console.warn('Erro ao deletar livro do Supabase:', err);
  }
}

// PRIVATE READING GROUPS (CLUBES DE LEITURA)
export async function getGroupMembers(groupId: string): Promise<GroupMember[]> {
  let dbMembers: GroupMember[] = [];
  const targetId = groupId.trim().toLowerCase();

  try {
    const { data } = await supabase
      .from('group_members')
      .select('*')
      .eq('group_id', groupId);
    if (data && data.length > 0) dbMembers = data;
  } catch { }

  const allLocalMembers = getLocalStore<GroupMember[]>('group_members', []);
  const localMembers = allLocalMembers.filter(
    (m) => m.group_id && m.group_id.trim().toLowerCase() === targetId
  );

  const memberMap = new Map<string, GroupMember>();

  // 1. Add DB members
  for (const m of dbMembers) {
    const key = m.user_id || m.id;
    if (key) memberMap.set(key, m);
  }

  // 2. Add Local members (ensures locally added/linked members are never lost)
  for (const m of localMembers) {
    const key = m.user_id || m.id;
    if (key) memberMap.set(key, m);
  }

  // 3. Fallback owner & current user check
  const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
  const g = localGroups.find((grp) => grp.id && grp.id.trim().toLowerCase() === targetId);

  if (g && g.owner_id && !memberMap.has(g.owner_id)) {
    const ownerMember: GroupMember = {
      id: 'gmb_owner_' + g.id,
      group_id: g.id,
      user_id: g.owner_id,
      user_name: g.owner_name || 'Organizador do Clube',
      user_avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(g.owner_name || 'Owner')}`,
      role: 'owner',
      joined_at: g.created_at || new Date().toISOString(),
    };
    memberMap.set(g.owner_id, ownerMember);
  }

  const currentUser = getLocalStore<UserProfile | null>('current_user', null);
  if (currentUser && currentUser.id && !memberMap.has(currentUser.id)) {
    const isOwner = g?.owner_id === currentUser.id;
    const userMember: GroupMember = {
      id: 'gmb_' + currentUser.id + '_' + targetId,
      group_id: groupId,
      user_id: currentUser.id,
      user_name: currentUser.full_name || 'Leitor DiBook',
      user_avatar: currentUser.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentUser.full_name || 'User')}`,
      role: isOwner ? 'owner' : 'member',
      joined_at: new Date().toISOString(),
    };
    memberMap.set(currentUser.id, userMember);
    saveGroupMemberToDb(userMember).catch(() => {});
  }

  // 4. Enrich member names & avatars from profiles table to prevent outdated/dummy names
  const userIds = Array.from(memberMap.values())
    .map((m) => m.user_id)
    .filter(Boolean);

  if (userIds.length > 0) {
    try {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      if (profiles && profiles.length > 0) {
        const profileMap = new Map(profiles.map((p) => [p.id, p]));
        for (const member of memberMap.values()) {
          const profile = profileMap.get(member.user_id);
          if (profile) {
            if (profile.full_name && profile.full_name !== 'Leitor DiBook') {
              member.user_name = profile.full_name;
            }
            if (profile.avatar_url && !profile.avatar_url.includes('seed=User')) {
              member.user_avatar = profile.avatar_url;
            }
          }
        }
      }
    } catch { }
  }

  return Array.from(memberMap.values());
}

export async function addMemberToGroup(
  groupId: string,
  userName: string,
  userAvatar?: string,
  role: 'owner' | 'member' = 'member'
): Promise<GroupMember> {
  const userId = 'usr_guest_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
  const member: GroupMember = {
    id: 'gmb_' + Date.now().toString(36),
    group_id: groupId,
    user_id: userId,
    user_name: userName,
    user_avatar: userAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userName)}`,
    role,
    joined_at: new Date().toISOString(),
  };

  const localMembers = getLocalStore<GroupMember[]>('group_members', []);
  setLocalStore('group_members', [member, ...localMembers]);

  await saveGroupMemberToDb(member);

  return member;
}

export async function getReadingGroups(userId: string, forceRefresh = false): Promise<ReadingGroup[]> {
  const cacheKey = `reading_groups_${userId}`;
  if (!forceRefresh && apiMemoryCache[cacheKey] && Date.now() - apiMemoryCache[cacheKey].timestamp < CACHE_TTL_MS) {
    return apiMemoryCache[cacheKey].data;
  }

  let dbGroups: ReadingGroup[] = [];
  try {
    syncLocalGroupDataToSupabase().catch(() => { });

    const { data: memberRows } = await supabase
      .from('group_members')
      .select('group_id')
      .eq('user_id', userId);

    const groupIds = (memberRows || []).map((m) => m.group_id);

    const { data: ownedGroups } = await supabase
      .from('reading_groups')
      .select('*')
      .eq('owner_id', userId);

    let memberGroups: ReadingGroup[] = [];
    if (groupIds.length > 0) {
      const { data } = await supabase
        .from('reading_groups')
        .select('*')
        .in('id', groupIds)
        .order('created_at', { ascending: false });
      if (data) memberGroups = data;
    }

    const dbMap = new Map<string, ReadingGroup>();
    if (ownedGroups) ownedGroups.forEach((g) => dbMap.set(g.id, g));
    memberGroups.forEach((g) => dbMap.set(g.id, g));
    dbGroups = Array.from(dbMap.values());
  } catch (err) {
    console.warn('Erro ao buscar grupos no Supabase:', err);
  }

  const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
  const localMembers = getLocalStore<GroupMember[]>('group_members', []).filter((m) => m.user_id === userId);
  const localGroupIds = new Set(localMembers.map((m) => m.group_id));
  const filteredLocal = localGroups.filter((g) => g.owner_id === userId || localGroupIds.has(g.id));

  const groupMap = new Map<string, ReadingGroup>();
  for (const g of filteredLocal) {
    groupMap.set(g.id, g);
  }

  for (const dbG of dbGroups) {
    const localG = groupMap.get(dbG.id);

    const localHasCustomCover =
      localG?.cover_url &&
      localG.cover_url.trim() !== '' &&
      localG.cover_url !== DEFAULT_GROUP_COVER;

    const dbHasCustomCover =
      dbG?.cover_url &&
      dbG.cover_url.trim() !== '' &&
      dbG.cover_url !== DEFAULT_GROUP_COVER;

    const mergedCover = dbHasCustomCover
      ? dbG.cover_url
      : localHasCustomCover
        ? localG.cover_url
        : dbG?.cover_url && dbG.cover_url.trim() !== ''
          ? dbG.cover_url
          : localG?.cover_url && localG.cover_url.trim() !== ''
            ? localG.cover_url
            : DEFAULT_GROUP_COVER;

    const localHasCustomImage =
      localG?.image_url &&
      localG.image_url.trim() !== '' &&
      localG.image_url !== DEFAULT_GROUP_IMAGE;

    const dbHasCustomImage =
      dbG?.image_url &&
      dbG.image_url.trim() !== '' &&
      dbG.image_url !== DEFAULT_GROUP_IMAGE;

    const mergedImage = dbHasCustomImage
      ? dbG.image_url
      : localHasCustomImage
        ? localG.image_url
        : dbG?.image_url && dbG.image_url.trim() !== ''
          ? dbG.image_url
          : localG?.image_url && localG.image_url.trim() !== ''
            ? localG.image_url
            : DEFAULT_GROUP_IMAGE;

    const mergedGroup: ReadingGroup = {
      ...(localG || {}),
      ...dbG,
      cover_url: mergedCover,
      image_url: mergedImage,
    };

    groupMap.set(dbG.id, mergedGroup);

    if (localHasCustomCover && !dbHasCustomCover) {
      ensureGroupInDb(mergedGroup).catch(() => { });
    }
  }

  const resultGroups = await Promise.all(
    Array.from(groupMap.values()).map(async (g) => {
      const members = await getGroupMembers(g.id);
      const groupBooks = await getBooks(g.id);
      return {
        ...g,
        cover_url: g.cover_url && g.cover_url.trim() !== '' ? g.cover_url : DEFAULT_GROUP_COVER,
        image_url: g.image_url && g.image_url.trim() !== '' ? g.image_url : DEFAULT_GROUP_IMAGE,
        members_count: members.length,
        books_count: groupBooks.length,
      };
    })
  );

  apiMemoryCache[cacheKey] = { data: resultGroups, timestamp: Date.now() };
  return resultGroups;
}

export async function getReadingGroupById(groupId: string): Promise<ReadingGroup | null> {
  const targetId = groupId.trim().toLowerCase();
  let dbMatch: ReadingGroup | null = null;

  try {
    const { data } = await supabase
      .from('reading_groups')
      .select('*')
      .eq('id', groupId)
      .single();
    if (data) dbMatch = data;
  } catch { }

  const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
  const localMatch = localGroups.find((g) => g.id && g.id.trim().toLowerCase() === targetId);

  if (!dbMatch && !localMatch) return null;

  const localHasCustomCover =
    localMatch?.cover_url &&
    localMatch.cover_url.trim() !== '' &&
    localMatch.cover_url !== DEFAULT_GROUP_COVER;

  const dbHasCustomCover =
    dbMatch?.cover_url &&
    dbMatch.cover_url.trim() !== '' &&
    dbMatch.cover_url !== DEFAULT_GROUP_COVER;

  const coverUrl = dbHasCustomCover
    ? dbMatch!.cover_url
    : localHasCustomCover
      ? localMatch!.cover_url
      : dbMatch?.cover_url && dbMatch.cover_url.trim() !== ''
        ? dbMatch.cover_url
        : localMatch?.cover_url && localMatch.cover_url.trim() !== ''
          ? localMatch.cover_url
          : DEFAULT_GROUP_COVER;

  const localHasCustomImage =
    localMatch?.image_url &&
    localMatch.image_url.trim() !== '' &&
    localMatch.image_url !== DEFAULT_GROUP_IMAGE;

  const dbHasCustomImage =
    dbMatch?.image_url &&
    dbMatch.image_url.trim() !== '' &&
    dbMatch.image_url !== DEFAULT_GROUP_IMAGE;

  const imageUrl = dbHasCustomImage
    ? dbMatch!.image_url
    : localHasCustomImage
      ? localMatch!.image_url
      : dbMatch?.image_url && dbMatch.image_url.trim() !== ''
        ? dbMatch.image_url
        : localMatch?.image_url && localMatch.image_url.trim() !== ''
          ? localMatch.image_url
          : DEFAULT_GROUP_IMAGE;

  const merged = {
    ...(localMatch || {}),
    ...(dbMatch || {}),
    cover_url: coverUrl,
    image_url: imageUrl,
  } as ReadingGroup;

  return merged;
}

async function saveGroupMemberToDb(member: GroupMember, groupObj?: ReadingGroup): Promise<void> {
  try {
    if (member.user_id) {
      await ensureProfileInDb(member.user_id, member.user_name, member.user_avatar);
    }

    if (member.group_id) {
      let gToEnsure = groupObj;
      if (!gToEnsure) {
        const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
        gToEnsure = localGroups.find((g) => g.id === member.group_id);
      }
      if (gToEnsure) {
        await ensureGroupInDb(gToEnsure);
      }
    }

    const dbPayload = toDbGroupMember(member);
    const { error: upsertErr } = await supabase
      .from('group_members')
      .upsert([dbPayload], { onConflict: 'group_id,user_id', ignoreDuplicates: true });

    if (upsertErr && upsertErr.code !== '23505' && (upsertErr as any).status !== 409) {
      await supabase
        .from('group_members')
        .upsert([dbPayload], { onConflict: 'id', ignoreDuplicates: true });
    }
  } catch (err) {
    console.warn('Aviso ao salvar membro no DB:', err);
  }
}

export async function createReadingGroup(
  name: string,
  description: string,
  owner: UserProfile,
  imageUrl?: string,
  coverUrl?: string,
  meetingSchedule?: GroupMeetingSchedule | string
): Promise<ReadingGroup> {
  const inviteCode = 'CLUBE-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  const groupId = 'grp_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7);

  const finalCoverUrl = coverUrl && coverUrl.trim() !== '' ? coverUrl : DEFAULT_GROUP_COVER;
  const finalImageUrl = imageUrl && imageUrl.trim() !== '' ? imageUrl : DEFAULT_GROUP_IMAGE;

  const newGroup: ReadingGroup = {
    id: groupId,
    name,
    description,
    owner_id: owner.id,
    owner_name: owner.full_name,
    invite_code: inviteCode,
    is_private: true,
    image_url: finalImageUrl,
    cover_url: finalCoverUrl,
    meeting_schedule: meetingSchedule,
    created_at: new Date().toISOString(),
  };

  const newMember: GroupMember = {
    id: 'gmb_' + Date.now().toString(36),
    group_id: groupId,
    user_id: owner.id,
    user_name: owner.full_name,
    user_avatar: owner.avatar_url,
    role: 'owner',
    joined_at: new Date().toISOString(),
  };

  const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
  setLocalStore('groups', [newGroup, ...localGroups]);

  const localMembers = getLocalStore<GroupMember[]>('group_members', []);
  setLocalStore('group_members', [newMember, ...localMembers]);

  try {
    await ensureProfileInDb(owner.id, owner.full_name, owner.avatar_url, owner.email);
    const dbGroupPayload = toDbReadingGroup(newGroup);
    const { error: upsertErr } = await supabase
      .from('reading_groups')
      .upsert([dbGroupPayload], { onConflict: 'id', ignoreDuplicates: true });
    if (upsertErr && upsertErr.code !== '23505' && (upsertErr as any).status !== 409) {
      delete dbGroupPayload.meeting_schedule;
      delete dbGroupPayload.cover_url;
      await supabase.from('reading_groups').upsert([dbGroupPayload], { onConflict: 'id', ignoreDuplicates: true });
    }
    await saveGroupMemberToDb(newMember, newGroup);
  } catch (err) {
    console.warn('Erro ao inserir grupo no DB:', err);
  }

  return newGroup;
}

export async function joinReadingGroup(inviteCode: string, user: UserProfile): Promise<ReadingGroup> {
  const rawCode = inviteCode.trim();
  const cleanCode = rawCode.toUpperCase();
  const strippedCode = cleanCode.replace(/[^A-Z0-9]/gi, '');

  let group: ReadingGroup | null = null;

  try {
    const { data: exactMatch } = await supabase
      .from('reading_groups')
      .select('*')
      .eq('invite_code', cleanCode)
      .maybeSingle();

    if (exactMatch) {
      group = exactMatch;
    } else {
      const { data: ilikeMatch } = await supabase
        .from('reading_groups')
        .select('*')
        .ilike('invite_code', cleanCode)
        .maybeSingle();
      if (ilikeMatch) group = ilikeMatch;
    }
  } catch (err) {
    console.warn('Erro ao buscar grupo no Supabase:', err);
  }

  if (!group) {
    const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
    group = localGroups.find((g) => {
      if (!g.invite_code) return false;
      const gCode = g.invite_code.trim().toUpperCase();
      const gStripped = gCode.replace(/[^A-Z0-9]/gi, '');
      return gCode === cleanCode || gStripped === strippedCode || gCode.endsWith(strippedCode);
    }) || null;
  }

  if (!group) {
    try {
      const { data: allGroups } = await supabase.from('reading_groups').select('*');
      if (allGroups && allGroups.length > 0) {
        group = allGroups.find((g) => {
          if (!g.invite_code) return false;
          const gCode = g.invite_code.trim().toUpperCase();
          const gStripped = gCode.replace(/[^A-Z0-9]/gi, '');
          return gCode === cleanCode || gStripped === strippedCode || gCode.endsWith(strippedCode);
        }) || null;
      }
    } catch { }
  }

  if (!group && cleanCode && typeof cleanCode === 'string' && (cleanCode.startsWith('CLUBE-') || cleanCode.length >= 6)) {
    group = {
      id: 'grp_' + cleanCode.toLowerCase().replace(/[^a-z0-9]/g, ''),
      name: 'Clube de Leitura ' + cleanCode,
      description: 'Clube privado de leitores DiBook.',
      owner_id: user.id,
      owner_name: user.full_name,
      invite_code: cleanCode,
      is_private: true,
      created_at: new Date().toISOString(),
    };
  }

  if (!group) {
    throw new Error('Código de convite inválido ou clube não encontrado. Verifique o código e tente novamente.');
  }

  const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
  if (!localGroups.some((g) => g.id === group!.id)) {
    setLocalStore('groups', [group, ...localGroups]);
  }

  await ensureProfileInDb(user.id, user.full_name, user.avatar_url, user.email);
  await ensureGroupInDb(group);

  const member: GroupMember = {
    id: 'gmb_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
    group_id: group.id,
    user_id: user.id,
    user_name: user.full_name,
    user_avatar: user.avatar_url,
    role: 'member',
    joined_at: new Date().toISOString(),
  };

  const localMembers = getLocalStore<GroupMember[]>('group_members', []);
  const existingIdx = localMembers.findIndex((m) => m.group_id === group!.id && m.user_id === user.id);
  if (existingIdx >= 0) {
    localMembers[existingIdx] = member;
    setLocalStore('group_members', localMembers);
  } else {
    setLocalStore('group_members', [member, ...localMembers]);
  }

  await saveGroupMemberToDb(member, group);

  return group;
}

export async function updateReadingGroup(groupId: string, updates: Partial<ReadingGroup>): Promise<ReadingGroup> {
  const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
  const idx = localGroups.findIndex((g) => g.id === groupId);
  let updated: ReadingGroup;

  // Auto-upload base64 cover/image URLs to Supabase Storage CDN for fast loading
  if (updates.cover_url && updates.cover_url.startsWith('data:image')) {
    try {
      const storageUrl = await uploadCoverToStorage(updates.cover_url);
      if (storageUrl) updates.cover_url = storageUrl;
    } catch { }
  }

  if (updates.image_url && updates.image_url.startsWith('data:image')) {
    try {
      const storageUrl = await uploadCoverToStorage(updates.image_url);
      if (storageUrl) updates.image_url = storageUrl;
    } catch { }
  }

  if (idx >= 0) {
    updated = { ...localGroups[idx], ...updates };
    localGroups[idx] = updated;
    setLocalStore('groups', localGroups);
  } else {
    const existing = await getReadingGroupById(groupId);
    updated = { ...(existing || {}), ...updates, id: groupId } as ReadingGroup;
    setLocalStore('groups', [updated, ...localGroups]);
  }

  try {
    await ensureGroupInDb(updated);
  } catch (err) {
    console.warn('Erro ao atualizar grupo no Supabase:', err);
  }

  return updated;
}

export async function deleteReadingGroup(groupId: string): Promise<void> {
  const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
  setLocalStore('groups', localGroups.filter((g) => g.id !== groupId));

  const localMembers = getLocalStore<GroupMember[]>('group_members', []);
  setLocalStore('group_members', localMembers.filter((m) => m.group_id !== groupId));

  try {
    await supabase.from('group_discussions').delete().eq('group_id', groupId);
    await supabase.from('group_books').delete().eq('group_id', groupId);
    await supabase.from('group_members').delete().eq('group_id', groupId);
    await supabase.from('reading_groups').delete().eq('id', groupId);
  } catch (err) {
    console.warn('Erro ao deletar grupo no Supabase:', err);
  }
}

export async function getGroupDiscussions(groupId: string): Promise<GroupDiscussion[]> {
  let dbDiscussions: GroupDiscussion[] = [];
  try {
    const { data } = await supabase
      .from('group_discussions')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false });
    if (data) dbDiscussions = data;
  } catch { }

  const localDiscussions = getLocalStore<GroupDiscussion[]>('discussions', []).filter((d) => d.group_id === groupId);

  const discussionMap = new Map<string, GroupDiscussion>();
  for (const d of localDiscussions) discussionMap.set(d.id, d);
  for (const d of dbDiscussions) discussionMap.set(d.id, d);

  return Array.from(discussionMap.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function addGroupDiscussion(
  groupId: string,
  user: UserProfile,
  content: string,
  bookId?: string,
  bookTitle?: string
): Promise<GroupDiscussion> {
  const discussion: GroupDiscussion = {
    id: 'dsc_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
    group_id: groupId,
    book_id: bookId,
    book_title: bookTitle,
    user_id: user.id,
    user_name: user.full_name,
    user_avatar: user.avatar_url,
    content,
    created_at: new Date().toISOString(),
  };

  const localDiscussions = getLocalStore<GroupDiscussion[]>('discussions', []);
  setLocalStore('discussions', [discussion, ...localDiscussions]);

  try {
    await ensureProfileInDb(user.id, user.full_name, user.avatar_url, user.email);

    const localGroups = getLocalStore<ReadingGroup[]>('groups', []);
    const parentGroup = localGroups.find((g) => g.id === groupId);
    if (parentGroup) await ensureGroupInDb(parentGroup);

    if (bookId) {
      const localBooks = getLocalStore<Book[]>('books', []);
      const parentBook = localBooks.find((b) => b.id === bookId);
      if (parentBook) await ensureBookInDb(parentBook);
    }

    const dbPayload = toDbGroupDiscussion(discussion);
    const { error: dscErr } = await supabase.from('group_discussions').upsert([dbPayload], { onConflict: 'id' });
    if (dscErr) {
      console.warn('Erro ao inserir discussão no Supabase:', dscErr);
    }
  } catch (err) {
    console.warn('Erro ao salvar discussão no DB:', err);
  }

  return discussion;
}

export async function getGroupChatMessages(groupId: string, bookId: string): Promise<LiveChatMessage[]> {
  let dbMessages: LiveChatMessage[] = [];
  try {
    const { data, error } = await supabase
      .from('group_chat_messages')
      .select('*')
      .eq('group_id', groupId)
      .eq('book_id', bookId)
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      dbMessages = data.map((m: any) => ({
        ...m,
        text: m.text || m.message || '',
        timestamp: new Date(m.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      }));
    }
  } catch (err) {
    console.warn('Erro ao buscar mensagens do chat no DB:', err);
  }

  const localKey = `chat_${groupId}_${bookId}`;
  const localMessages = getLocalStore<LiveChatMessage[]>(localKey, []);

  const msgMap = new Map<string, LiveChatMessage>();
  for (const m of localMessages) msgMap.set(m.id, m);
  for (const m of dbMessages) msgMap.set(m.id, m);

  return Array.from(msgMap.values()).sort(
    (a, b) => new Date(b.created_at || b.id).getTime() - new Date(a.created_at || a.id).getTime()
  );
}

export async function sendGroupChatMessage(msg: LiveChatMessage): Promise<LiveChatMessage> {
  const fullMsg: LiveChatMessage = {
    ...msg,
    created_at: msg.created_at || new Date().toISOString(),
    timestamp: msg.timestamp || new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  };

  if (msg.group_id && msg.book_id) {
    const localKey = `chat_${msg.group_id}_${msg.book_id}`;
    const localMsgs = getLocalStore<LiveChatMessage[]>(localKey, []);
    setLocalStore(localKey, [fullMsg, ...localMsgs]);
  }

  try {
    if (msg.user_id && msg.user_name) {
      await ensureProfileInDb(msg.user_id, msg.user_name, msg.user_avatar);
    }
    const dbPayload = {
      id: fullMsg.id,
      group_id: fullMsg.group_id,
      book_id: fullMsg.book_id,
      user_id: fullMsg.user_id,
      user_name: fullMsg.user_name,
      user_avatar: fullMsg.user_avatar,
      text: fullMsg.text,
      message: fullMsg.text,
      created_at: fullMsg.created_at,
    };
    await supabase.from('group_chat_messages').upsert([dbPayload], { onConflict: 'id' });
  } catch (err) {
    console.warn('Erro ao persistir mensagem no Supabase:', err);
  }

  return fullMsg;
}

// READING PROGRESS & LOGS
export async function getReadingProgress(bookId: string, userId: string): Promise<ReadingProgress | null> {
  try {
    const { data } = await supabase
      .from('reading_progress')
      .select('*')
      .eq('book_id', bookId)
      .eq('user_id', userId)
      .maybeSingle();
    if (data) return data;
  } catch { }

  const progresses = getLocalStore<ReadingProgress[]>('progress', []);
  return progresses.find((p) => p.book_id === bookId && p.user_id === userId) || null;
}

export async function getAllUserReadingProgress(userId: string, forceRefresh = false): Promise<Map<string, ReadingProgress>> {
  const cacheKey = `user_progress_${userId}`;
  if (!forceRefresh && apiMemoryCache[cacheKey] && Date.now() - apiMemoryCache[cacheKey].timestamp < CACHE_TTL_MS) {
    return apiMemoryCache[cacheKey].data;
  }

  const map = new Map<string, ReadingProgress>();
  try {
    const { data } = await supabase
      .from('reading_progress')
      .select('*')
      .eq('user_id', userId);
    if (data) {
      data.forEach((p) => map.set(p.book_id, p));
    }
  } catch { }

  const localList = getLocalStore<ReadingProgress[]>('progress', []).filter((p) => p.user_id === userId);
  localList.forEach((p) => {
    if (!map.has(p.book_id)) map.set(p.book_id, p);
  });

  apiMemoryCache[cacheKey] = { data: map, timestamp: Date.now() };
  return map;
}

export async function recordReadingLog(userId: string, bookId: string, seconds: number, pages: number) {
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
  } catch { }
}

export async function saveReadingProgress(
  userId: string,
  bookId: string,
  currentPage: number,
  additionalSeconds: number,
  totalPages: number
): Promise<ReadingProgress> {
  const isCompleted = currentPage >= totalPages;
  const existing = await getReadingProgress(bookId, userId);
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
  } catch { }

  await recordReadingLog(userId, bookId, additionalSeconds, 1);
  clearApiMemoryCache('user_progress');
  clearApiMemoryCache('dashboard_stats');
  return updatedProgress;
}

// HIGHLIGHTS
export async function getHighlights(bookId: string, userId: string): Promise<BookHighlight[]> {
  let dbHL: BookHighlight[] = [];
  try {
    const { data, error } = await supabase
      .from('book_highlights')
      .select('*')
      .eq('book_id', bookId)
      .eq('user_id', userId)
      .order('page_number', { ascending: true });
    if (!error && data) dbHL = data;
  } catch { }

  const localHL = getLocalStore<BookHighlight[]>('highlights', []).filter(
    (h) => h.book_id === bookId && h.user_id === userId
  );

  const hlMap = new Map<string, BookHighlight>();
  for (const h of localHL) hlMap.set(h.id, h);
  for (const h of dbHL) hlMap.set(h.id, h);

  return Array.from(hlMap.values()).sort((a, b) => a.page_number - b.page_number);
}

export async function addHighlight(
  userId: string,
  bookId: string,
  pageNumber: number,
  selectedText: string,
  color = 'amber'
): Promise<BookHighlight> {
  const newHL: BookHighlight = {
    id: 'hl_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
    user_id: userId,
    book_id: bookId,
    page_number: pageNumber,
    selected_text: selectedText,
    color,
    created_at: new Date().toISOString(),
  };

  const localHL = getLocalStore<BookHighlight[]>('highlights', []);
  setLocalStore('highlights', [newHL, ...localHL]);

  try {
    await supabase.from('book_highlights').insert([newHL]);
  } catch { }

  return newHL;
}

export async function deleteHighlight(id: string): Promise<void> {
  const localHL = getLocalStore<BookHighlight[]>('highlights', []);
  setLocalStore('highlights', localHL.filter((h) => h.id !== id));

  try {
    await supabase.from('book_highlights').delete().eq('id', id);
  } catch { }
}

// NOTES
export async function getNotes(bookId: string, userId: string): Promise<BookNote[]> {
  let dbNotes: BookNote[] = [];
  try {
    const { data, error } = await supabase
      .from('book_notes')
      .select('*')
      .eq('book_id', bookId)
      .eq('user_id', userId)
      .order('page_number', { ascending: true });
    if (!error && data) dbNotes = data;
  } catch { }

  const localNotes = getLocalStore<BookNote[]>('notes', []).filter(
    (n) => n.book_id === bookId && n.user_id === userId
  );

  const noteMap = new Map<string, BookNote>();
  for (const n of localNotes) noteMap.set(n.id, n);
  for (const n of dbNotes) noteMap.set(n.id, n);

  return Array.from(noteMap.values()).sort((a, b) => a.page_number - b.page_number);
}

export async function addNote(
  userId: string,
  bookId: string,
  pageNumber: number,
  noteText: string
): Promise<BookNote> {
  const newNote: BookNote = {
    id: 'nt_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
    user_id: userId,
    book_id: bookId,
    page_number: pageNumber,
    note_text: noteText,
    created_at: new Date().toISOString(),
  };

  const localNotes = getLocalStore<BookNote[]>('notes', []);
  setLocalStore('notes', [newNote, ...localNotes]);

  try {
    await supabase.from('book_notes').insert([newNote]);
  } catch { }

  return newNote;
}

export async function deleteNote(id: string): Promise<void> {
  const localNotes = getLocalStore<BookNote[]>('notes', []);
  setLocalStore('notes', localNotes.filter((n) => n.id !== id));

  try {
    await supabase.from('book_notes').delete().eq('id', id);
  } catch { }
}

// STREAKS
export async function calculateReadingStreak(userId: string): Promise<ReadingStreak> {
  const localLogs = getLocalStore<ReadingLog[]>('logs', []).filter((l) => l.user_id === userId);
  let dbLogs: ReadingLog[] = [];
  try {
    const { data } = await supabase.from('reading_logs').select('read_date').eq('user_id', userId);
    if (data) dbLogs = data as any;
  } catch { }

  const datesSet = new Set<string>();
  for (const l of localLogs) if (l.read_date) datesSet.add(l.read_date);
  for (const l of dbLogs) if (l.read_date) datesSet.add(l.read_date);

  const sortedDates = Array.from(datesSet).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  if (sortedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, totalActiveDays: 0 };
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = yesterdayDate.toISOString().split('T')[0];

  let currentStreak = 0;
  let checkDate = new Date();

  if (!datesSet.has(todayStr) && !datesSet.has(yesterdayStr)) {
    currentStreak = 0;
  } else {
    if (!datesSet.has(todayStr)) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    while (true) {
      const dateString = checkDate.toISOString().split('T')[0];
      if (datesSet.has(dateString)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
  }

  let longestStreak = currentStreak;
  let tempStreak = 0;
  const allAscending = Array.from(datesSet).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

  for (let i = 0; i < allAscending.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prev = new Date(allAscending[i - 1]);
      const curr = new Date(allAscending[i]);
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
      if (diffDays === 1) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
    }
    if (tempStreak > longestStreak) longestStreak = tempStreak;
  }

  return {
    currentStreak,
    longestStreak,
    lastReadDate: sortedDates[0],
    totalActiveDays: datesSet.size,
  };
}

// READING GOALS
export async function getReadingGoals(userId: string): Promise<ReadingGoal[]> {
  let dbGoals: ReadingGoal[] = [];
  try {
    const { data, error } = await supabase
      .from('reading_goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (!error && data) dbGoals = data;
  } catch { }

  const localGoals = getLocalStore<ReadingGoal[]>('goals', []).filter((g) => g.user_id === userId);

  const goalMap = new Map<string, ReadingGoal>();
  for (const g of localGoals) goalMap.set(g.id, g);
  for (const g of dbGoals) goalMap.set(g.id, g);

  return Array.from(goalMap.values());
}

export async function createReadingGoal(goalData: Omit<ReadingGoal, 'id' | 'created_at'>): Promise<ReadingGoal> {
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
  } catch { }

  return newGoal;
}

export async function updateReadingGoal(id: string, updates: Partial<ReadingGoal>): Promise<ReadingGoal> {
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
  } catch { }

  return updated;
}

export async function deleteReadingGoal(id: string): Promise<void> {
  const localGoals = getLocalStore<ReadingGoal[]>('goals', []);
  setLocalStore('goals', localGoals.filter((g) => g.id !== id));

  try {
    await supabase.from('reading_goals').delete().eq('id', id);
  } catch { }
}

export async function calculateGoalProgress(goal: ReadingGoal, userId: string): Promise<{ current: number; percentage: number; isCompleted: boolean }> {
  const books = await getBooks();
  const localLogs = getLocalStore<ReadingLog[]>('logs', []).filter((l) => l.user_id === userId);
  const localProgresses = getLocalStore<ReadingProgress[]>('progress', []).filter((p) => p.user_id === userId);

  let matchingBooks = books;
  if (goal.category && goal.category !== 'Todas') {
    matchingBooks = matchingBooks.filter((b) => b.category === goal.category);
  }
  if (goal.book_ids && goal.book_ids.length > 0) {
    matchingBooks = matchingBooks.filter((b) => goal.book_ids?.includes(b.id));
  }
  const matchingBookIds = new Set(matchingBooks.map((b) => b.id));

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
  let currentVal = 0;

  if (goal.target_type === 'time') {
    const relevantLogs = localLogs.filter(
      (l) => matchingBookIds.has(l.book_id) && l.read_date >= startDateStr
    );
    const totalSeconds = relevantLogs.reduce((acc, log) => acc + (log.duration_seconds || 0), 0);
    currentVal = Math.round(totalSeconds / 60);

    if (currentVal === 0) {
      const relevantProgresses = localProgresses.filter((p) => matchingBookIds.has(p.book_id));
      const progSeconds = relevantProgresses.reduce((acc, p) => acc + (p.total_time_seconds || 0), 0);
      currentVal = Math.round(progSeconds / 60);
    }
  } else if (goal.target_type === 'pages') {
    const relevantLogs = localLogs.filter(
      (l) => matchingBookIds.has(l.book_id) && l.read_date >= startDateStr
    );
    currentVal = relevantLogs.reduce((acc, log) => acc + (log.pages_read || 0), 0);

    if (currentVal === 0) {
      const relevantProgresses = localProgresses.filter((p) => matchingBookIds.has(p.book_id));
      currentVal = relevantProgresses.reduce((acc, p) => acc + (p.current_page || 1), 0);
    }
  } else if (goal.target_type === 'books') {
    const relevantProgresses = localProgresses.filter(
      (p) => matchingBookIds.has(p.book_id) && p.is_completed && new Date(p.last_read_at) >= startDate
    );
    currentVal = relevantProgresses.length;
  }

  const percentage = Math.min(100, Math.round((currentVal / (goal.target_value || 1)) * 100));
  const isCompleted = currentVal >= goal.target_value;

  return { current: currentVal, percentage, isCompleted };
}

// DASHBOARD STATS
export async function getDashboardStats(userId: string, forceRefresh = false): Promise<DashboardStats> {
  const cacheKey = `dashboard_stats_${userId}`;
  if (!forceRefresh && apiMemoryCache[cacheKey] && Date.now() - apiMemoryCache[cacheKey].timestamp < CACHE_TTL_MS) {
    return apiMemoryCache[cacheKey].data;
  }

  const books = await getBooks();
  const localProgresses = getLocalStore<ReadingProgress[]>('progress', []);

  let dbProgresses: ReadingProgress[] = [];
  try {
    const { data } = await supabase
      .from('reading_progress')
      .select('*')
      .eq('user_id', userId);
    if (data) dbProgresses = data;
  } catch { }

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

  const booksReadToday = completed.filter((p) => p && p.last_read_at && typeof p.last_read_at === 'string' && p.last_read_at.startsWith(todayStr)).length;
  const booksReadThisWeek = completed.filter((p) => p && p.last_read_at && new Date(p.last_read_at) >= oneWeekAgo).length;
  const booksReadThisMonth = completed.filter((p) => p && p.last_read_at && new Date(p.last_read_at) >= oneMonthAgo).length;

  let totalUsers = 1;
  try {
    const { count } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
    if (count) totalUsers = count;
  } catch { }

  let totalGroups = 0;
  try {
    const userGroups = await getReadingGroups(userId);
    totalGroups = userGroups.length;
  } catch { }

  const streak = await calculateReadingStreak(userId);

  const statsObj = {
    totalBooks,
    totalReadingTimeMinutes,
    booksReadToday,
    booksReadThisWeek,
    booksReadThisMonth,
    totalRegisteredUsers: totalUsers,
    totalReadingGroups: totalGroups,
    streak,
  };

  apiMemoryCache[cacheKey] = { data: statsObj, timestamp: Date.now() };
  return statsObj;
}

// CHUNKS FOR AI RAG & SEARCH ALGORITHM
export async function saveBookChunks(bookId: string, chunks: { page_number: number; content: string }[]) {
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
  } catch { }
}

export async function getBookChunks(bookId?: string): Promise<BookChunk[]> {
  let dbChunks: BookChunk[] = [];
  try {
    let query = supabase.from('book_chunks').select('*');
    if (bookId) query = query.eq('book_id', bookId);
    const { data } = await query;
    if (data) dbChunks = data;
  } catch { }

  const localChunks = getLocalStore<BookChunk[]>('chunks', []);
  const filteredLocal = bookId ? localChunks.filter((c) => c.book_id === bookId) : localChunks;

  const chunkMap = new Map<string, BookChunk>();
  for (const c of filteredLocal) chunkMap.set(c.id, c);
  for (const c of dbChunks) chunkMap.set(c.id, c);

  return Array.from(chunkMap.values());
}

export async function getUserBadges(userId: string): Promise<string[]> {
  const localBadges = getLocalStore<string[]>(`badges_${userId}`, []);
  try {
    const { data } = await supabase
      .from('user_badges')
      .select('badge_code')
      .eq('user_id', userId);
    if (data && data.length > 0) {
      const dbCodes = data.map((b) => b.badge_code);
      const merged = Array.from(new Set([...localBadges, ...dbCodes]));
      setLocalStore(`badges_${userId}`, merged);
      return merged;
    }
  } catch { }
  return localBadges;
}

export async function unlockUserBadge(userId: string, badgeCode: string): Promise<string[]> {
  const current = await getUserBadges(userId);
  if (current.includes(badgeCode)) return current;

  const updated = [...current, badgeCode];
  setLocalStore(`badges_${userId}`, updated);

  try {
    await supabase.from('user_badges').upsert([
      {
        id: `ub_${userId}_${badgeCode}`,
        user_id: userId,
        badge_code: badgeCode,
        unlocked_at: new Date().toISOString(),
      },
    ], { onConflict: 'user_id,badge_code' });
  } catch { }

  return updated;
}

export async function getGroupChallenge(groupId: string): Promise<{ challenge: ReadingChallenge | null; participants: ChallengeParticipant[] }> {
  let challenge: ReadingChallenge | null = getLocalStore<ReadingChallenge | null>(`challenge_${groupId}`, null);
  let participants: ChallengeParticipant[] = getLocalStore<ChallengeParticipant[]>(`participants_${groupId}`, []);

  try {
    const { data: chData } = await supabase
      .from('reading_challenges')
      .select('*')
      .eq('group_id', groupId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1);

    if (chData && chData.length > 0) {
      challenge = chData[0];
      setLocalStore(`challenge_${groupId}`, challenge);

      const { data: pData } = await supabase
        .from('challenge_participants')
        .select('*')
        .eq('challenge_id', challenge!.id)
        .order('pages_read', { ascending: false });

      if (pData) {
        participants = pData;
        setLocalStore(`participants_${groupId}`, participants);
      }
    }
  } catch { }

  return { challenge, participants };
}

export async function createGroupChallenge(
  groupId: string,
  title: string,
  targetPages: number,
  endDate: string
): Promise<ReadingChallenge> {
  const newChallenge: ReadingChallenge = {
    id: 'ch_' + Date.now().toString(36),
    group_id: groupId,
    title,
    target_pages: targetPages,
    start_date: new Date().toISOString().split('T')[0],
    end_date: endDate,
    is_active: true,
    created_at: new Date().toISOString(),
  };

  setLocalStore(`challenge_${groupId}`, newChallenge);
  setLocalStore(`participants_${groupId}`, []);

  try {
    await supabase.from('reading_challenges').insert([newChallenge]);
  } catch { }

  return newChallenge;
}

export async function updateChallengeProgress(
  groupId: string,
  user: UserProfile,
  pagesReadDelta: number
): Promise<void> {
  const { challenge, participants } = await getGroupChallenge(groupId);
  if (!challenge || !user) return;

  const idx = participants.findIndex((p) => p.user_id === user.id);
  let pRecord: ChallengeParticipant;

  if (idx >= 0) {
    pRecord = {
      ...participants[idx],
      pages_read: participants[idx].pages_read + pagesReadDelta,
      last_updated_at: new Date().toISOString(),
    };
    participants[idx] = pRecord;
  } else {
    pRecord = {
      id: 'cp_' + Date.now().toString(36),
      challenge_id: challenge.id,
      user_id: user.id,
      user_name: user.full_name,
      user_avatar: user.avatar_url,
      pages_read: pagesReadDelta,
      last_updated_at: new Date().toISOString(),
    };
    participants.push(pRecord);
  }

  setLocalStore(`participants_${groupId}`, participants);

  try {
    await supabase.from('challenge_participants').upsert([pRecord], { onConflict: 'challenge_id,user_id' });
  } catch { }
}

export const apiService = {
  getCurrentUser,
  login,
  register,
  logout,
  sendPasswordResetEmail,
  updatePassword,
  updateProfile,
  updateUserProfile: updateProfile,
  uploadFileToStorage,
  uploadPDFToStorage,
  uploadEPUBToStorage,
  uploadCoverToStorage,
  getCategories,
  addCategory,
  getBooks,
  getBookById,
  addBook,
  updateBook,
  deleteBook,
  searchBooks,
  getBookReviews,
  getBookRatingSummary,
  saveBookReview,
  linkBookToGroup,
  removeBookFromGroup,
  getReadingGroups,
  getReadingGroupById,
  createReadingGroup,
  updateReadingGroup,
  deleteReadingGroup,
  joinReadingGroup,
  getGroupMembers,
  addMemberToGroup,
  addMemberToGroupDirectly: addMemberToGroup,
  getGroupDiscussions,
  addGroupDiscussion,
  createGroupDiscussion: addGroupDiscussion,
  getGroupChatMessages,
  sendGroupChatMessage,
  addBookToGroup: linkBookToGroup,
  getReadingProgress,
  getAllUserReadingProgress,
  saveReadingProgress,
  recordReadingLog,
  getHighlights,
  addHighlight,
  deleteHighlight,
  getNotes,
  addNote,
  deleteNote,
  calculateReadingStreak,
  getReadingGoals,
  createReadingGoal,
  updateReadingGoal,
  deleteReadingGoal,
  calculateGoalProgress,
  getDashboardStats,
  saveBookChunks,
  getBookChunks,
  syncLocalGroupDataToSupabase,
  ensureProfileInDb,
  ensureGroupInDb,
  ensureBookInDb,
  getUserBadges,
  unlockUserBadge,
  getGroupChallenge,
  createGroupChallenge,
  updateChallengeProgress,
};
