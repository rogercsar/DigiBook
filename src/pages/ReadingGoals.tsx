import React, { useEffect, useState } from 'react';
import { 
  Target, Plus, CheckCircle, Clock, FileText, BookOpen, Trash2, Edit3, X, Save, 
  Calendar, Layers, Trophy, AlertCircle, Sparkles, Filter, Check
} from 'lucide-react';
import type { Book, GoalTimeframe, GoalType, ReadingGoal, UserProfile } from '../types';
import { apiService } from '../lib/supabase';
import confetti from 'canvas-confetti';

interface ReadingGoalsProps {
  user: UserProfile | null;
}

interface GoalWithProgress extends ReadingGoal {
  currentProgress: number;
  percentage: number;
  isCompletedNow: boolean;
}

export const ReadingGoals: React.FC<ReadingGoalsProps> = ({ user }) => {
  const [goals, setGoals] = useState<GoalWithProgress[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);

  // Form State
  const [goalTitle, setGoalTitle] = useState('');
  const [timeframe, setTimeframe] = useState<GoalTimeframe>('daily');
  const [targetType, setTargetType] = useState<GoalType>('time');
  const [targetValue, setTargetValue] = useState<number>(30);
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);

  // Delete Modal State
  const [deletingGoalId, setDeletingGoalId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [user]);

  async function loadData() {
    if (!user) return;
    setIsLoading(true);
    try {
      const fetchedBooks = await apiService.getBooks();
      setBooks(fetchedBooks);

      const catList = await apiService.getCategories();
      setCategories(['Todas', ...catList]);

      const fetchedGoals = await apiService.getReadingGoals(user.id);
      
      // Calculate live progress for each goal
      const computed = await Promise.all(
        fetchedGoals.map(async (g) => {
          const { current, percentage, isCompleted } = await apiService.calculateGoalProgress(g, user.id);
          return {
            ...g,
            currentProgress: current,
            percentage,
            isCompletedNow: isCompleted,
          };
        })
      );

      setGoals(computed);

      if (computed.some((g) => g.isCompletedNow)) {
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
      }
    } catch (err) {
      console.error('Error loading reading goals:', err);
    } finally {
      setIsLoading(false);
    }
  }

  // Reset Modal Form
  const openCreateModal = () => {
    setEditingGoalId(null);
    setGoalTitle('');
    setTimeframe('daily');
    setTargetType('time');
    setTargetValue(30);
    setSelectedCategory('Todas');
    setSelectedBookIds([]);
    setShowModal(true);
  };

  const openEditModal = (goal: GoalWithProgress) => {
    setEditingGoalId(goal.id);
    setGoalTitle(goal.title);
    setTimeframe(goal.timeframe);
    setTargetType(goal.target_type);
    setTargetValue(goal.target_value);
    setSelectedCategory(goal.category || 'Todas');
    setSelectedBookIds(goal.book_ids || []);
    setShowModal(true);
  };

  const handleToggleBook = (bookId: string) => {
    if (selectedBookIds.includes(bookId)) {
      setSelectedBookIds(selectedBookIds.filter((id) => id !== bookId));
    } else {
      setSelectedBookIds([...selectedBookIds, bookId]);
    }
  };

  const handleSelectAllCategoryBooks = () => {
    const categoryBooks = selectedCategory === 'Todas'
      ? books
      : books.filter((b) => b.category === selectedCategory);
    
    const catBookIds = categoryBooks.map((b) => b.id);
    setSelectedBookIds(catBookIds);
  };

  const handleClearBookSelection = () => {
    setSelectedBookIds([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Auto title if empty
    const timeframeMap: Record<GoalTimeframe, string> = {
      daily: 'Diária',
      weekly: 'Semanal',
      monthly: 'Mensal',
      annual: 'Anual',
    };
    const typeMap: Record<GoalType, string> = {
      time: 'Minutos',
      pages: 'Páginas',
      books: 'Livros',
    };

    const defaultTitle = goalTitle.trim() || `${targetValue} ${typeMap[targetType]} (${timeframeMap[timeframe]})`;

    if (editingGoalId) {
      await apiService.updateReadingGoal(editingGoalId, {
        title: defaultTitle,
        timeframe,
        target_type: targetType,
        target_value: targetValue,
        category: selectedCategory,
        book_ids: selectedBookIds,
      });
    } else {
      await apiService.createReadingGoal({
        user_id: user.id,
        title: defaultTitle,
        timeframe,
        target_type: targetType,
        target_value: targetValue,
        category: selectedCategory,
        book_ids: selectedBookIds,
      });
    }

    setShowModal(false);
    loadData();
  };

  const handleDelete = async () => {
    if (!deletingGoalId) return;
    await apiService.deleteReadingGoal(deletingGoalId);
    setDeletingGoalId(null);
    loadData();
  };

  // Filter books in modal by selected category
  const filteredCategoryBooks = selectedCategory === 'Todas'
    ? books
    : books.filter((b) => b.category === selectedCategory);

  const completedGoalsCount = goals.filter((g) => g.isCompletedNow || g.is_completed).length;
  const activeGoalsCount = goals.length - completedGoalsCount;

  const timeframeLabels: Record<GoalTimeframe, { label: string; bg: string; text: string }> = {
    daily: { label: 'Diária', bg: 'bg-emerald-500/15 border-emerald-500/30', text: 'text-emerald-400' },
    weekly: { label: 'Semanal', bg: 'bg-indigo-500/15 border-indigo-500/30', text: 'text-indigo-400' },
    monthly: { label: 'Mensal', bg: 'bg-amber-500/15 border-amber-500/30', text: 'text-amber-400' },
    annual: { label: 'Anual', bg: 'bg-purple-500/15 border-purple-500/30', text: 'text-purple-400' },
  };

  const typeIcons: Record<GoalType, { icon: any; unit: string }> = {
    time: { icon: Clock, unit: 'min' },
    pages: { icon: FileText, unit: 'págs' },
    books: { icon: BookOpen, unit: 'obras' },
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-12">
      
      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 glass-panel p-6 rounded-3xl bg-[#131722] border border-white/10 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5 shadow-lg shadow-amber-500/20 flex items-center justify-center shrink-0">
            <div className="w-full h-full bg-[#0c0e14] rounded-[14px] flex items-center justify-center">
              <Target className="w-6 h-6 text-amber-400" />
            </div>
          </div>
          <div>
            <h1 className="font-serif-title text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              Metas de Leitura
            </h1>
            <p className="text-xs text-gray-400 font-light mt-0.5">
              Defina seus objetivos por tempo, páginas e livros em qualquer categoria da sua biblioteca.
            </p>
          </div>
        </div>

        <button
          onClick={openCreateModal}
          className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-black" />
          <span>Criar Nova Meta</span>
        </button>
      </div>

      {/* METRICS STATS BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        <div className="glass-panel p-5 rounded-2xl bg-[#131722]/80 border border-white/10 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-light">Total de Metas</span>
            <h3 className="text-xl font-bold text-white">{goals.length}</h3>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl bg-[#131722]/80 border border-white/10 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-light">Metas Concluídas</span>
            <h3 className="text-xl font-bold text-emerald-400">{completedGoalsCount}</h3>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl bg-[#131722]/80 border border-white/10 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-light">Metas em Andamento</span>
            <h3 className="text-xl font-bold text-indigo-300">{activeGoalsCount}</h3>
          </div>
        </div>

      </div>

      {/* GOALS GRID */}
      {isLoading ? (
        <div className="flex justify-center items-center py-20 text-gray-400 gap-3">
          <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs">Carregando suas metas de leitura...</span>
        </div>
      ) : goals.length === 0 ? (
        <div className="glass-panel p-12 rounded-3xl bg-[#131722] border border-white/10 text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
            <Target className="w-7 h-7" />
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h3 className="font-serif-title text-lg font-bold text-white">Nenhuma meta configurada</h3>
            <p className="text-xs text-gray-400 leading-relaxed font-light">
              Crie metas de leitura diárias, semanais, mensais ou anuais para manter o foco e acompanhar sua evolução na leitura.
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition-all cursor-pointer mt-2"
          >
            <Plus className="w-4 h-4" />
            <span>Criar Primeira Meta</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {goals.map((goal) => {
            const timeConfig = timeframeLabels[goal.timeframe];
            const typeConfig = typeIcons[goal.target_type];
            const Icon = typeConfig.icon;

            return (
              <div
                key={goal.id}
                className="glass-panel p-6 rounded-2xl bg-[#131722] border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between gap-5 relative overflow-hidden"
              >
                {/* TOP BAR */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${timeConfig.bg} ${timeConfig.text}`}>
                        {timeConfig.label}
                      </span>
                      {goal.category && goal.category !== 'Todas' && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-black/60 text-amber-300 border border-amber-500/30">
                          {goal.category}
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif-title text-base font-bold text-white line-clamp-2 leading-snug">
                      {goal.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEditModal(goal)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-amber-400 hover:bg-white/5 transition-colors cursor-pointer"
                      title="Editar Meta"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeletingGoalId(goal.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                      title="Excluir Meta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* PROGRESS METRICS & BAR */}
                <div className="flex flex-col gap-2.5 my-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-400 flex items-center gap-1.5 font-medium">
                      <Icon className="w-4 h-4 text-amber-400" />
                      <span>{goal.currentProgress} / {goal.target_value} {typeConfig.unit}</span>
                    </span>
                    <span className={`font-bold ${goal.isCompletedNow ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {goal.percentage}%
                    </span>
                  </div>

                  {/* PROGRESS TRACK */}
                  <div className="w-full h-2.5 rounded-full bg-black/50 border border-white/5 overflow-hidden p-0.5">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        goal.isCompletedNow
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-300 shadow-md shadow-emerald-500/30'
                          : 'bg-gradient-to-r from-amber-500 to-amber-300 shadow-md shadow-amber-500/20'
                      }`}
                      style={{ width: `${goal.percentage}%` }}
                    />
                  </div>
                </div>

                {/* FOOTER STATUS */}
                <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[11px]">
                  {goal.isCompletedNow ? (
                    <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                      <CheckCircle className="w-4 h-4" />
                      <span>Meta Concluída! 🎉</span>
                    </span>
                  ) : (
                    <span className="text-gray-400 font-light">
                      Faltam {Math.max(0, goal.target_value - goal.currentProgress)} {typeConfig.unit} para concluir
                    </span>
                  )}

                  {goal.book_ids && goal.book_ids.length > 0 && (
                    <span className="text-gray-400 font-mono text-[10px]" title="Livros vinculados a esta meta">
                      {goal.book_ids.length} {goal.book_ids.length === 1 ? 'livro' : 'livros'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="glass-panel p-6 sm:p-8 rounded-3xl bg-[#131722] border border-white/15 w-full max-w-2xl flex flex-col gap-6 shadow-2xl relative text-left my-auto animate-fadeIn">
            
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-serif-title text-xl font-bold text-white flex items-center gap-2.5">
                <Target className="w-5 h-5 text-amber-400" />
                <span>{editingGoalId ? 'Editar Meta de Leitura' : 'Criar Nova Meta de Leitura'}</span>
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              
              {/* GOAL TITLE */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Título / Nome da Meta (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ex: Ler 30 min por dia, 50 páginas semanais..."
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>

              {/* TIMEFRAME & TARGET TYPE GRID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* TIMEFRAME SELECTOR */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    <span>Período da Meta *</span>
                  </label>
                  <select
                    value={timeframe}
                    onChange={(e) => setTimeframe(e.target.value as GoalTimeframe)}
                    className="w-full bg-[#0c0e14] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-amber-300 focus:outline-none focus:border-amber-500/50 cursor-pointer font-semibold"
                  >
                    <option value="daily" className="bg-[#131722] text-white">Diária (Todo dia)</option>
                    <option value="weekly" className="bg-[#131722] text-white">Semanal (Por semana)</option>
                    <option value="monthly" className="bg-[#131722] text-white">Mensal (Por mês)</option>
                    <option value="annual" className="bg-[#131722] text-white">Anual (Por ano)</option>
                  </select>
                </div>

                {/* TARGET TYPE SELECTOR */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Métrica do Objetivo *</span>
                  </label>
                  <select
                    value={targetType}
                    onChange={(e) => setTargetType(e.target.value as GoalType)}
                    className="w-full bg-[#0c0e14] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-amber-300 focus:outline-none focus:border-amber-500/50 cursor-pointer font-semibold"
                  >
                    <option value="time" className="bg-[#131722] text-white">Tempo de Leitura (Minutos)</option>
                    <option value="pages" className="bg-[#131722] text-white">Páginas Lidas (Número de págs)</option>
                    <option value="books" className="bg-[#131722] text-white">Livros Concluídos (Obras lidas)</option>
                  </select>
                </div>

              </div>

              {/* TARGET VALUE INPUT */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">
                  Objetivo / Quantidade ({targetType === 'time' ? 'Minutos' : targetType === 'pages' ? 'Páginas' : 'Livros'}) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={targetValue}
                  onChange={(e) => setTargetValue(Number(e.target.value))}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-bold"
                />
              </div>

              {/* CATEGORY FILTER SELECTOR */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-amber-400" />
                  <span>Filtrar por Categoria *</span>
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setSelectedBookIds([]); // Reset selection when category changes
                  }}
                  className="w-full bg-[#0c0e14] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50 cursor-pointer font-medium"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#131722] text-white">
                      {cat === 'Todas' ? 'Todas as Categorias' : cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* SPECIFIC BOOKS SELECTION IN CATEGORY */}
              <div className="flex flex-col gap-2 p-4 rounded-2xl bg-black/30 border border-white/5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-gray-300">
                    Livros Vinculados à Meta ({selectedBookIds.length > 0 ? `${selectedBookIds.length} selecionados` : 'Todos da categoria'})
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAllCategoryBooks}
                      className="text-[11px] text-amber-400 hover:underline font-medium cursor-pointer"
                    >
                      Selecionar Todos
                    </button>
                    <span className="text-gray-600 text-xs">•</span>
                    <button
                      type="button"
                      onClick={handleClearBookSelection}
                      className="text-[11px] text-gray-400 hover:underline font-medium cursor-pointer"
                    >
                      Limpar
                    </button>
                  </div>
                </div>

                {filteredCategoryBooks.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">Nenhum livro cadastrado nesta categoria.</p>
                ) : (
                  <div className="max-h-40 overflow-y-auto flex flex-col gap-1.5 pr-2 custom-scrollbar">
                    {filteredCategoryBooks.map((bk) => {
                      const isSelected = selectedBookIds.includes(bk.id);
                      return (
                        <div
                          key={bk.id}
                          onClick={() => handleToggleBook(bk.id)}
                          className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                              : 'bg-white/5 border-white/5 text-gray-300 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span className="font-semibold truncate">{bk.title}</span>
                            <span className="text-[10px] text-gray-400 font-light hidden sm:inline">({bk.author})</span>
                          </div>

                          <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            isSelected ? 'bg-amber-500 border-amber-500 text-black' : 'border-white/20'
                          }`}>
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex items-center gap-3 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-300 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4 text-black" />
                  <span>{editingGoalId ? 'Salvar Alterações' : 'Criar Meta'}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingGoalId && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel p-6 rounded-3xl bg-[#131722] border border-red-500/30 w-full max-w-sm flex flex-col gap-4 text-center shadow-2xl">
            <div className="w-10 h-10 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5" />
            </div>
            
            <h3 className="font-serif-title text-lg font-bold text-white">Excluir Meta?</h3>
            <p className="text-xs text-gray-400">
              Tem certeza que deseja remover esta meta de leitura da sua conta?
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeletingGoalId(null)}
                className="flex-1 py-2 rounded-xl bg-white/5 text-xs text-gray-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="flex-1 py-2 rounded-xl bg-red-500 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Sim, Excluir</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
