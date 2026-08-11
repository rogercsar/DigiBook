import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, Sparkles, AlertCircle, Clock, BookOpen, Image as ImageIcon, Plus, Check } from 'lucide-react';
import type { BookCategory, UserProfile } from '../types';
import { parsePDFFile, type ParsedPDF } from '../lib/pdfUtils';
import { apiService } from '../lib/supabase';

interface UploadBookProps {
  user: UserProfile | null;
}

export const UploadBook: React.FC<UploadBookProps> = ({ user }) => {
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
    if (!selectedFile || selectedFile.type !== 'application/pdf') {
      setErrorMsg('Por favor, selecione um arquivo válido no formato PDF (.pdf).');
      return;
    }

    setErrorMsg('');
    setFile(selectedFile);
    
    // Auto-fill title from filename
    const cleanTitle = selectedFile.name.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ');
    setTitle(cleanTitle);

    // Parse PDF text & pages count with PDF.js local worker
    setIsParsing(true);
    try {
      const parsed = await parsePDFFile(selectedFile);
      setParsedData(parsed);
      setSummary(parsed.extractedSummary);
    } catch (err) {
      console.warn('Aviso ao extrair texto do PDF:', err);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title || !user) return;

    setIsUploading(true);
    setErrorMsg('');

    try {
      // 1. Upload PDF to Supabase Storage Bucket 'books-pdf'
      const fileUrl = await apiService.uploadPDFToStorage(file);
      
      const finalCoverUrl = customCoverUrl || parsedData?.coverDataUrl || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';

      // 2. Insert book record
      const newBook = await apiService.addBook({
        user_id: user.id,
        title,
        author: author || 'Autor Desconhecido',
        category,
        description: summary,
        summary,
        pages_count: parsedData?.pagesCount || 10,
        estimated_read_time_min: parsedData?.estimatedReadTimeMin || 20,
        file_url: fileUrl,
        cover_url: finalCoverUrl,
        file_size_bytes: file.size,
        is_public: true,
      });

      // 3. Save text chunks for AI Chat search
      if (parsedData?.chunks && parsedData.chunks.length > 0) {
        await apiService.saveBookChunks(newBook.id, parsedData.chunks);
      }

      navigate(`/books/${newBook.id}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao realizar upload do livro.');
    } finally {
      setIsUploading(false);
    }
  };

  const effectiveCover = customCoverUrl || parsedData?.coverDataUrl;

  return (
    <div className="flex flex-col gap-8 pb-12 max-w-3xl mx-auto">
      
      <div>
        <h1 className="font-serif-title text-3xl font-bold text-white">Upload de Novo Livro PDF</h1>
        <p className="text-xs text-gray-400 font-light mt-1">
          Adicione um novo documento PDF à biblioteca compartilhada. A plataforma irá processar a capa, páginas e o resumo automaticamente para o assistente de IA.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* DROPZONE AREA */}
      {!file ? (
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className="border-2 border-dashed border-white/15 rounded-3xl p-12 glass-panel bg-[#131722]/50 hover:bg-[#131722] hover:border-amber-500/50 transition-all flex flex-col items-center justify-center text-center gap-4 group cursor-pointer"
        >
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => e.target.files && handleFileDrop(e.target.files[0])}
            className="hidden"
            id="pdf-upload"
          />
          <label htmlFor="pdf-upload" className="cursor-pointer flex flex-col items-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Upload className="w-8 h-8 text-amber-400" />
            </div>
            <div>
              <h3 className="font-serif-title text-lg font-bold text-white">Arraste seu arquivo PDF aqui</h3>
              <p className="text-xs text-gray-400 font-light mt-1">Ou clique para procurar no seu computador/celular</p>
            </div>
            <span className="px-3 py-1 rounded-full text-[10px] font-semibold bg-white/5 text-gray-400 border border-white/10">
              Formatos aceitos: PDF (máx. 50MB)
            </span>
          </label>
        </div>
      ) : (
        /* FILE SELECTED CONFIRMATION CARD */
        <div className="p-6 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h4 className="font-semibold text-xs text-white line-clamp-1">{file.name}</h4>
              <span className="text-[10px] text-gray-400 font-light">
                {(file.size / (1024 * 1024)).toFixed(2)} MB • {isParsing ? 'Processando páginas...' : 'PDF carregado'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setFile(null);
              setParsedData(null);
              setCustomCoverUrl('');
            }}
            className="text-xs font-semibold text-gray-400 hover:text-red-400 transition-colors"
          >
            Trocar PDF
          </button>
        </div>
      )}

      {/* METADATA FORM */}
      {file && (
        <form onSubmit={handleSubmit} className="p-8 rounded-3xl glass-panel bg-[#131722] border border-white/10 flex flex-col gap-5">
          
          <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Informações da Obra & Armazenamento</span>
          </div>

          {/* PARSED STATS */}
          {parsedData && (
            <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-black/30 border border-white/5 text-xs">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-400" />
                <span>Páginas identificadas: <strong className="text-white">{parsedData.pagesCount}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-400" />
                <span>Tempo estimado: <strong className="text-white">~{parsedData.estimatedReadTimeMin} min</strong></span>
              </div>
            </div>
          )}

          {/* COVER UPLOADER SECTION */}
          <div className="flex flex-col gap-2 p-4 rounded-2xl bg-black/30 border border-white/5">
            <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-amber-400" />
              <span>Capa do Livro</span>
            </label>

            <div className="flex items-center gap-4">
              {/* Cover Preview Image */}
              <div className="w-20 h-28 rounded-xl bg-black/50 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                {effectiveCover ? (
                  <img
                    src={effectiveCover}
                    alt="Capa do Livro"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center text-gray-500 p-2 text-center">
                    <BookOpen className="w-6 h-6 mb-1 text-amber-400" />
                    <span className="text-[9px]">Sem Capa</span>
                  </div>
                )}
              </div>

              {/* Cover Action Button */}
              <div className="flex flex-col gap-2 flex-1">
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
                  className="px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500 hover:text-black text-amber-300 font-bold text-xs flex items-center gap-2 border border-amber-500/30 transition-all self-start disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploadingPhoto ? 'Enviando Capa...' : 'Fazer Upload de Capa Personalizada'}</span>
                </button>

                <span className="text-[10px] text-gray-400 font-light">
                  {customCoverUrl 
                    ? '✓ Capa personalizada selecionada!' 
                    : parsedData?.coverDataUrl 
                    ? '✓ Capa gerada automaticamente a partir da 1ª página do PDF.' 
                    : 'Selecione uma imagem de capa (PNG ou JPG) para o seu livro.'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-300">Título do Livro *</label>
            <input
              type="text"
              required
              placeholder="Ex: Dom Casmurro"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300">Autor(a)</label>
              <input
                type="text"
                placeholder="Ex: Machado de Assis"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50"
              />
            </div>

            {/* CATEGORY WITH CREATE NEW OPTION */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-300">Sessão / Categoria</label>
                <button
                  type="button"
                  onClick={() => setShowAddCategory(!showAddCategory)}
                  className="text-[11px] text-amber-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  <Plus className="w-3 h-3" />
                  <span>+ Criar Categoria</span>
                </button>
              </div>

              {!showAddCategory ? (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#0c0e14] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50 cursor-pointer font-medium"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    autoFocus
                    placeholder="Nome da nova categoria..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="flex-1 bg-black/60 border border-amber-500/50 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCreateCategory}
                    className="px-3 py-2 bg-amber-500 text-black font-bold rounded-xl text-xs flex items-center gap-1 shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Adicionar</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-300">Resumo da Obra</label>
            <textarea
              rows={4}
              placeholder="Resumo automático extraído da primeira leitura do PDF..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/50"
            />
          </div>

          <button
            type="submit"
            disabled={isUploading || isParsing}
            className="mt-2 w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {isUploading ? (
              <span>Salvando na Biblioteca...</span>
            ) : (
              <>
                <BookOpen className="w-4 h-4 text-black" />
                <span>Salvar e Cadastrar na Biblioteca</span>
              </>
            )}
          </button>

        </form>
      )}

    </div>
  );
};
