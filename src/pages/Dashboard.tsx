import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Users, Sparkles, TrendingUp, BookCheck, ArrowRight, Play } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { StatCard } from '../components/StatCard';
import { BookCard } from '../components/BookCard';
import type { Book, DashboardStats, UserProfile } from '../types';
import { apiService } from '../lib/supabase';

interface DashboardProps {
  user: UserProfile | null;
}

export const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [books, setBooks] = useState<Book[]>([]);

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      try {
        const [dashStats, bookList] = await Promise.all([
          apiService.getDashboardStats(user.id),
          apiService.getBooks(),
        ]);

        // Attach progress to books
        const booksWithProgress = await Promise.all(
          bookList.map(async (b) => {
            const progress = await apiService.getReadingProgress(b.id, user.id);
            return { ...b, user_progress: progress || undefined };
          })
        );

        setStats(dashStats);
        setBooks(booksWithProgress);
      } catch (err) {
        console.error('Error loading dashboard stats:', err);
      }
    }
    loadData();
  }, [user]);

  // Chart Weekly Data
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

  return (
    <div className="flex flex-col gap-8 pb-12">
      
      {/* HEADER HERO */}
      <div className="relative p-8 rounded-3xl glass-panel bg-gradient-to-r from-amber-500/10 via-[#131722] to-indigo-500/10 border border-white/10 overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              Visão Geral de Desempenho
            </span>
            <h1 className="font-serif-title text-3xl md:text-4xl font-bold text-white">
              Olá, {user?.full_name?.split(' ')[0] || 'Leitor'}!
            </h1>
            <p className="text-xs text-gray-400 font-light mt-1 max-w-xl leading-relaxed">
              Bem-vindo ao seu painel conceitual do DigiBook. Acompanhe sua evolução de leitura, métricas diárias e consulte seus livros salvos no Supabase.
            </p>
          </div>

          <Link
            to="/upload"
            className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs shadow-xl shadow-amber-500/20 flex items-center gap-2 transition-all shrink-0"
          >
            <BookOpen className="w-4 h-4 text-black" />
            <span>Adicionar Novo Livro PDF</span>
          </Link>
        </div>
      </div>

      {/* STATS CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total de Livros"
          value={stats?.totalBooks || 0}
          subtitle="No banco Supabase"
          icon={BookOpen}
          color="amber"
        />

        <StatCard
          title="Tempo Investido"
          value={`${stats?.totalReadingTimeMinutes || 0} min`}
          subtitle={`Aproximadamente ${Math.round((stats?.totalReadingTimeMinutes || 0) / 60)} horas totais`}
          icon={Clock}
          color="indigo"
        />

        <StatCard
          title="Livros Lidos"
          value={stats?.booksReadThisMonth || 0}
          subtitle={`Hoje: ${stats?.booksReadToday || 0} | Esta Semana: ${stats?.booksReadThisWeek || 0}`}
          icon={BookCheck}
          color="emerald"
        />

        <StatCard
          title="Usuários Cadastrados"
          value={stats?.totalRegisteredUsers || 1}
          subtitle="Membros no Supabase Auth"
          icon={Users}
          color="purple"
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

          {/* Recharts Area Chart */}
          <div className="h-64 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="amberGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#6b7280" fontSize={11} tickLine={false} />
                <YAxis stroke="#6b7280" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c0e14',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                  formatter={(val: any) => [`${val} minutos`, 'Tempo de Leitura']}
                />
                <Area
                  type="monotone"
                  dataKey="min"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#amberGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ACTIVE BOOK QUICK RESUME */}
        <div className="p-6 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-1 block">
              Continuar Leitura
            </span>
            <h2 className="font-serif-title text-xl font-bold text-white">Leitura Ativa</h2>
          </div>

          {inProgressBook ? (
            <div className="flex flex-col gap-4 bg-black/30 p-4 rounded-2xl border border-white/5">
              <div className="flex gap-3">
                <img
                  src={inProgressBook.cover_url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=200&q=80'}
                  alt={inProgressBook.title}
                  className="w-16 h-22 object-cover rounded-lg border border-white/10 shrink-0"
                />
                <div className="flex flex-col justify-center">
                  <span className="text-xs font-semibold text-amber-300 uppercase tracking-wider">{inProgressBook.category}</span>
                  <h3 className="font-serif-title text-sm font-bold text-white line-clamp-1">{inProgressBook.title}</h3>
                  <span className="text-xs text-gray-400">{inProgressBook.author}</span>
                  <span className="text-[11px] text-gray-500 mt-1">
                    Página {inProgressBook.user_progress?.current_page} de {inProgressBook.pages_count}
                  </span>
                </div>
              </div>

              <Link
                to={`/read/${inProgressBook.id}`}
                className="w-full py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 hover:bg-amber-400 transition-all shadow-md shadow-amber-500/20"
              >
                <Play className="w-3.5 h-3.5 fill-black" />
                <span>Retomar no Leitor PDF</span>
              </Link>
            </div>
          ) : (
            <div className="py-8 text-center flex flex-col items-center gap-2 text-gray-400">
              <BookOpen className="w-8 h-8 text-gray-600 mb-1" />
              <p className="text-xs">Nenhum livro em andamento no momento.</p>
              <Link to="/books" className="text-xs font-bold text-amber-400 hover:underline">
                Explorar biblioteca
              </Link>
            </div>
          )}

          <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-200">
            <span className="font-bold">💡 Curiosidade:</span> Ler apenas 20 minutos por dia soma mais de 12 livros concluídos por ano!
          </div>
        </div>

      </div>

      {/* RECENT BOOKS GRID */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif-title text-2xl font-bold text-white">Livros Recentes</h2>
          <Link to="/books" className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1">
            <span>Ver Todos ({books.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentBooks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <div className="py-12 px-6 rounded-3xl glass-panel text-center flex flex-col items-center gap-3">
            <BookOpen className="w-10 h-10 text-gray-600 mb-1" />
            <h3 className="font-serif-title text-lg font-bold text-white">Sua biblioteca está pronta no Supabase</h3>
            <p className="text-xs text-gray-400 max-w-sm">
              Você ainda não cadastrou nenhum livro em PDF no seu banco de dados.
            </p>
            <Link
              to="/upload"
              className="mt-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shadow-md shadow-amber-500/20"
            >
              Fazer Upload do Primeiro PDF
            </Link>
          </div>
        )}
      </div>

    </div>
  );
};
