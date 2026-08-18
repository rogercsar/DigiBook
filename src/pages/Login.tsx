import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Lock, Mail, User, ArrowRight, KeyRound, CheckCircle2, ArrowLeft } from 'lucide-react';
import { apiService, supabase } from '../lib/supabase';
import type { UserProfile } from '../types';

interface LoginProps {
  onLoginSuccess: (user: UserProfile) => void;
}

type AuthMode = 'login' | 'register' | 'forgot' | 'reset_password';

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    const fullUrl = window.location.href || '';
    const isStoredRecovery = sessionStorage.getItem('dibook_recovery_mode') === 'true';

    if (
      hash.includes('type=recovery') ||
      search.includes('type=recovery') ||
      fullUrl.includes('type=recovery') ||
      (hash.includes('access_token') && (hash.includes('type=recovery') || isStoredRecovery)) ||
      isStoredRecovery
    ) {
      setAuthMode('reset_password');
      sessionStorage.setItem('dibook_recovery_mode', 'true');
    } else if (search.includes('mode=register') || search.includes('mode=signup')) {
      setAuthMode('register');
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('reset_password');
        sessionStorage.setItem('dibook_recovery_mode', 'true');
        setErrorMsg('');
        setSuccessMsg('');
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleTabChange = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (authMode === 'login') {
        const user = await apiService.login(email, password);
        onLoginSuccess(user);
        navigate('/dashboard');
      } else if (authMode === 'register') {
        const user = await apiService.register(email, fullName || email.split('@')[0], password);
        onLoginSuccess(user);
        navigate('/dashboard');
      } else if (authMode === 'forgot') {
        await apiService.sendPasswordResetEmail(email);
        setSuccessMsg('E-mail de redefinição enviado com sucesso! Verifique sua caixa de entrada e pasta de spam.');
      } else if (authMode === 'reset_password') {
        await apiService.updatePassword(newPassword);
        sessionStorage.removeItem('dibook_recovery_mode');
        setSuccessMsg('Sua senha foi redefinida com sucesso! Redirecionando...');

        if (window.location.hash || window.location.search) {
          window.history.replaceState(null, '', window.location.pathname);
        }

        const currentUser = await apiService.getCurrentUser();
        if (currentUser) {
          onLoginSuccess(currentUser);
          setTimeout(() => {
            navigate('/dashboard');
          }, 1500);
        } else {
          setTimeout(() => {
            setAuthMode('login');
            setSuccessMsg('');
          }, 2000);
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Ocorreu um erro na autenticação. Verifique os dados fornecidos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0d12] flex items-center justify-center p-6 relative overflow-hidden">
      
      {/* BACKGROUND DECORATION */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        
        {/* BACK TO LANDING PAGE BUTTON */}
        <div className="flex justify-start mb-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-xs font-medium text-gray-400 hover:text-amber-400 transition-colors bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg border border-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para a página inicial
          </button>
        </div>

        {/* BRAND HEADER */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5 shadow-xl shadow-amber-500/20 mb-4">
            <div className="w-full h-full bg-[#0b0d12] rounded-[14px] flex items-center justify-center">
              <BookOpen className="w-7 h-7 text-amber-400" />
            </div>
          </div>
          <h1 className="font-serif-title text-3xl font-bold text-white tracking-tight">
            Di<span className="text-amber-400">Book</span>
          </h1>
          <p className="text-xs text-gray-400 font-light mt-1 max-w-xs">
            Sua biblioteca inteligente em PDF conectada diretamente ao Supabase com assistente de IA.
          </p>
        </div>

        {/* CARD CONTAINER */}
        <div className="glass-panel p-8 rounded-3xl border border-white/10 bg-[#131722]/90 shadow-2xl">
          
          {/* TAB SELECTOR (ONLY SHOW FOR LOGIN / REGISTER) */}
          {(authMode === 'login' || authMode === 'register') && (
            <div className="flex bg-black/40 p-1 rounded-xl mb-6 border border-white/5">
              <button
                type="button"
                onClick={() => handleTabChange('login')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  authMode === 'login' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('register')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  authMode === 'register' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                Criar Conta
              </button>
            </div>
          )}

          {/* FORGOT PASSWORD HEADER */}
          {authMode === 'forgot' && (
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-3">
                <KeyRound className="w-6 h-6 text-amber-400" />
              </div>
              <h2 className="text-lg font-serif-title font-bold text-white">Recuperar Senha</h2>
              <p className="text-xs text-gray-400 font-light mt-1">
                Digite seu e-mail cadastrado e enviaremos um link para você redefinir sua senha.
              </p>
            </div>
          )}

          {/* RESET PASSWORD HEADER */}
          {authMode === 'reset_password' && (
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-3">
                <Lock className="w-6 h-6 text-emerald-400" />
              </div>
              <h2 className="text-lg font-serif-title font-bold text-white">Definir Nova Senha</h2>
              <p className="text-xs text-gray-400 font-light mt-1">
                Digite sua nova senha abaixo para atualizar suas credenciais no Supabase.
              </p>
            </div>
          )}

          {/* ERROR ALERT */}
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs">
              {errorMsg}
            </div>
          )}

          {/* SUCCESS ALERT */}
          {successMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            
            {authMode === 'register' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-gray-300">Nome Completo</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    placeholder="Seu nome"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50 transition-colors"
                  />
                </div>
              </div>
            )}

            {(authMode === 'login' || authMode === 'register' || authMode === 'forgot') && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-gray-300">Endereço de E-mail</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    placeholder="seuemail@exemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50 transition-colors"
                  />
                </div>
              </div>
            )}

            {(authMode === 'login' || authMode === 'register') && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-gray-300">Senha</label>
                  {authMode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('forgot');
                        setErrorMsg('');
                        setSuccessMsg('');
                      }}
                      className="text-[11px] text-amber-400 hover:text-amber-300 hover:underline cursor-pointer font-medium"
                    >
                      Esqueci minha senha
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50 transition-colors"
                  />
                </div>
              </div>
            )}

            {authMode === 'reset_password' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-gray-300">Nova Senha</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    placeholder="Mínimo 6 caracteres"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50 transition-colors"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span>Processando...</span>
              ) : (
                <>
                  <span>
                    {authMode === 'login' && 'Acessar Plataforma'}
                    {authMode === 'register' && 'Finalizar Cadastro'}
                    {authMode === 'forgot' && 'Enviar Link de Recuperação'}
                    {authMode === 'reset_password' && 'Atualizar Senha'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-black" />
                </>
              )}
            </button>

            {authMode === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className="w-full py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-gray-400 hover:text-white hover:bg-white/5 flex items-center justify-center gap-1.5 transition-all cursor-pointer mt-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar ao Login</span>
              </button>
            )}

          </form>

        </div>

      </div>
    </div>
  );
};
