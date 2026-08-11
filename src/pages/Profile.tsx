import React, { useState, useEffect, useRef } from 'react';
import { User, Mail, Calendar, Camera, CheckCircle, Save, BookOpen, Clock, LogOut, ArrowLeft, Upload } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import type { UserProfile, DashboardStats } from '../types';
import { apiService } from '../lib/supabase';

interface ProfileProps {
  user: UserProfile | null;
  onUpdateUser: (user: UserProfile) => void;
  onLogout: () => void;
}

export const Profile: React.FC<ProfileProps> = ({ user, onUpdateUser, onLogout }) => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [stats, setStats] = useState<DashboardStats | null>(null);

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setAvatarUrl(user.avatar_url || '');

      apiService.getDashboardStats(user.id).then(setStats).catch(console.error);
    }
  }, [user]);

  // Handle Photo File Upload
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
        avatar_url: avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName)}`,
      };

      const saved = await apiService.updateProfile(updatedUser);
      onUpdateUser(saved);

      setSuccessMsg('Perfil atualizado com sucesso no Supabase!');
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao atualizar perfil.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="py-20 text-center flex flex-col items-center gap-3 px-4">
        <h2 className="font-serif-title text-xl text-white font-bold">Acesso restrito</h2>
        <p className="text-xs text-gray-400">Faça login para visualizar e editar seu perfil.</p>
        <Link to="/login" className="text-xs font-bold text-amber-400 hover:underline">
          Ir para o Login
        </Link>
      </div>
    );
  }

  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    : 'Membro Recente';

  return (
    <div className="flex flex-col gap-6 pb-20 max-w-3xl mx-auto px-1 sm:px-4">
      
      {/* TOP HEADER MOBILE FIRST */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-xs text-gray-400 hover:text-amber-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar</span>
        </button>

        <h1 className="font-serif-title text-xl sm:text-2xl font-bold text-white">Meu Perfil</h1>

        <button
          onClick={onLogout}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors border border-red-500/20"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sair</span>
        </button>
      </div>

      {/* SUCCESS / ERROR ALERTS */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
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
        
        {/* AVATAR IMAGE WITH UPLOAD TRIGGER */}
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

        <div className="flex flex-col gap-1 flex-1">
          <h2 className="font-serif-title text-2xl sm:text-3xl font-bold text-white">
            {fullName || 'Leitor DigiBook'}
          </h2>
          <span className="text-xs text-gray-400 font-light flex items-center justify-center sm:justify-start gap-1.5">
            <Mail className="w-3.5 h-3.5 text-amber-400" />
            {user.email}
          </span>
          <span className="text-[11px] text-gray-500 font-light flex items-center justify-center sm:justify-start gap-1.5 mt-1">
            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
            Leitor desde {memberSince}
          </span>
        </div>

      </div>

      {/* READING STATS SUMMARY */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-1 text-center sm:text-left">
          <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1">
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            Livros no Acervo
          </span>
          <span className="font-serif-title text-2xl font-bold text-white">{stats?.totalBooks || 0}</span>
        </div>

        <div className="p-4 rounded-2xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-1 text-center sm:text-left">
          <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            Tempo Investido
          </span>
          <span className="font-serif-title text-2xl font-bold text-white">{stats?.totalReadingTimeMinutes || 0} min</span>
        </div>

        <div className="p-4 rounded-2xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-1 text-center sm:text-left col-span-2 sm:col-span-1">
          <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            Livros Concluídos
          </span>
          <span className="font-serif-title text-2xl font-bold text-emerald-400">{stats?.booksReadThisMonth || 0}</span>
        </div>
      </div>

      {/* PROFILE EDIT FORM */}
      <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-5">
        
        <h3 className="font-serif-title text-lg font-bold text-white flex items-center gap-2">
          <User className="w-4 h-4 text-amber-400" />
          Editar Informações Pessoais
        </h3>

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

        {/* PHOTO UPLOADER BUTTON */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-gray-300">Foto de Perfil</label>
          <div className="flex items-center gap-4 bg-black/40 p-4 rounded-2xl border border-white/10">
            <img
              src={avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName || 'User')}`}
              alt="Preview"
              className="w-12 h-12 rounded-full border border-amber-500/30 object-cover shrink-0"
            />
            
            <div className="flex flex-col gap-1 flex-1">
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
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-amber-500 hover:text-black text-white font-bold text-xs flex items-center gap-2 transition-all self-start border border-white/10 disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploadingPhoto ? 'Carregando Imagem...' : 'Fazer Upload de Imagem'}</span>
              </button>
              <span className="text-[10px] text-gray-500">
                Selecione uma imagem (PNG, JPG, WebP) do seu computador ou celular.
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 opacity-60">
          <label className="text-xs font-semibold text-gray-400">Endereço de E-mail (Supabase Auth)</label>
          <input
            type="email"
            disabled
            value={user.email}
            className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-xs text-gray-400 cursor-not-allowed"
          />
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="mt-2 w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
        >
          {isSaving ? (
            <span>Salvando perfil...</span>
          ) : (
            <>
              <Save className="w-4 h-4 text-black" />
              <span>Salvar Alterações do Perfil</span>
            </>
          )}
        </button>

      </form>

    </div>
  );
};
