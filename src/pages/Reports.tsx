import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  TrendingUp,
  Clock,
  BookCheck,
  Award,
  Users,
  Download,
  CheckCircle,
  PieChart as PieIcon,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { UserProfile, DashboardStats, Book } from '../types';
import { apiService } from '../lib/supabase';
import { CertificateModal } from '../components/CertificateModal';

interface ReportsProps {
  user: UserProfile | null;
}

type PeriodFilter = 'month' | 'quarter' | 'year' | 'all';

export const Reports: React.FC<ReportsProps> = ({ user }) => {
  const reportRef = useRef<HTMLDivElement | null>(null);
  const [period, setPeriod] = useState<PeriodFilter>('month');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [completedBooks, setCompletedBooks] = useState<Book[]>([]);
  const [selectedCertBook, setSelectedCertBook] = useState<Book | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    async function loadReportData() {
      if (!user) return;
      try {
        const [dashStats, bookList] = await Promise.all([
          apiService.getDashboardStats(user.id),
          apiService.getBooks(),
        ]);

        const booksWithProgress = await Promise.all(
          bookList.map(async (b) => {
            const progress = await apiService.getReadingProgress(b.id, user.id);
            return { ...b, user_progress: progress || undefined };
          })
        );

        setStats(dashStats);
        setBooks(booksWithProgress);

        const completed = booksWithProgress.filter(
          (b) => b.user_progress && (b.user_progress.is_completed || b.user_progress.current_page >= b.pages_count)
        );
        setCompletedBooks(completed);
      } catch (err) {
        console.error('Error loading report data:', err);
      }
    }
    loadReportData();
  }, [user]);

  if (!user) return null;

  // Monthly / Period activity graph data
  const monthlyData = [
    { name: 'Jan', min: 120, livros: 1 },
    { name: 'Fev', min: 180, livros: 2 },
    { name: 'Mar', min: 240, livros: 3 },
    { name: 'Abr', min: 310, livros: 2 },
    { name: 'Mai', min: 290, livros: 3 },
    { name: 'Jun', min: 420, livros: 4 },
    { name: 'Jul', min: 380, livros: 3 },
    { name: 'Ago', min: stats?.totalReadingTimeMinutes || 450, livros: completedBooks.length || 4 },
  ];

  // Category distribution data
  const categoryCounts: Record<string, number> = {};
  books.forEach((b) => {
    const cat = b.category || 'Outros';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });

  const categoryColors = ['#f59e0b', '#6366f1', '#10b981', '#ec4899', '#8b5cf6', '#06b6d4', '#f97316'];
  const pieData = Object.keys(categoryCounts).map((cat, idx) => ({
    name: cat,
    value: categoryCounts[cat],
    color: categoryColors[idx % categoryColors.length],
  }));

  const handleExportPDF = async () => {
    if (!reportRef.current || isExporting) return;
    setIsExporting(true);

    try {
      const element = reportRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#0c0e14',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png', 1.0);
      const imgWidth = 1200;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation: imgHeight > imgWidth ? 'portrait' : 'landscape',
        unit: 'px',
        format: [imgWidth, imgHeight],
        compress: true,
      });

      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight, undefined, 'FAST');
      const dateStr = new Date().toISOString().split('T')[0];
      pdf.save(`Relatorio_Leitura_DigiBook_${dateStr}.pdf`);
    } catch (err) {
      console.error('Erro ao exportar relatorio em PDF:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const totalReadingHours = stats?.totalReadingTimeMinutes
    ? (stats.totalReadingTimeMinutes / 60).toFixed(1)
    : '0';

  return (
    <div ref={reportRef} className="flex flex-col gap-8 pb-16 max-w-6xl mx-auto p-4 sm:p-6 bg-[#0b0d12] rounded-3xl">
      {/* HEADER TOOLBAR */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between glass-panel p-6 sm:p-8 rounded-3xl bg-[#131722] border border-white/10 shadow-xl gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="p-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-bold flex items-center gap-1">
                <BarChart3 className="w-3.5 h-3.5" />
                Relatórios Detalhados
              </span>
            </div>
            <h1 className="font-serif-title text-2xl sm:text-3xl font-bold text-white mt-1">
              Desempenho & Estatísticas de Leitura
            </h1>
            <p className="text-xs text-gray-400 font-light mt-0.5">
              Análise completa de livros concluídos, tempo investido, categorias e certificados acumulados.
            </p>
          </div>
        </div>

        {/* PERIOD FILTERS & PRINT ACTION */}
        <div className="flex items-center gap-2 flex-wrap self-stretch sm:self-auto">
          <div className="flex items-center gap-1 bg-black/40 p-1 rounded-2xl border border-white/10">
            <button
              onClick={() => setPeriod('month')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                period === 'month' ? 'bg-amber-500 text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              Este Mês
            </button>
            <button
              onClick={() => setPeriod('quarter')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                period === 'quarter' ? 'bg-amber-500 text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              3 Meses
            </button>
            <button
              onClick={() => setPeriod('year')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                period === 'year' ? 'bg-amber-500 text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              Este Ano
            </button>
            <button
              onClick={() => setPeriod('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                period === 'all' ? 'bg-amber-500 text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              Tudo
            </button>
          </div>

          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold text-xs flex items-center gap-2 border border-indigo-500/30 transition-all cursor-pointer disabled:opacity-50 shadow-lg shadow-indigo-500/20"
          >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{isExporting ? 'Gerando PDF...' : 'Exportar Relatório em PDF'}</span>
          </button>
        </div>
      </div>

      {/* TOP METRIC CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-1">
          <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-400" />
            Tempo Investido
          </span>
          <span className="font-serif-title text-3xl font-bold text-white mt-1">
            {totalReadingHours} <span className="text-base text-gray-400 font-sans font-normal">horas</span>
          </span>
          <span className="text-[11px] text-gray-500 font-light mt-0.5">
            Total de {stats?.totalReadingTimeMinutes || 0} minutos
          </span>
        </div>

        <div className="p-5 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-1">
          <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
            <BookCheck className="w-4 h-4 text-emerald-400" />
            Livros Concluídos
          </span>
          <span className="font-serif-title text-3xl font-bold text-emerald-400 mt-1">
            {completedBooks.length}
          </span>
          <span className="text-[11px] text-gray-500 font-light mt-0.5">
            {stats?.booksReadThisMonth || 0} obras este mês
          </span>
        </div>

        <div className="p-5 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-1">
          <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-300" />
            Certificados Oficiais
          </span>
          <span className="font-serif-title text-3xl font-bold text-amber-300 mt-1">
            {completedBooks.length}
          </span>
          <span className="text-[11px] text-gray-500 font-light mt-0.5">
            Emissão PDF e WhatsApp
          </span>
        </div>

        <div className="p-5 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-1">
          <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-4 h-4 text-indigo-400" />
            Clubes Conectados
          </span>
          <span className="font-serif-title text-3xl font-bold text-white mt-1">
            {stats?.totalReadingGroups || 0}
          </span>
          <span className="text-[11px] text-gray-500 font-light mt-0.5">
            Leitura conjunta ativa
          </span>
        </div>
      </div>

      {/* GRAPH ROW 1: MONTHLY TIME & BOOKS COMPLETED */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif-title text-lg font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-400" />
                Histórico de Leitura (Minutos por Mês)
              </h2>
              <p className="text-xs text-gray-400 font-light">
                Consistência e evolução mensal dos seus minutos dedicados aos livros.
              </p>
            </div>
          </div>

          <div className="h-64 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="reportGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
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
                  name="Minutos Lidos"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#reportGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CATEGORIES PIE CHART */}
        <div className="p-6 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-4">
          <div>
            <h2 className="font-serif-title text-lg font-bold text-white flex items-center gap-2">
              <PieIcon className="w-5 h-5 text-indigo-400" />
              Distribuição por Categoria
            </h2>
            <p className="text-xs text-gray-400 font-light">Proporção dos gêneros lidos</p>
          </div>

          {pieData.length > 0 ? (
            <div className="h-48 w-full relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#131722',
                      borderColor: 'rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-gray-500">Sem categorias gravadas</div>
          )}

          <div className="flex flex-wrap gap-2 mt-auto pt-2 border-t border-white/5">
            {pieData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5 text-[11px] text-gray-300">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span>{item.name} ({item.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* DETAILED TABLE OF COMPLETED BOOKS & CERTIFICATES */}
      <div className="p-6 sm:p-8 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-6">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="font-serif-title text-xl font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              Relatório de Obras Concluídas & Certificados
            </h2>
            <p className="text-xs text-gray-400 font-light">
              Lista histórica de livros finalizados com opção de emissão de certificados oficiais.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
            {completedBooks.length} Livro(s) Finalizado(s)
          </span>
        </div>

        {completedBooks.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400 flex flex-col items-center gap-2">
            <BookCheck className="w-8 h-8 text-gray-600" />
            <span>Nenhum livro concluído até o momento.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-gray-400 uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Obra / Título</th>
                  <th className="py-3 px-4">Autor</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Páginas</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-gray-200">
                {completedBooks.map((book) => (
                  <tr key={book.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4 font-bold text-white flex items-center gap-3">
                      <img
                        src={book.cover_url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80'}
                        alt={book.title}
                        className="w-8 h-11 object-cover rounded border border-white/10 shrink-0"
                      />
                      <span>{book.title}</span>
                    </td>
                    <td className="py-3 px-4 text-gray-400">{book.author}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-white/5 text-amber-300 border border-amber-500/20 text-[10px]">
                        {book.category || 'Geral'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">{book.pages_count} págs</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1 w-max">
                        <CheckCircle className="w-3 h-3 text-emerald-400" />
                        100% LIDO
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedCertBook(book)}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500 hover:text-black text-amber-300 font-bold text-xs transition-all cursor-pointer border border-amber-500/30 flex items-center gap-1.5 ml-auto"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Ver Certificado</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CERTIFICATE MODAL */}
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
