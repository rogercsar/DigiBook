import React, { useEffect, useState } from 'react';
import { X, RefreshCw, CheckCircle2, Save, FileText, Sparkles, AlertTriangle } from 'lucide-react';
import type { Book } from '../types';
import { apiService, supabase } from '../lib/supabase';
import { parsePDFFromUrl } from '../lib/pdfUtils';

interface StorageRecoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBooksRecovered: () => void;
}

interface StoredPdfItem {
  path: string;
  name: string;
  publicUrl: string;
  title: string;
  author: string;
  category: string;
  coverUrl: string;
  pagesCount: number;
  readTimeMin: number;
  summary: string;
  isSaved: boolean;
  isSaving?: boolean;
}

export const StorageRecoveryModal: React.FC<StorageRecoveryModalProps> = ({
  isOpen,
  onClose,
  onBooksRecovered,
}) => {
  const [items, setItems] = useState<StoredPdfItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [savingAll, setSavingAll] = useState(false);
  const [savedCount, setSavedCount] = useState(0);

  const loadBucketFiles = async () => {
    setLoading(true);
    try {
      const [cats, currentBooks] = await Promise.all([
        apiService.getCategories(),
        apiService.getBooks(),
      ]);
      setCategories(cats);

      const existingUrlMap = new Map<string, Book>();
      currentBooks.forEach((b) => existingUrlMap.set(b.file_url, b));

      const { data: pdfFiles } = await supabase.storage.from('books-pdf').list('pdfs', { limit: 100 });
      const { data: rootFiles } = await supabase.storage.from('books-pdf').list('', { limit: 100 });

      const files: { path: string; name: string }[] = [];
      if (pdfFiles) {
        pdfFiles.forEach((f) => {
          if (f.name && !f.name.startsWith('.')) files.push({ path: `pdfs/${f.name}`, name: f.name });
        });
      }
      if (rootFiles) {
        rootFiles.forEach((f) => {
          if (f.name && f.name.endsWith('.pdf')) files.push({ path: f.name, name: f.name });
        });
      }

      const parsedItems: StoredPdfItem[] = await Promise.all(
        files.map(async (fileObj) => {
          const { data } = supabase.storage.from('books-pdf').getPublicUrl(fileObj.path);
          const publicUrl = data.publicUrl;
          const existing = existingUrlMap.get(publicUrl);

          let title = existing?.title || fileObj.name.replace(/^\d+_[a-z0-9]+_/i, '').replace(/\.pdf$/i, '').replace(/[-_]/g, ' ').trim();
          let author = existing?.author || '';
          let category = existing?.category || 'Outros';
          let coverUrl = existing?.cover_url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';
          let pagesCount = existing?.pages_count || 50;
          let readTimeMin = existing?.estimated_read_time_min || 15;
          let summary = existing?.summary || '';

          if (!existing) {
            try {
              const parsed = await parsePDFFromUrl(publicUrl);
              if (parsed.title) title = parsed.title;
              if (parsed.author) author = parsed.author;
              if (parsed.coverDataUrl) coverUrl = parsed.coverDataUrl;
              if (parsed.pagesCount) pagesCount = parsed.pagesCount;
              if (parsed.estimatedReadTimeMin) readTimeMin = parsed.estimatedReadTimeMin;
              if (parsed.extractedSummary) summary = parsed.extractedSummary;
            } catch {}
          }

          return {
            path: fileObj.path,
            name: fileObj.name,
            publicUrl,
            title: title || 'Título do Livro',
            author: author || 'Autor do Livro',
            category: category || 'Outros',
            coverUrl,
            pagesCount,
            readTimeMin,
            summary: summary || `Livro PDF recuperado do Supabase Storage (${fileObj.name}).`,
            isSaved: !!existing && !existing.id.startsWith('bk_stg_'),
          };
        })
      );

      setItems(parsedItems);
    } catch (err) {
      console.error('Erro ao carregar arquivos do bucket:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadBucketFiles();
    }
  }, [isOpen]);

  const handleFieldChange = (index: number, field: keyof StoredPdfItem, value: any) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleSaveItem = async (index: number) => {
    const item = items[index];
    if (!item.title.trim()) return;

    setItems((prev) => {
      const copy = [...prev];
      copy[index].isSaving = true;
      return copy;
    });

    try {
      const bookData: Omit<Book, 'id' | 'created_at'> = {
        title: item.title,
        author: item.author || 'Autor não informado',
        category: item.category || 'Outros',
        description: item.summary,
        summary: item.summary,
        cover_url: item.coverUrl,
        file_url: item.publicUrl,
        pages_count: item.pagesCount,
        estimated_read_time_min: item.readTimeMin,
        is_public: true,
      };

      await apiService.addBook(bookData);

      setItems((prev) => {
        const copy = [...prev];
        copy[index].isSaved = true;
        copy[index].isSaving = false;
        return copy;
      });

      onBooksRecovered();
    } catch (err) {
      console.error('Erro ao salvar livro:', err);
      setItems((prev) => {
        const copy = [...prev];
        copy[index].isSaving = false;
        return copy;
      });
    }
  };

  const handleSaveAll = async () => {
    setSavingAll(true);
    let count = 0;

    for (let i = 0; i < items.length; i++) {
      if (!items[i].isSaved) {
        await handleSaveItem(i);
        count++;
        setSavedCount(count);
      }
    }

    setSavingAll(false);
    onBooksRecovered();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#131722] border border-white/10 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* MODAL HEADER */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-black/30">
          <div>
            <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Recuperação Inteligente de Acervo</span>
            </div>
            <h2 className="font-serif-title text-xl font-bold text-white">
              Organizar {items.length} Livros Salvos no Storage
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Seus 13 arquivos em PDF continuam 100% salvos no bucket do Supabase. Basta conferir/ajustar os títulos e autores abaixo e clicar em <strong>"Salvar Acervo"</strong>.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-6 scrollbar-thin">
          
          {loading ? (
            <div className="py-20 text-center text-gray-400 flex flex-col items-center gap-3">
              <RefreshCw className="w-8 h-8 text-amber-400 animate-spin" />
              <span className="text-xs">Escaneando e extraindo metadados dos PDFs no Supabase Storage...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-gray-400 flex flex-col items-center gap-3">
              <FileText className="w-10 h-10 text-gray-600" />
              <p className="text-xs">Nenhum arquivo em PDF não vinculado foi encontrado no bucket.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {items.map((item, idx) => (
                <div
                  key={item.path}
                  className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row gap-4 items-start md:items-center justify-between ${
                    item.isSaved
                      ? 'bg-amber-500/5 border-amber-500/30'
                      : 'bg-white/5 border-white/10 hover:border-amber-500/40'
                  }`}
                >
                  {/* COVER PREVIEW */}
                  <div className="w-16 h-20 rounded-xl overflow-hidden bg-black/60 border border-white/10 flex-shrink-0 relative">
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* EDIT FIELDS */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 w-full">
                    {/* TITLE */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-gray-400 uppercase font-semibold">
                        Título do Livro
                      </label>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => handleFieldChange(idx, 'title', e.target.value)}
                        placeholder="Nome do livro..."
                        className="bg-[#0b0d12] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                      />
                    </div>

                    {/* AUTHOR */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-gray-400 uppercase font-semibold">
                        Autor
                      </label>
                      <input
                        type="text"
                        value={item.author}
                        onChange={(e) => handleFieldChange(idx, 'author', e.target.value)}
                        placeholder="Nome do autor..."
                        className="bg-[#0b0d12] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                      />
                    </div>

                    {/* CATEGORY */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-gray-400 uppercase font-semibold">
                        Categoria
                      </label>
                      <select
                        value={item.category}
                        onChange={(e) => handleFieldChange(idx, 'category', e.target.value)}
                        className="bg-[#0b0d12] border border-white/10 rounded-xl px-3 py-2 text-xs text-amber-300 font-semibold focus:outline-none focus:border-amber-500/50"
                      >
                        {categories.map((cat) => (
                          <option key={cat} value={cat} className="bg-[#131722] text-white">
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* ACTION BUTTON */}
                  <div className="flex items-center gap-2 self-end md:self-center">
                    {item.isSaved ? (
                      <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Salvo
                      </span>
                    ) : (
                      <button
                        onClick={() => handleSaveItem(idx)}
                        disabled={item.isSaving}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-all disabled:opacity-50"
                      >
                        {item.isSaving ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        <span>Salvar</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="p-6 border-t border-white/10 bg-black/40 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-gray-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>
              Ao clicar em <strong>"Salvar Todos os Livros"</strong>, os 13 PDFs serão vinculados ao acervo público sem precisar fazer o upload dos arquivos novamente!
            </span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 font-semibold text-xs transition-all w-full sm:w-auto"
            >
              Fechar
            </button>

            <button
              onClick={handleSaveAll}
              disabled={savingAll || loading || items.every((i) => i.isSaved)}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50 w-full sm:w-auto"
            >
              {savingAll ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-black" />
                  <span>Salvando ({savedCount}/{items.length})...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-black" />
                  <span>Salvar Todos os 13 Livros</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
