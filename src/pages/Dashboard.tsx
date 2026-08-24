import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Sparkles, TrendingUp, BookCheck, ArrowRight, Play, Flame, Users, Target, CheckCircle, ChevronRight, History, RotateCcw } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Trophy } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { BookCard } from '../components/BookCard';
import { BadgesModal } from '../components/BadgesModal';
import type { Book, DashboardStats, UserProfile, ReadingGoal } from '../types';
import { apiService } from '../lib/supabase';

interface DashboardProps {
  user: UserProfile | null;
}

export const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [goals, setGoals] = useState<ReadingGoal[]>([]);
  const [unlockedBadges, setUnlockedBadges] = useState<string[]>([]);
  const [showBadgesModal, setShowBadgesModal] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'in_progress' | 'completed'>('all');

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      try {
        const [dashStats, bookList, goalList, userBadges, progressMap] = await Promise.all([
          apiService.getDashboardStats(user.id),
          apiService.getBooks(),
          apiService.getReadingGoals(user.id),
          apiService.getUserBadges(user.id),
          apiService.getAllUserReadingProgress(user.id),
        ]);

        const booksWithProgress = bookList.map((b) => ({
          ...b,
          user_progress: progressMap.get(b.id),
        }));

        setStats(dashStats);
        setBooks(booksWithProgress);
        setGoals(goalList);
        setUnlockedBadges(userBadges);
      } catch (err) {
        console.error('Error loading dashboard stats:', err);
      }
    }
    loadData();
  }, [user]);

  const chartData = [
    { day: 'Seg', min: stats?.totalReadingTimeMinutes ? Math.round(stats.totalReadingTimeMinutes * 0.15) : 0 },
    { day: 'Ter', min: stats?.totalReadingTimeMinutes ? Math.round(stats.totalReadingTimeMinutes * 0.20) : 0 },
    { day: 'Qua', min: stats?.totalReadingTimeMinutes ? Math.round(stats.totalReadingTimeMinutes * 0.10) : 0 },
    { day: 'Qui', min: stats?.totalReadingTimeMinutes ? Math.round(stats.totalReadingTimeMinutes * 0.25) : 0 },
    { day: 'Sex', min: stats?.totalReadingTimeMinutes ? Math.round(stats.totalReadingTimeMinutes * 0.15) : 0 },
    { day: 'Sáb', min: stats?.totalReadingTimeMinutes ? Math.round(stats.totalReadingTimeMinutes * 0.30) : 0 },
    { day: 'Dom', min: stats?.totalReadingTimeMinutes ? Math.round(stats.totalReadingTimeMinutes * 0.25) : 0 },
  ];

  const recentBooks = books.slice(0, 3);
  const inProgressBook = books.find((b) => b.user_progress && !b.user_progress.is_completed);
  const streak = stats?.streak;

  // Format relative last read date
  const formatLastRead = (dateString?: string): string => {
    if (!dateString) return 'Leitura recente';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMin = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMin < 2) return 'Agora mesmo';
      if (diffMin < 60) return `Há ${diffMin} min`;
      if (diffHours < 24) return `Há ${diffHours} ${diffHours === 1 ? 'hora' : 'horas'}`;
      if (diffDays === 1) return 'Ontem';
      if (diffDays < 7) return `Há ${diffDays} dias`;

      return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return 'Recente';
    }
  };

  // Accessed Books History sorted by most recently read
  const accessedBooks = books
    .filter((b) => b.user_progress && (b.user_progress.current_page > 0 || b.user_progress.last_read_at))
    .sort((a, b) => {
      const timeA = a.user_progress?.last_read_at ? new Date(a.user_progress.last_read_at).getTime() : 0;
      const timeB = b.user_progress?.last_read_at ? new Date(b.user_progress.last_read_at).getTime() : 0;
      return timeB - timeA;
    });

  const filteredHistory = accessedBooks.filter((b) => {
    if (historyFilter === 'in_progress') return !b.user_progress?.is_completed;
    if (historyFilter === 'completed') return b.user_progress?.is_completed;
    return true;
  });

  return (
    <div className="flex flex-col gap-8 pb-12">

      {/* HEADER HERO WITH STREAK BANNER */}
      <div className="relative p-8 rounded-3xl glass-panel bg-gradient-to-r from-amber-500/10 via-[#131722] to-indigo-500/10 border border-white/10 overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Visão Geral de Desempenho
              </span>
            </div>

            <h1 className="font-serif-title text-3xl md:text-4xl font-bold text-white">
              Olá, {user?.full_name?.split(' ')[0] || 'Leitor'}!
            </h1>
            <p className="text-xs text-gray-400 font-light mt-1 max-w-xl leading-relaxed">
              Mantenha o hábito de leitura ativo! Você possui <strong className="text-amber-300">{streak?.currentStreak || 0} dias seguidos</strong> lendo seus livros em PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => setShowBadgesModal(true)}
              className="px-4 py-3 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Conquistas ({unlockedBadges.length}/7)</span>
            </button>

            <Link
              to="/upload"
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs shadow-xl shadow-amber-500/20 flex items-center gap-2 transition-all shrink-0 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-black" />
              <span>Adicionar Novo Livro PDF</span>
            </Link>
          </div>
        </div>
      </div>

      {/* STATS CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Ofensiva de Leitura"
          value={`${streak?.currentStreak || 0} dias`}
          subtitle={`Recorde: ${streak?.longestStreak || 0} dias 🔥`}
          icon={Flame}
          color="amber"
        />

        <StatCard
          title="Tempo Investido"
          value={`${stats?.totalReadingTimeMinutes || 0} min`}
          subtitle={`Aprox. ${Math.round((stats?.totalReadingTimeMinutes || 0) / 60)}h totais`}
          icon={Clock}
          color="indigo"
        />

        <StatCard
          title="Livros Concluídos"
          value={stats?.booksReadThisMonth || 0}
          subtitle={`Hoje: ${stats?.booksReadToday || 0} | Semana: ${stats?.booksReadThisWeek || 0}`}
          icon={BookCheck}
          color="emerald"
        />

        <StatCard
          title="Clubes de Leitura"
          value={`${stats?.totalReadingGroups || 0} ${stats?.totalReadingGroups === 1 ? 'clube' : 'clubes'}`}
          subtitle="Comunidades ativas"
          icon={Users}
          color="purple"
        />

        <StatCard
          title="Total na Biblioteca"
          value={stats?.totalBooks || 0}
          subtitle={`Leitores ativos: ${stats?.totalRegisteredUsers || 1}`}
          icon={BookOpen}
          color="cyan"
        />
      </div>

      {/* MID SECTION: RECENT READING & GRAPH */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* GRAPH PANEL */}
        <div className="lg:col-span-2 p-6 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif-title text-xl font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-400" />
                Tempo de Leitura por Dia (Minutos)
              </h2>
              <p className="text-xs text-gray-400 font-light">Evolução do hábito de leitura registrado no banco</p>
            </div>
            <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20">
              Esta Semana
            </span>
          </div>

          <div className="h-64 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorMin" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#131722',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="min"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorMin)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CONTINUAR LENDO SIDE CARD */}
        <div className="p-6 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">Leitura Atual</span>
            <h3 className="font-serif-title text-xl font-bold text-white mt-1">Continuar de onde parou</h3>
          </div>

          {inProgressBook ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-black/30 border border-white/5">
                <img
                  src={inProgressBook.cover_url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80'}
                  alt={inProgressBook.title}
                  className="w-12 h-16 object-cover rounded-xl shrink-0"
                />
                <div className="flex flex-col truncate text-left">
                  <h4 className="font-serif-title text-sm font-bold text-white truncate">{inProgressBook.title}</h4>
                  <span className="text-[11px] text-gray-400 font-light truncate">{inProgressBook.author}</span>
                  <span className="text-[10px] text-amber-400 font-mono mt-1">
                    Página {inProgressBook.user_progress?.current_page || 1} de {inProgressBook.pages_count}
                  </span>
                </div>
              </div>

              <Link
                to={`/read/${inProgressBook.id}`}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-black text-black" />
                <span>Continuar Lendo</span>
              </Link>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-6 text-center text-gray-400">
              <BookOpen className="w-8 h-8 text-amber-400" />
              <p className="text-xs">Selecione uma obra da biblioteca pública para iniciar sua leitura!</p>
              <Link
                to="/books"
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                Explorar Biblioteca
              </Link>
            </div>
          )}
        </div>

      </div>

      {/* HISTÓRICO DE LIVROS ACESSADOS & AONDE PAROU */}
      <div className="p-6 sm:p-8 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0">
              <History className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-serif-title text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                Histórico de Livros Acessados
              </h2>
              <p className="text-xs text-gray-400 font-light mt-0.5">
                Veja todas as obras que você já leu ou está lendo, e saiba exatamente em qual página parou.
              </p>
            </div>
          </div>

          {/* FILTER TABS */}
          <div className="flex items-center p-1 rounded-2xl bg-black/40 border border-white/10 self-start sm:self-auto shrink-0">
            <button
              onClick={() => setHistoryFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                historyFilter === 'all'
                  ? 'bg-amber-500 text-black shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Todos ({accessedBooks.length})
            </button>
            <button
              onClick={() => setHistoryFilter('in_progress')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                historyFilter === 'in_progress'
                  ? 'bg-amber-500 text-black shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Em Leitura ({accessedBooks.filter((b) => !b.user_progress?.is_completed).length})
            </button>
            <button
              onClick={() => setHistoryFilter('completed')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                historyFilter === 'completed'
                  ? 'bg-amber-500 text-black shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Concluídos ({accessedBooks.filter((b) => b.user_progress?.is_completed).length})
            </button>
          </div>
        </div>

        {/* CARDS GRID OR EMPTY STATE */}
        {filteredHistory.length === 0 ? (
          <div className="p-8 rounded-2xl bg-black/30 border border-white/5 text-center flex flex-col items-center gap-3">
            <History className="w-10 h-10 text-gray-500" />
            <p className="text-sm text-gray-300 font-medium">
              {accessedBooks.length === 0
                ? 'Você ainda não acessou nenhum livro para leitura.'
                : 'Nenhum livro encontrado para este filtro.'}
            </p>
            <p className="text-xs text-gray-500 max-w-md">
              Explore o acervo público ou envie seus livros em PDF para registrar seu progresso de leitura em tempo real.
            </p>
            <Link
              to="/books"
              className="mt-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-xs font-bold transition-all shadow-lg shadow-amber-500/20"
            >
              Explorar Biblioteca
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredHistory.map((book) => {
              const prog = book.user_progress;
              const currentPage = prog?.current_page || 1;
              const totalPages = book.pages_count || 1;
              const pct = Math.min(100, Math.round((currentPage / totalPages) * 100));
              const isDone = prog?.is_completed || currentPage >= totalPages;

              return (
                <div
                  key={book.id}
                  className="p-5 rounded-2xl bg-black/40 border border-white/10 flex flex-col justify-between gap-4 hover:border-amber-500/30 transition-all duration-200 shadow-lg group"
                >
                  <div className="flex items-start gap-4">
                    <div className="relative shrink-0">
                      <img
                        src={
                          book.cover_url ||
                          'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80'
                        }
                        alt={book.title}
                        className="w-16 h-22 object-cover rounded-xl shadow-md border border-white/10 group-hover:scale-105 transition-transform"
                      />
                      {isDone && (
                        <div className="absolute -top-2 -right-2 bg-emerald-500 text-black p-1 rounded-full shadow-md">
                          <CheckCircle className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 truncate">
                        {book.category || 'Geral'}
                      </span>
                      <h3 className="font-serif-title text-base font-bold text-white line-clamp-1 group-hover:text-amber-300 transition-colors mt-0.5">
                        {book.title}
                      </h3>
                      <p className="text-xs text-gray-400 line-clamp-1">{book.author}</p>

                      <div className="mt-2 flex items-center gap-2">
                        {isDone ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1">
                            <CheckCircle className="w-3 h-3 text-emerald-400" />
                            Concluído
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold flex items-center gap-1">
                            <BookOpen className="w-3 h-3 text-amber-400" />
                            Em Leitura
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* PAROU EM (PAGE PROGRESS) */}
                  <div className="p-3 rounded-xl bg-black/30 border border-white/5 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-400 font-medium">Aonde Parou:</span>
                      <span className="font-mono text-amber-300 font-bold">
                        Página {currentPage} de {totalPages} ({pct}%)
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isDone
                            ? 'bg-emerald-400'
                            : 'bg-gradient-to-r from-amber-500 to-amber-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-gray-500 font-light mt-0.5">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-gray-400" />
                        Último acesso:
                      </span>
                      <span className="font-mono">{formatLastRead(prog?.last_read_at)}</span>
                    </div>
                  </div>

                  {/* ACTION BUTTON */}
                  <Link
                    to={`/read/${book.id}`}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md ${
                      isDone
                        ? 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
                        : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black shadow-amber-500/20'
                    }`}
                  >
                    {isDone ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reeler Obra</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-black text-black" />
                        <span>Continuar Leitura</span>
                      </>
                    )}
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* READING GOALS PROGRESS SECTION */}
      <div className="p-6 sm:p-8 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-6">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-serif-title text-xl font-bold text-white">
                Metas de Leitura & Progresso
              </h2>
              <p className="text-xs text-gray-400 font-light">
                Acompanhe o cumprimento dos seus objetivos diários e mensais.
              </p>
            </div>
          </div>
          <Link
            to="/goals"
            className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
          >
            <span>Gerenciar Metas</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {goals.length === 0 ? (
          <div className="p-6 rounded-2xl bg-black/30 border border-white/5 text-center flex flex-col items-center gap-3">
            <Target className="w-8 h-8 text-gray-500" />
            <p className="text-xs text-gray-300 font-medium">
              Você ainda não possui metas de leitura ativas.
            </p>
            <Link
              to="/goals"
              className="px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500 hover:text-black text-amber-300 text-xs font-bold transition-all border border-amber-500/30"
            >
              Definir Nova Meta de Leitura
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {goals.map((goal) => {
              const current =
                goal.target_type === 'books'
                  ? stats?.booksReadThisMonth || 0
                  : stats?.totalReadingTimeMinutes || 0;
              const target = goal.target_value || 1;
              const pct = Math.min(100, Math.round((current / target) * 100));
              const isCompleted = goal.is_completed || current >= target;

              return (
                <div
                  key={goal.id}
                  className="p-4 rounded-2xl bg-black/40 border border-white/10 flex flex-col justify-between gap-3"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                        {goal.timeframe === 'daily'
                          ? 'Meta Diária'
                          : goal.timeframe === 'weekly'
                            ? 'Meta Semanal'
                            : 'Meta Mensal'}
                      </span>
                      {isCompleted && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1">
                          <CheckCircle className="w-3 h-3 text-emerald-400" />
                          Concluída
                        </span>
                      )}
                    </div>

                    <h4 className="font-serif-title font-bold text-sm text-white line-clamp-1">
                      {goal.title || (goal.target_type === 'books' ? `Ler ${target} livros` : `Ler ${target} minutos`)}
                    </h4>

                    <div className="flex items-center justify-between text-xs text-gray-400 font-mono mt-1">
                      <span>Progresso:</span>
                      <span className="text-amber-300 font-bold">
                        {current} / {target} {goal.target_type === 'books' ? 'obras' : 'min'}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden mt-1">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${isCompleted ? 'bg-emerald-400' : 'bg-gradient-to-r from-amber-500 to-amber-400'
                          }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <span className="text-[10px] text-gray-500 text-right font-mono">
                    {pct}% atingido
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* RECENT BOOKS GRID */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif-title text-2xl font-bold text-white">Livros Adicionados Recentes</h2>
            <p className="text-xs text-gray-400 font-light">Disponíveis para todos os leitores na plataforma</p>
          </div>
          <Link
            to="/books"
            className="text-xs text-amber-400 font-semibold hover:underline flex items-center gap-1"
          >
            <span>Ver Todos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {recentBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </div>

      {/* BADGES MODAL */}
      {showBadgesModal && (
        <BadgesModal
          unlockedBadgeCodes={unlockedBadges}
          onClose={() => setShowBadgesModal(false)}
          userStats={{
            totalPagesRead: stats?.totalReadingTimeMinutes ? Math.round(stats.totalReadingTimeMinutes * 1.5) : 0,
            streakDays: streak?.currentStreak || 0,
            certificatesCount: stats?.booksReadThisMonth || 0,
          }}
        />
      )}

    </div>
  );
};
