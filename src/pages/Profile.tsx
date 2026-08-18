import React, { useState, useEffect, useRef } from 'react';
import { User, Mail, Calendar, Camera, CheckCircle, Save, Clock, LogOut, ArrowLeft, Upload, Flame, Trophy, Users, Heart, Sparkles, Compass, ChevronRight, Tag, Award } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { UserProfile, DashboardStats, ReadingGroup, Book } from '../types';
import { apiService } from '../lib/supabase';
import { BookCard } from '../components/BookCard';
import { CertificateModal } from '../components/CertificateModal';

interface ProfileProps {
  user: UserProfile | null;
  onUpdateUser: (user: UserProfile) => void;
  onLogout: () => void;
}

const AVAILABLE_CATEGORIES = [
  'Ficção',
  'Tecnologia',
  'Negócios & Carreira',
  'Filosofia',
  'Desenvolvimento Pessoal',
  'Ciência',
  'História',
  'Psicologia',
  'Romance',
  'Autoajuda',
  'Economia',
  'Educação',
];

export const Profile: React.FC<ProfileProps> = ({ user, onUpdateUser, onLogout }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(user?.favorite_categories || []);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [myGroups, setMyGroups] = useState<ReadingGroup[]>([]);
  const [recommendedBooks, setRecommendedBooks] = useState<Book[]>([]);
  const [completedBooks, setCompletedBooks] = useState<Book[]>([]);
  const [selectedCertBook, setSelectedCertBook] = useState<Book | null>(null);
  const [isLoadingGroups, setIsLoadingGroups] = useState(true);

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setAvatarUrl(user.avatar_url || '');
      setBio(user.bio || '');
      setSelectedCategories(user.favorite_categories || []);

      apiService.getDashboardStats(user.id).then(setStats).catch(console.error);

      setIsLoadingGroups(true);
      apiService
        .getReadingGroups(user.id)
        .then((groups) => {
          setMyGroups(groups);
        })
        .catch(console.error)
        .finally(() => setIsLoadingGroups(false));

      // Fetch user's completed books for Certificates section using batch progress map
      Promise.all([
        apiService.getBooks(),
        apiService.getAllUserReadingProgress(user.id),
      ])
        .then(([allBooks, progressMap]) => {
          const completed = allBooks.filter((book) => {
            const prog = progressMap.get(book.id);
            return prog && (prog.is_completed || prog.current_page >= book.pages_count);
          });
          setCompletedBooks(completed);
        })
        .catch(console.error);
    }
  }, [user]);

  useEffect(() => {
    apiService
      .getBooks()
      .then((allBooks) => {
        if (selectedCategories.length > 0) {
          const filtered = allBooks.filter((b) =>
            selectedCategories.some((cat) => (b.category || '').toLowerCase().includes(cat.toLowerCase()))
          );
          setRecommendedBooks(filtered.length > 0 ? filtered : allBooks.slice(0, 4));
        } else {
          setRecommendedBooks(allBooks.slice(0, 4));
        }
      })
      .catch(console.error);
  }, [selectedCategories]);

  const toggleCategory = (cat: string) => {
    if (selectedCategories.includes(cat)) {
      setSelectedCategories(selectedCategories.filter((c) => c !== cat));
    } else {
      setSelectedCategories([...selectedCategories, cat]);
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const uploadedUrl = await apiService.uploadFileToStorage(file, 'avatars');
      setAvatarUrl(uploadedUrl);
      setSuccessMsg('Foto selecionada com sucesso! Clique em "Salvar Alterações" para confirmar.');
    } catch (err) {
      console.error('Erro ao enviar imagem de perfil:', err);
      setErrorMsg('Não foi possível carregar a foto selecionada.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const updatedUser: UserProfile = {
        ...user,
        full_name: fullName,
        bio: bio,
        favorite_categories: selectedCategories,
        avatar_url: avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName)}`,
      };

      const result = await apiService.updateProfile(updatedUser);
      onUpdateUser(result);
      setSuccessMsg('Perfil e preferências atualizados com sucesso!');
    } catch (err: any) {
      console.error('Error updating profile:', err);
      setErrorMsg(err.message || 'Erro ao atualizar informações do perfil.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) return null;

  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    : 'Recente';

  const streak = stats?.streak;

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6 pb-16">
      {/* HEADER TOOLBAR */}
      <div className="flex items-center justify-between glass-panel p-6 rounded-3xl bg-[#131722] border border-white/10 shadow-xl">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="font-serif-title text-xl sm:text-2xl font-bold text-white tracking-tight">
              Meu Perfil
            </h1>
            <p className="text-xs text-gray-400 font-light mt-0.5">
              Gerencie suas preferências de leitura, interesses e clubes conectados.
            </p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-red-400" />
          <span>Sair</span>
        </button>
      </div>

      {/* ALERTS */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs">
          {errorMsg}
        </div>
      )}

      {/* AVATAR HERO CARD */}
      <div className="p-6 sm:p-8 rounded-3xl glass-panel bg-gradient-to-br from-amber-500/10 via-[#131722] to-indigo-500/10 border border-white/10 flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
        <div className="relative group shrink-0">
          <img
            src={avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName || 'User')}`}
            alt={fullName}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-amber-500/40 object-cover shadow-xl"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity cursor-pointer text-amber-300"
          >
            <Camera className="w-6 h-6 mb-1" />
            <span className="text-[9px] font-bold uppercase">Trocar Foto</span>
          </button>
        </div>

        <div className="flex flex-col gap-1.5 flex-1">
          <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
            <h2 className="font-serif-title text-2xl sm:text-3xl font-bold text-white">
              {fullName || 'Leitor DiBook'}
            </h2>
            <div className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-400" />
              <span>{streak?.currentStreak || 0} Dias de Ofensiva</span>
            </div>
          </div>

          <span className="text-xs text-gray-400 font-light flex items-center justify-center sm:justify-start gap-1.5">
            <Mail className="w-3.5 h-3.5 text-amber-400" />
            {user.email && !user.email.includes('@dibook.local') ? user.email : 'E-mail não informado'}
          </span>

          {bio && (
            <p className="text-xs text-gray-300 italic font-light mt-1 max-w-xl line-clamp-2">
              "{bio}"
            </p>
          )}

          <span className="text-[11px] text-gray-500 font-light flex items-center justify-center sm:justify-start gap-1.5 mt-1">
            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
            Leitor desde {memberSince}
          </span>
        </div>
      </div>

      {/* STATS ACHIEVEMENTS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-1 text-center sm:text-left">
          <span className="text-[10px] text-orange-400 font-bold uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            Ofensiva Atual
          </span>
          <span className="font-serif-title text-2xl font-bold text-amber-300">{streak?.currentStreak || 0} dias</span>
        </div>

        <div className="p-4 rounded-2xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-1 text-center sm:text-left">
          <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            Recorde de Ofensiva
          </span>
          <span className="font-serif-title text-2xl font-bold text-white">{streak?.longestStreak || 0} dias</span>
        </div>

        <div className="p-4 rounded-2xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-1 text-center sm:text-left">
          <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            Tempo Investido
          </span>
          <span className="font-serif-title text-2xl font-bold text-white">{stats?.totalReadingTimeMinutes || 0} min</span>
        </div>

        <div className="p-4 rounded-2xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-1 text-center sm:text-left">
          <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            Obras Concluídas
          </span>
          <span className="font-serif-title text-2xl font-bold text-emerald-400">{stats?.booksReadThisMonth || 0}</span>
        </div>
      </div>

      {/* EDIT PROFILE & CATEGORY INTERESTS FORM */}
      <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-6">
        <h3 className="font-serif-title text-lg font-bold text-white flex items-center gap-2">
          <User className="w-5 h-5 text-amber-400" />
          Informações Pessoais & Preferências
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-300">Nome Completo</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Seu nome"
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-300">Foto de Perfil</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />
            <button
              type="button"
              disabled={isUploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
              className="w-full px-4 py-3 rounded-xl bg-amber-500/10 hover:bg-amber-500 hover:text-black text-amber-300 font-bold text-xs flex items-center justify-center gap-2 border border-amber-500/30 transition-all disabled:opacity-50 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{isUploadingPhoto ? 'Enviando Imagem...' : 'Carregar Nova Foto'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gray-300">Bio / Sobre Você</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Conte um pouco sobre suas metas de leitura ou gêneros preferidos..."
            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50 resize-none"
          />
        </div>

        {/* CATEGORY INTERESTS SELECTOR */}
        <div className="flex flex-col gap-2.5 pt-2 border-t border-white/10">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <label className="text-xs font-bold text-white flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-pink-400" />
              Categorias de Interesse para Recomendações
            </label>
            <span className="text-[10px] text-amber-400 font-semibold">
              {selectedCategories.length} selecionada(s)
            </span>
          </div>

          <p className="text-xs text-gray-400 font-light">
            Selecione os tópicos que mais te interessam. A plataforma recomendará obras alinhadas aos seus gostos.
          </p>

          <div className="flex flex-wrap gap-2 mt-1">
            {AVAILABLE_CATEGORIES.map((cat) => {
              const isSelected = selectedCategories.includes(cat);
              return (
                <button
                  type="button"
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border ${
                    isSelected
                      ? 'bg-amber-500 text-black border-amber-400 font-bold shadow-md shadow-amber-500/20'
                      : 'bg-black/40 text-gray-300 border-white/10 hover:border-amber-500/40 hover:text-white'
                  }`}
                >
                  <Tag className={`w-3.5 h-3.5 ${isSelected ? 'text-black' : 'text-gray-400'}`} />
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer mt-2 disabled:opacity-50"
        >
          <Save className="w-4 h-4 text-black" />
          <span>{isSaving ? 'Salvar Alterações...' : 'Salvar Alterações e Preferências'}</span>
        </button>
      </form>

      {/* READING GROUPS SECTION ("MEUS CLUBES DE LEITURA") */}
      <div className="p-6 sm:p-8 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            <h3 className="font-serif-title text-lg font-bold text-white">
              Meus Clubes de Leitura
            </h3>
          </div>
          <Link
            to="/groups"
            className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
          >
            <span>Ver Todos / Criar Clube</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {isLoadingGroups ? (
          <div className="py-8 text-center text-xs text-gray-400 animate-pulse">
            Carregando seus clubes de leitura...
          </div>
        ) : myGroups.length === 0 ? (
          <div className="p-6 rounded-2xl bg-black/30 border border-white/5 text-center flex flex-col items-center gap-3">
            <Compass className="w-8 h-8 text-gray-500" />
            <div>
              <p className="text-xs text-gray-300 font-medium">
                Você ainda não participa de nenhum clube de leitura ativo.
              </p>
              <p className="text-[11px] text-gray-500 font-light mt-0.5">
                Junte-se a outros leitores ou crie o seu próprio clube privado!
              </p>
            </div>
            <Link
              to="/groups"
              className="mt-1 px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500 hover:text-black text-amber-300 text-xs font-bold border border-amber-500/30 transition-all"
            >
              Explorar Clubes de Leitura
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {myGroups.map((group) => (
              <div
                key={group.id}
                className="rounded-2xl bg-black/40 border border-white/10 hover:border-amber-500/30 transition-all flex flex-col justify-between overflow-hidden group/card"
              >
                <div className="h-20 w-full relative overflow-hidden bg-gradient-to-r from-amber-500/20 to-indigo-500/20">
                  <img
                    src={group.cover_url || 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80'}
                    alt={group.name}
                    className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                </div>

                <div className="p-4 pt-0 flex flex-col justify-between flex-1 gap-3">
                  <div className="flex flex-col gap-1 -mt-5 relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <img
                        src={group.image_url || 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80'}
                        alt={group.name}
                        className="w-10 h-10 rounded-xl object-cover border-2 border-amber-500/40 bg-[#131722] shadow-md"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80';
                        }}
                      />
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-semibold shrink-0">
                        {group.members_count || 1} membro(s)
                      </span>
                    </div>

                    <h4 className="font-serif-title font-bold text-sm text-white line-clamp-1 mt-1">
                      {group.name}
                    </h4>
                    <p className="text-xs text-gray-400 line-clamp-2 font-light">
                      {group.description || 'Sem descrição.'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <span className="text-[10px] text-gray-500 font-mono">
                      Código: {group.invite_code}
                    </span>
                    <Link
                      to={`/groups/${group.id}`}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 hover:text-black text-amber-300 text-xs font-bold transition-all flex items-center gap-1"
                    >
                      <span>Entrar no Clube</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* COMPLETED BOOKS & CERTIFICATES SECTION */}
      <div className="p-6 sm:p-8 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-serif-title text-lg font-bold text-white">
                Meus Certificados de Leitura
              </h3>
              <p className="text-xs text-gray-400 font-light">
                Baixe em PDF ou compartilhe seus certificados de obras concluídas no WhatsApp.
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 text-xs font-bold">
            {completedBooks.length} Obra(s) Concluída(s)
          </span>
        </div>

        {completedBooks.length === 0 ? (
          <div className="p-6 rounded-2xl bg-black/30 border border-white/5 text-center flex flex-col items-center gap-2">
            <Trophy className="w-8 h-8 text-gray-500" />
            <p className="text-xs text-gray-300 font-medium">
              Você ainda não possui certificados emitidos.
            </p>
            <p className="text-[11px] text-gray-500 font-light">
              Finalize 100% da leitura de qualquer livro para conquistar seu certificado oficial!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {completedBooks.map((book) => (
              <div
                key={book.id}
                className="p-4 rounded-2xl bg-black/40 border border-amber-500/20 hover:border-amber-500/50 transition-all flex flex-col justify-between gap-3 group"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={book.cover_url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80'}
                    alt={book.title}
                    className="w-12 h-16 object-cover rounded-lg border border-white/10 shrink-0 shadow-md"
                  />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-bold uppercase text-emerald-400 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      Concluído 100%
                    </span>
                    <h4 className="font-serif-title font-bold text-xs text-white line-clamp-1 group-hover:text-amber-300 transition-colors">
                      {book.title}
                    </h4>
                    <span className="text-[11px] text-gray-400 font-light line-clamp-1">
                      {book.author}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCertBook(book)}
                  className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500/20 to-amber-600/20 hover:from-amber-500 hover:to-amber-600 text-amber-300 hover:text-black font-bold text-xs flex items-center justify-center gap-1.5 border border-amber-500/30 transition-all cursor-pointer shadow-sm"
                >
                  <Award className="w-4 h-4" />
                  <span>Emitir Certificado PDF / WhatsApp</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RECOMMENDED BOOKS BASED ON CATEGORY INTERESTS */}
      <div className="p-6 sm:p-8 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-serif-title text-lg font-bold text-white">
                Obras Recomendadas Para Você
              </h3>
              <p className="text-xs text-gray-400 font-light">
                {selectedCategories.length > 0
                  ? `Sugeridas com base em: ${selectedCategories.join(', ')}`
                  : 'Selecione suas categorias favoritas acima para personalizar estas sugestões.'}
              </p>
            </div>
          </div>
          <Link
            to="/books"
            className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
          >
            <span>Ver Biblioteca Completa</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {recommendedBooks.length === 0 ? (
          <div className="py-8 text-center text-xs text-gray-400">
            Nenhuma recomendação encontrada para as categorias selecionadas.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {recommendedBooks.slice(0, 4).map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </div>

      {/* CERTIFICATE MODAL PREVIEW & DOWNLOAD */}
      {selectedCertBook && (
        <CertificateModal
          isOpen={!!selectedCertBook}
          onClose={() => setSelectedCertBook(null)}
          userName={user?.full_name || 'Leitor DigiBook'}
          bookTitle={selectedCertBook.title}
          author={selectedCertBook.author}
          category={selectedCertBook.category}
          pagesCount={selectedCertBook.pages_count}
        />
      )}
    </div>
  );
};
