import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// Set up local PDF.js worker via Vite asset URL
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export interface ParsedPDF {
  pagesCount: number;
  estimatedReadTimeMin: number;
  extractedSummary: string;
  chunks: { page_number: number; content: string }[];
  rawText: string;
  coverDataUrl?: string;
}

/**
 * Extracts metadata, full text, page count, cover thumbnail, and chunks from an uploaded PDF File
 */
export async function parsePDFFile(file: File): Promise<ParsedPDF> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdfDoc = await loadingTask.promise;

  const pagesCount = pdfDoc.numPages;
  const chunks: { page_number: number; content: string }[] = [];
  let fullText = '';
  let coverDataUrl = '';

  // 1. Generate First Page Cover Thumbnail Image
  try {
    const page1 = await pdfDoc.getPage(1);
    const viewport = page1.getViewport({ scale: 0.6 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    if (context) {
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      
      await page1.render({
        canvasContext: context,
        viewport: viewport,
        canvas: canvas,
      } as any).promise;

      coverDataUrl = canvas.toDataURL('image/jpeg', 0.85);
    }
  } catch (err) {
    console.warn('Could not generate cover thumbnail from PDF page 1:', err);
  }

  // 2. Read up to 30 pages max for fast client-side indexing
  const maxPagesToRead = Math.min(pagesCount, 30);

  for (let i = 1; i <= maxPagesToRead; i++) {
    try {
      const page = await pdfDoc.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (pageText.length > 10) {
        chunks.push({
          page_number: i,
          content: pageText,
        });
        fullText += ` [Pág ${i}] ${pageText}`;
      }
    } catch (err) {
      console.warn(`Could not extract text from page ${i}`, err);
    }
  }

  // Calculate estimated reading time: average 200 words per minute
  const totalWords = fullText.split(/\s+/).filter(Boolean).length;
  const estimatedReadTimeMin = totalWords > 50
    ? Math.ceil(totalWords / 200)
    : Math.ceil(pagesCount * 2);

  // Generate summary
  let extractedSummary = '';
  if (fullText.length > 50) {
    const cleanSnippet = fullText.replace(/\[Pág \d+\]/g, '').trim();
    extractedSummary = cleanSnippet.length > 450
      ? cleanSnippet.substring(0, 450) + '...'
      : cleanSnippet;
  } else {
    extractedSummary = `Livro em formato PDF composto por ${pagesCount} páginas. O conteúdo está pronto para leitura e análise interativa através do assistente de inteligência artificial da plataforma DigiBook.`;
  }

  return {
    pagesCount,
    estimatedReadTimeMin,
    extractedSummary,
    chunks,
    rawText: fullText,
    coverDataUrl,
  };
}

/**
 * Format reading duration from seconds to clean Portuguese human readable format
 */
export function formatReadingTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}
