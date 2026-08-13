import React, { useEffect, useRef } from 'react';
import { Award, Download, Share2, X, FileText } from 'lucide-react';
import {
  drawCertificateCanvas,
  downloadCertificatePNG,
  downloadCertificatePDF,
  getWhatsAppShareUrl,
} from '../lib/certificateGenerator';
import type { CertificateData } from '../lib/certificateGenerator';

interface CertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  bookTitle: string;
  author: string;
  category?: string;
  pagesCount?: number;
  completedDate?: string;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  isOpen,
  onClose,
  userName,
  bookTitle,
  author,
  category,
  pagesCount,
  completedDate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (isOpen && canvasRef.current) {
      const data: CertificateData = {
        userName: userName || 'Leitor DigiBook',
        bookTitle: bookTitle || 'Livro Concluído',
        author: author || 'Autor Desconhecido',
        category,
        pagesCount,
        completedDate,
      };
      drawCertificateCanvas(canvasRef.current, data);
    }
  }, [isOpen, userName, bookTitle, author, category, pagesCount, completedDate]);

  if (!isOpen) return null;

  const handleDownloadPNG = () => {
    if (canvasRef.current) {
      downloadCertificatePNG(canvasRef.current, `Certificado_${bookTitle}`);
    }
  };

  const handleDownloadPDF = () => {
    if (canvasRef.current) {
      downloadCertificatePDF(canvasRef.current, `Certificado_${bookTitle}`);
    }
  };

  const handleShareWhatsApp = () => {
    const url = getWhatsAppShareUrl(userName, bookTitle, author);
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#131722] border border-amber-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col gap-6 my-auto">
        
        {/* CLOSE BUTTON */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2.5 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* HEADER BADGE */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Award className="w-8 h-8 text-black" />
          </div>
          <h2 className="font-serif-title text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Parabéns! Leitura Concluída! 🏆
          </h2>
          <p className="text-xs sm:text-sm text-gray-400 max-w-lg font-light">
            Você atingiu 100% da obra <span className="text-amber-300 font-semibold">"{bookTitle}"</span>. Seu certificado de conquista foi gerado!
          </p>
        </div>

        {/* CANVAS PREVIEW CONTAINER */}
        <div className="w-full overflow-hidden rounded-2xl border border-amber-500/30 bg-black/40 shadow-xl flex items-center justify-center p-2">
          <canvas
            ref={canvasRef}
            className="w-full h-auto max-h-[450px] object-contain rounded-xl"
          />
        </div>

        {/* ACTIONS & BUTTONS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={handleDownloadPNG}
            className="py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4 text-black" />
            <span>Baixar Imagem (PNG)</span>
          </button>

          <button
            onClick={handleDownloadPDF}
            className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4 text-white" />
            <span>Imprimir / PDF</span>
          </button>

          <button
            onClick={handleShareWhatsApp}
            className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-white" />
            <span>Enviar no WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
};
