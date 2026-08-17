import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, Layers, Play, Pause, RefreshCw, Trash2, CheckCircle2, 
  AlertCircle, BookOpen, Check, Plus
} from 'lucide-react';
import type { UserProfile, UploadQueueItem } from '../types';
import { parsePDFFile } from '../lib/pdfUtils';
import { parseEPUBFile } from '../lib/epubUtils';
import { apiService } from '../lib/supabase';
import confetti from 'canvas-confetti';

interface BatchUploadQueueProps {
  user: UserProfile | null;
  categories: string[];
  onUploadCompleted?: () => void;
}

export const BatchUploadQueue: React.FC<BatchUploadQueueProps> = ({
  user,
  categories,
  onUploadCompleted,
}) => {
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [isQueueRunning, setIsQueueRunning] = useState(false);
  const [defaultCategory, setDefaultCategory] = useState<string>(categories[0] || 'Outros');
  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'completed' | 'error'>('all');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryList, setCategoryList] = useState<string[]>(categories);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isRunningRef = useRef(false);
  const queueRef = useRef<UploadQueueItem[]>([]);

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  useEffect(() => {
    setCategoryList(categories);
    if (categories.length > 0 && !categories.includes(defaultCategory)) {
      setDefaultCategory(categories[0]);
    }
  }, [categories]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    const cleanName = newCategoryName.trim();
    const updated = await apiService.addCategory(cleanName);
    setCategoryList(updated);
    setDefaultCategory(cleanName);
    setNewCategoryName('');
    setShowAddCategory(false);
  };

  // Add Files to Queue
  const handleAddFiles = (fileList: FileList | File[]) => {
    const filesArray = Array.from(fileList);
    const newQueueItems: UploadQueueItem[] = [];

    for (const file of filesArray) {
      const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
      const isEpub = file.name.toLowerCase().endsWith('.epub') || file.type === 'application/epub+zip';

      if (!isPdf && !isEpub) continue;

      const format: 'pdf' | 'epub' = isEpub ? 'epub' : 'pdf';
      const cleanTitle = file.name.replace(/\.(pdf|epub)$/i, '').replace(/[-_]/g, ' ');

      newQueueItems.push({
        id: 'q_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
        file,
        fileName: file.name,
        fileSize: file.size,
        format,
        title: cleanTitle,
        author: 'Autor Desconhecido',
        category: defaultCategory,
        status: 'pending',
        progress: 0,
        addedAt: new Date().toISOString(),
      });
    }

    if (newQueueItems.length > 0) {
      setQueue((prev) => [...prev, ...newQueueItems]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleAddFiles(e.target.files);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleAddFiles(e.dataTransfer.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // Sequential Queue Worker Loop
  const startQueueWorker = async () => {
    if (isRunningRef.current || !user) return;
    isRunningRef.current = true;
    setIsQueueRunning(true);

    while (isRunningRef.current) {
      // Find next pending or retryable error item
      const currentList = queueRef.current;
      const nextItemIndex = currentList.findIndex((item) => item.status === 'pending');

      if (nextItemIndex === -1) {
        // Queue finished or paused
        isRunningRef.current = false;
        setIsQueueRunning(false);
        const hasCompleted = currentList.some((i) => i.status === 'completed');
        if (hasCompleted) {
          confetti({ particleCount: 80, spread: 80, origin: { y: 0.6 } });
          if (onUploadCompleted) onUploadCompleted();
        }
        break;
      }

      const item = currentList[nextItemIndex];

      // Step 1: Parsing
      updateItemState(item.id, { status: 'parsing', progress: 20 });

      try {
        let title = item.title;
        let author = item.author;
        let pagesCount = 1;
        let estimatedReadTimeMin = 5;
        let summary = 'Obra enviada em lote via DiBook.';
        let chunks: { page_number: number; content: string }[] = [];
        let coverUrl = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';

        if (item.format === 'epub') {
          const parsed = await parseEPUBFile(item.file);
          if (parsed.title) title = parsed.title;
          if (parsed.author) author = parsed.author;
          pagesCount = parsed.pagesCount || 1;
          estimatedReadTimeMin = parsed.estimatedReadTimeMin || 5;
          summary = parsed.extractedSummary || summary;
          chunks = parsed.chunks || [];
          if (parsed.coverDataUrl) coverUrl = parsed.coverDataUrl;
        } else {
          const parsed = await parsePDFFile(item.file);
          if (parsed.title) title = parsed.title;
          if (parsed.author) author = parsed.author;
          pagesCount = parsed.pagesCount || 1;
          estimatedReadTimeMin = parsed.estimatedReadTimeMin || 5;
          summary = parsed.extractedSummary || summary;
          chunks = parsed.chunks || [];
          if (parsed.coverDataUrl) coverUrl = parsed.coverDataUrl;
        }

        // Step 2: Uploading File to Storage
        updateItemState(item.id, {
          status: 'uploading',
          progress: 55,
          title,
          author,
          coverUrl,
          pagesCount,
          readTimeMin: estimatedReadTimeMin,
        });

        const filePublicUrl = item.format === 'epub'
          ? await apiService.uploadEPUBToStorage(item.file)
          : await apiService.uploadPDFToStorage(item.file);

        // Step 3: Registering Book Record in DB
        updateItemState(item.id, { progress: 85 });

        const createdBook = await apiService.addBook({
          user_id: user.id,
          title,
          author,
          category: item.category || defaultCategory,
          description: summary,
          summary: summary,
          cover_url: coverUrl,
          file_url: filePublicUrl,
          file_format: item.format,
          pages_count: pagesCount,
          estimated_read_time_min: estimatedReadTimeMin,
          file_size_bytes: item.fileSize,
          is_public: true,
        });

        // Step 4: Save Chunks for RAG Search Algorithm
        if (chunks && chunks.length > 0) {
          await apiService.saveBookChunks(createdBook.id, chunks);
        }

        // Completed!
        updateItemState(item.id, { status: 'completed', progress: 100 });
      } catch (err: any) {
        console.error(`Erro ao processar livro ${item.fileName}:`, err);
        updateItemState(item.id, {
          status: 'error',
          progress: 0,
          errorMsg: err.message || 'Falha ao processar e enviar o livro.',
        });
      }
    }
  };

  const pauseQueueWorker = () => {
    isRunningRef.current = false;
    setIsQueueRunning(false);
  };

  const retryFailedItems = () => {
    setQueue((prev) =>
      prev.map((item) =>
        item.status === 'error' ? { ...item, status: 'pending', progress: 0, errorMsg: undefined } : item
      )
    );
    setTimeout(() => {
      startQueueWorker();
    }, 100);
  };

  const updateItemState = (id: string, updates: Partial<UploadQueueItem>) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const removeItem = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCompleted = () => {
    setQueue((prev) => prev.filter((item) => item.status !== 'completed'));
  };

  const clearAll = () => {
    pauseQueueWorker();
    setQueue([]);
  };

  // Queue Statistics
  const totalCount = queue.length;
  const completedCount = queue.filter((i) => i.status === 'completed').length;
  const pendingCount = queue.filter((i) => i.status === 'pending' || i.status === 'parsing' || i.status === 'uploading').length;
  const errorCount = queue.filter((i) => i.status === 'error').length;
  const overallProgressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Filtered Items
  const filteredQueue = queue.filter((item) => {
    if (activeFilter === 'pending') return item.status === 'pending' || item.status === 'parsing' || item.status === 'uploading';
    if (activeFilter === 'completed') return item.status === 'completed';
    if (activeFilter === 'error') return item.status === 'error';
    return true;
  });

  return (
    <div className="flex flex-col gap-6">

      {/* DROPZONE & CONTROLS BANNER */}
      <div
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className="glass-panel p-6 sm:p-8 rounded-3xl bg-[#131722] border-2 border-dashed border-white/15 hover:border-amber-500/40 transition-all flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden group"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf, .epub, application/pdf, application/epub+zip"
          onChange={handleFileChange}
          className="absolute inset-0 opacity-0 cursor-pointer z-10"
        />

        <div className="flex items-center gap-4 z-0">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <Layers className="w-7 h-7" />
          </div>
          <div className="flex flex-col">
            <h3 className="font-serif-title text-base sm:text-lg font-bold text-white">
              Arraste e solte centenas de arquivos (.pdf / .epub)
            </h3>
            <p className="text-xs text-gray-400 font-light mt-0.5">
              ou <span className="text-amber-400 font-semibold underline">clique para selecionar múltiplos arquivos</span> da sua biblioteca.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-5 py-3 rounded-2xl bg-amber-500 text-black font-bold text-xs flex items-center gap-2 hover:bg-amber-400 transition-all cursor-pointer shadow-lg shadow-amber-500/20 shrink-0 z-20"
        >
          <Upload className="w-4 h-4 text-black" />
          <span>Selecionar Vários Arquivos</span>
        </button>
      </div>

      {/* STATS DASHBOARD & GLOBAL CONTROLS */}
      {totalCount > 0 && (
        <div className="glass-panel p-6 rounded-3xl bg-[#131722] border border-white/10 flex flex-col gap-6 shadow-xl">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
            
            {/* Left Metrics */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="px-3.5 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs font-mono font-bold text-gray-200">
                Total: <span className="text-white">{totalCount}</span>
              </div>
              <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono font-bold text-emerald-300">
                Concluídos: <span>{completedCount}</span>
              </div>
              <div className="px-3.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-mono font-bold text-amber-300">
                Fila: <span>{pendingCount}</span>
              </div>
              {errorCount > 0 && (
                <div className="px-3.5 py-1.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-mono font-bold text-red-300">
                  Erros: <span>{errorCount}</span>
                </div>
              )}
            </div>

            {/* Right Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              {!isQueueRunning ? (
                <button
                  type="button"
                  onClick={startQueueWorker}
                  disabled={pendingCount === 0}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-black" />
                  <span>Iniciar Fila</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pauseQueueWorker}
                  className="px-4 py-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                  <span>Pausar Fila</span>
                </button>
              )}

              {errorCount > 0 && (
                <button
                  type="button"
                  onClick={retryFailedItems}
                  className="px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-red-400" />
                  <span>Re-tentar Erros ({errorCount})</span>
                </button>
              )}

              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={clearCompleted}
                  className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-medium text-xs flex items-center gap-1.5 border border-white/10 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Limpar Concluídos</span>
                </button>
              )}

              <button
                type="button"
                onClick={clearAll}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-red-500/10 text-gray-400 hover:text-red-400 font-medium text-xs border border-white/10 cursor-pointer"
                title="Limpar Fila Inteira"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

          </div>

          {/* OVERALL PROGRESS BAR */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-gray-300 font-semibold flex items-center gap-2">
                {isQueueRunning && <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />}
                <span>Progresso Geral da Fila</span>
              </span>
              <span className="text-amber-400 font-bold">{overallProgressPercent}%</span>
            </div>
            <div className="w-full h-3 bg-black/60 rounded-full overflow-hidden border border-white/10 p-0.5">
              <div
                className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${overallProgressPercent}%` }}
              />
            </div>
          </div>

          {/* CATEGORY & FILTER TOOLBAR */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-black/30 p-4 rounded-2xl border border-white/5">
            
            {/* Category Selector */}
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <label className="text-xs font-semibold text-gray-400 shrink-0">Categoria do Lote:</label>
              {!showAddCategory ? (
                <div className="flex gap-2 flex-1">
                  <select
                    value={defaultCategory}
                    onChange={(e) => {
                      setDefaultCategory(e.target.value);
                      setQueue((prev) =>
                        prev.map((i) => (i.status === 'pending' ? { ...i, category: e.target.value } : i))
                      );
                    }}
                    className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-amber-300 font-medium focus:outline-none cursor-pointer"
                  >
                    {categoryList.map((cat) => (
                      <option key={cat} value={cat} className="bg-[#131722] text-white">
                        {cat}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowAddCategory(true)}
                    className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 text-xs font-semibold cursor-pointer shrink-0"
                    title="Adicionar Nova Categoria"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleAddCategory} className="flex gap-2 flex-1">
                  <input
                    type="text"
                    autoFocus
                    placeholder="Nome da categoria..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="flex-1 bg-black/80 border border-amber-500/50 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-amber-500 text-black font-bold rounded-xl text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>OK</span>
                  </button>
                </form>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 bg-black/50 p-1 rounded-xl border border-white/10 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeFilter === 'all' ? 'bg-amber-500 text-black font-bold' : 'text-gray-400 hover:text-white'
                }`}
              >
                Todos ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('pending')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeFilter === 'pending' ? 'bg-amber-500 text-black font-bold' : 'text-gray-400 hover:text-white'
                }`}
              >
                Fila ({pendingCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('completed')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeFilter === 'completed' ? 'bg-amber-500 text-black font-bold' : 'text-gray-400 hover:text-white'
                }`}
              >
                Concluídos ({completedCount})
              </button>
              {errorCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveFilter('error')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeFilter === 'error' ? 'bg-red-500 text-white font-bold' : 'text-red-400 hover:text-red-300'
                  }`}
                >
                  Erros ({errorCount})
                </button>
              )}
            </div>

          </div>

          {/* QUEUE TABLE / LIST */}
          <div className="flex flex-col gap-2.5 max-h-[500px] overflow-y-auto pr-1">
            {filteredQueue.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-400">
                Nenhum arquivo encontrado com o filtro selecionado.
              </div>
            ) : (
              filteredQueue.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                    item.status === 'completed'
                      ? 'bg-emerald-500/[0.04] border-emerald-500/20'
                      : item.status === 'error'
                      ? 'bg-red-500/[0.06] border-red-500/30'
                      : item.status === 'parsing' || item.status === 'uploading'
                      ? 'bg-amber-500/[0.08] border-amber-500/40 shadow-lg shadow-amber-500/5'
                      : 'bg-black/30 border-white/10'
                  }`}
                >

                  {/* Left Metadata Info */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-10 h-12 rounded-lg bg-black/60 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center relative">
                      {item.coverUrl ? (
                        <img src={item.coverUrl} alt="Capa" className="w-full h-full object-cover" />
                      ) : (
                        <BookOpen className="w-5 h-5 text-amber-400" />
                      )}
                      <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[8px] font-mono text-center font-bold text-amber-300 uppercase py-0.5">
                        {item.format}
                      </span>
                    </div>

                    <div className="flex flex-col min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white truncate max-w-sm" title={item.title}>
                          {item.title}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] bg-white/5 text-gray-400 border border-white/10 shrink-0 font-mono">
                          {(item.fileSize / (1024 * 1024)).toFixed(1)} MB
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-gray-400 mt-0.5 truncate">
                        <span>{item.author}</span>
                        <span>•</span>
                        <span className="text-amber-400/80">{item.category}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Status & Actions */}
                  <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end shrink-0">
                    
                    {/* Status Badge */}
                    <div className="flex items-center gap-2">
                      {item.status === 'pending' && (
                        <span className="px-2.5 py-1 rounded-lg bg-white/5 text-gray-400 border border-white/10 text-[11px] font-mono">
                          Pendente na fila
                        </span>
                      )}
                      {item.status === 'parsing' && (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-mono flex items-center gap-1.5">
                          <div className="w-3 h-3 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                          Lendo metadados...
                        </span>
                      )}
                      {item.status === 'uploading' && (
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-mono flex items-center gap-1.5">
                          <div className="w-3 h-3 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                          Enviando arquivo...
                        </span>
                      )}
                      {item.status === 'completed' && (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-mono font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          Cadastrado
                        </span>
                      )}
                      {item.status === 'error' && (
                        <span className="px-2.5 py-1 rounded-lg bg-red-500/20 text-red-300 border border-red-500/30 text-[11px] font-mono flex items-center gap-1" title={item.errorMsg}>
                          <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                          Erro
                        </span>
                      )}
                    </div>

                    {/* Individual Remove Button */}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                      title="Remover da fila"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                  </div>

                </div>
              ))
            )}
          </div>

        </div>
      )}

    </div>
  );
};
