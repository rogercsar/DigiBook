import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, Sparkles, AlertCircle, Clock, BookOpen, Image as ImageIcon, Plus, Check, Wand2, Layers } from 'lucide-react';
import type { BookCategory, UserProfile } from '../types';
import { parsePDFFile, type ParsedPDF } from '../lib/pdfUtils';
import { parseEPUBFile } from '../lib/epubUtils';
import { apiService } from '../lib/supabase';
import { generateAISummaryAndChapters } from '../lib/aiSearch';
import { BatchUploadQueue } from '../components/BatchUploadQueue';

interface UploadBookProps {
  user: UserProfile | null;
}

export const UploadBook: React.FC<UploadBookProps> = ({ user }) => {
  const [uploadMode, setUploadMode] = useState<'single' | 'batch'>('single');
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState<BookCategory>('Tecnologia');
  const [summary, setSummary] = useState('');
  const [customCoverUrl, setCustomCoverUrl] = useState('');
  const [parsedData, setParsedData] = useState<ParsedPDF | null>(null);

  // Categories State
  const [categories, setCategories] = useState<string[]>([]);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const [isParsing, setIsParsing] = useState(false);
  const [isGeneratingAiSummary, setIsGeneratingAiSummary] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const navigate = useNavigate();
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    async function loadCats() {
      const catList = await apiService.getCategories();
      setCategories(catList);
      if (catList.length > 0 && !catList.includes(category)) {
        setCategory(catList[0]);
      }
    }
    loadCats();
  }, []);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    const nameClean = newCategoryName.trim();
    const updatedCats = await apiService.addCategory(nameClean);
    setCategories(updatedCats);
    setCategory(nameClean);
    setNewCategoryName('');
    setShowAddCategory(false);
  };

  // Handle Drag & Drop / File Select
  const handleFileDrop = async (selectedFile: File) => {
    const isPdf = selectedFile.name.toLowerCase().endsWith('.pdf') || selectedFile.type === 'application/pdf';
    const isEpub = selectedFile.name.toLowerCase().endsWith('.epub') || selectedFile.type === 'application/epub+zip';

    if (!selectedFile || (!isPdf && !isEpub)) {
      setErrorMsg('Por favor, selecione um arquivo válido no formato PDF (.pdf) ou EPUB (.epub).');
      return;
    }

    const MAX_FILE_SIZE_BYTES = 80 * 1024 * 1024; // 80MB
    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg('O arquivo excede o limite de tamanho máximo de 80MB. Por favor, selecione um arquivo menor.');
      return;
    }

    setErrorMsg('');
    setFile(selectedFile);

    // Auto-fill title from filename
    const cleanTitle = selectedFile.name.replace(/\.(pdf|epub)$/i, '').replace(/[-_]/g, ' ');
    setTitle(cleanTitle);
    const defaultAuthor = author.trim() || 'Autor Desconhecido';

    // Parse PDF or EPUB text & pages count
    setIsParsing(true);
    try {
      let parsed: ParsedPDF;
      if (isEpub) {
        const parsedEpub = await parseEPUBFile(selectedFile);
        parsed = {
          title: parsedEpub.title,
          author: parsedEpub.author,
          pagesCount: parsedEpub.pagesCount,
          estimatedReadTimeMin: parsedEpub.estimatedReadTimeMin,
          extractedSummary: parsedEpub.extractedSummary,
          chunks: parsedEpub.chunks,
          rawText: parsedEpub.rawText,
          coverDataUrl: parsedEpub.coverDataUrl,
        };
        if (parsedEpub.title && parsedEpub.title !== selectedFile.name) {
          setTitle(parsedEpub.title);
        }
        if (parsedEpub.author) {
          setAuthor(parsedEpub.author);
        }
      } else {
        parsed = await parsePDFFile(selectedFile);
      }

      setParsedData(parsed);

      // Auto-generate AI Executive Summary & Chapter Structure
      setIsGeneratingAiSummary(true);
      try {
        const fullExtractedText = parsed.chunks ? parsed.chunks.map((c) => c.content).join(' ') : parsed.rawText;
        const aiResult = await generateAISummaryAndChapters(fullExtractedText, cleanTitle, defaultAuthor);
        setSummary(aiResult.summary);
      } catch (aiErr) {
        console.warn('Falha na geração automática por IA:', aiErr);
        setSummary(parsed.extractedSummary);
      } finally {
        setIsGeneratingAiSummary(false);
      }

    } catch (err) {
      console.warn('Aviso ao extrair texto do arquivo:', err);
    } finally {
      setIsParsing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileDrop(e.dataTransfer.files[0]);
    }
  };

  // Handle Custom Cover Upload
  const handleCoverSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const coverFile = e.target.files?.[0];
    if (!coverFile) return;

    setIsUploadingPhoto(true);
    try {
      const uploadedUrl = await apiService.uploadFileToStorage(coverFile, 'covers');
      setCustomCoverUrl(uploadedUrl);
    } catch (err) {
      console.error('Erro ao enviar imagem de capa:', err);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !user) {
      setErrorMsg('Por favor, selecione um arquivo PDF ou EPUB.');
      return;
    }

    setIsUploading(true);
    setErrorMsg('');

    try {
      const isEpub = file.name.toLowerCase().endsWith('.epub') || file.type === 'application/epub+zip';

      // 1. Upload file directly to Supabase storage
      const filePublicUrl = isEpub
        ? await apiService.uploadEPUBToStorage(file)
        : await apiService.uploadPDFToStorage(file);

      // Final cover URL: custom cover uploaded > extracted book first page image > fallback
      const finalCoverUrl = customCoverUrl || parsedData?.coverDataUrl || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';

      const finalPagesCount = parsedData?.pagesCount || 1;
      const finalReadTime = Math.max(5, Math.round(finalPagesCount * 1.5));

      // 2. Add Book to Database and local storage
      const newBook = await apiService.addBook({
        user_id: user.id,
        title: title || file.name.replace(/\.(pdf|epub)$/i, ''),
        author: author || 'Autor Desconhecido',
        category: category,
        description: summary || 'Sem descrição cadastrada.',
        summary: summary || 'Sem resumo cadastrado.',
        cover_url: finalCoverUrl,
        file_url: filePublicUrl,
        file_format: isEpub ? 'epub' : 'pdf',
        pages_count: finalPagesCount,
        estimated_read_time_min: finalReadTime,
        file_size_bytes: file.size,
        is_public: true,
      });

      // 3. Save Chunks for RAG AI Search Algorithm
      if (parsedData?.chunks && parsedData.chunks.length > 0) {
        await apiService.saveBookChunks(newBook.id, parsedData.chunks);
      }

      navigate('/books');
    } catch (err: any) {
      console.error('Erro ao cadastrar livro:', err);
      setErrorMsg(err.message || 'Erro ao realizar o upload do livro. Tente novamente.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6 pb-12">

      {/* HEADER WITH MODE SWITCHER */}
      <div className="glass-panel p-6 rounded-3xl bg-[#131722] border border-white/10 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5 shadow-lg shadow-amber-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-[#0c0e14] rounded-[14px] flex items-center justify-center">
              <Upload className="w-6 h-6 text-amber-400" />
            </div>
          </div>
          <div>
            <h1 className="font-serif-title text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              Adicionar Livros à Biblioteca
            </h1>
            <p className="text-xs text-gray-400 font-light mt-0.5">
              Envie livros individualmente ou em lote para indexação automática por IA.
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 bg-black/40 p-1.5 rounded-2xl border border-white/10 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setUploadMode('single')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              uploadMode === 'single'
                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Upload Único</span>
          </button>
          <button
            type="button"
            onClick={() => setUploadMode('batch')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              uploadMode === 'batch'
                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Fila em Lote ⚡</span>
          </button>
        </div>
      </div>

      {uploadMode === 'batch' ? (
        <BatchUploadQueue
          user={user}
          categories={categories}
          onUploadCompleted={() => {}}
        />
      ) : (
        <>
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

      {/* FORM & DROPZONE */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">

        {/* DRAG & DROP ZONE */}
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className={`glass-panel p-8 sm:p-12 rounded-3xl bg-[#131722] border-2 border-dashed transition-all flex flex-col items-center justify-center text-center gap-4 cursor-pointer relative overflow-hidden group ${file
            ? 'border-amber-500/50 bg-amber-500/5'
            : 'border-white/15 hover:border-amber-500/40 hover:bg-white/[0.02]'
            }`}
        >
          <input
            type="file"
            accept=".pdf, .epub, application/pdf, application/epub+zip"
            onChange={(e) => e.target.files?.[0] && handleFileDrop(e.target.files[0])}
            className="absolute inset-0 opacity-0 cursor-pointer z-10"
          />

          {!file ? (
            <>
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <FileText className="w-8 h-8" />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="font-serif-title text-base font-bold text-white">
                  Arraste e solte seu arquivo PDF ou EPUB aqui
                </h3>
                <p className="text-xs text-gray-400 font-light">
                  ou <span className="text-amber-400 font-semibold underline">clique para selecionar do seu computador</span>
                </p>
              </div>
              <span className="text-[11px] text-gray-400 font-mono">Suporta arquivos .pdf e .epub</span>
            </>
          ) : (
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-black/40 border border-white/10 w-full max-w-md">
              <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div className="flex flex-col text-left truncate flex-1">
                <span className="text-xs font-bold text-white truncate">{file.name}</span>
                <span className="text-[11px] text-gray-400 font-mono">{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
              </div>
              <span className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20 shrink-0">
                {file.name.toLowerCase().endsWith('.epub') ? 'EPUB Carregado' : 'PDF Carregado'}
              </span>
            </div>
          )}
        </div>

        {/* PARSED SUMMARY BANNER */}
        {isParsing ? (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center gap-3">
            <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin shrink-0" />
            <span>Processando capítulos da obra e extraindo índice textual...</span>
          </div>
        ) : parsedData && (
          <div className="glass-panel p-5 rounded-2xl bg-black/30 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-16 rounded-lg bg-black/60 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                {customCoverUrl || parsedData.coverDataUrl ? (
                  <img src={customCoverUrl || parsedData.coverDataUrl} alt="Capa" className="w-full h-full object-cover" />
                ) : (
                  <BookOpen className="w-5 h-5 text-amber-400" />
                )}
              </div>
              <div className="flex flex-col gap-1 text-left">
                <span className="text-xs font-bold text-white flex items-center gap-2">
                  <span>Informações Extraídas Automaticamente</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {file?.name.toLowerCase().endsWith('.epub') ? 'EPUB Parser' : 'PDF.js Local'}
                  </span>
                </span>
                <div className="flex items-center gap-4 text-[11px] text-gray-400 font-mono mt-0.5">
                  <span className="flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    ~{parsedData.pagesCount} Páginas
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-indigo-400" />
                    ~{parsedData.estimatedReadTimeMin} Min de Leitura
                  </span>
                </div>
              </div>
            </div>

            {/* Custom Cover Upload Button */}
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={coverFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleCoverSelect}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploadingPhoto}
                onClick={() => coverFileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500 hover:text-black text-amber-300 font-semibold text-xs flex items-center gap-1.5 border border-amber-500/30 transition-all disabled:opacity-50 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{isUploadingPhoto ? 'Enviando Capa...' : 'Alterar Capa'}</span>
              </button>
            </div>
          </div>
        )}

        {/* METADATA FIELDS */}
        <div className="glass-panel p-6 sm:p-8 rounded-3xl bg-[#131722] border border-white/10 flex flex-col gap-6">

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

            {/* TITLE */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300">Título da Obra *</label>
              <input
                type="text"
                required
                placeholder="Ex: O Poder do Hábito, Códigos do Milhão..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
              />
            </div>

            {/* AUTHOR */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300">Nome do Autor(a) *</label>
              <input
                type="text"
                required
                placeholder="Ex: Pablo Marçal, Charles Duhigg..."
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
              />
            </div>

          </div>

          {/* CATEGORY SELECTOR WITH DYNAMIC CATEGORY CREATION */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-300">Sessão / Categoria *</label>
              <button
                type="button"
                onClick={() => setShowAddCategory(!showAddCategory)}
                className="text-[11px] text-amber-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>+ Criar Categoria</span>
              </button>
            </div>

            {!showAddCategory ? (
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-[#0c0e14] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-amber-300 focus:outline-none focus:border-amber-500/50 cursor-pointer font-medium"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#131722] text-white">
                    {cat}
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  autoFocus
                  placeholder="Nome da nova categoria (ex: Psicologia, Direito)..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="flex-1 bg-black/60 border border-amber-500/50 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCreateCategory}
                  className="px-3.5 py-2 bg-amber-500 text-black font-bold rounded-xl text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Adicionar</span>
                </button>
              </div>
            )}
          </div>

          {/* AI SUMMARY TEXTAREA */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Resumo Executivo & Estrutura de Capítulos</span>
              </label>
              {isGeneratingAiSummary ? (
                <span className="text-[11px] text-amber-400 flex items-center gap-1 font-mono">
                  <Wand2 className="w-3 h-3 animate-spin" />
                  Gerando com IA...
                </span>
              ) : summary && (
                <span className="text-[10px] font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/30">
                  ✨ Gerado por IA
                </span>
              )}
            </div>
            <textarea
              rows={6}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="O resumo executivo e a estrutura de capítulos serão gerados automaticamente pela IA ao selecionar o arquivo PDF..."
              className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-xs text-white leading-relaxed focus:outline-none focus:border-amber-500/50 font-serif"
            />
          </div>

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={!file || isUploading || isParsing}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xl shadow-amber-500/20 transition-all disabled:opacity-50 cursor-pointer mt-2"
          >
            <Upload className="w-4 h-4 text-black" />
            <span>
              {isUploading
                ? 'Enviando PDF...'
                : isParsing
                  ? 'Extraindo Conteúdo das Páginas...'
                  : 'Salvar Livro na Biblioteca Publica'}
            </span>
          </button>

        </div>

      </form>
        </>
      )}

    </div>
  );
};
