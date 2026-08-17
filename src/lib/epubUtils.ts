import JSZip from 'jszip';
import { cleanBookNoiseText, extractTitleAndAuthor } from './aiSearch';

export interface ParsedEPUB {
  title?: string;
  author?: string;
  pagesCount: number;
  estimatedReadTimeMin: number;
  extractedSummary: string;
  chunks: { page_number: number; content: string }[];
  rawText: string;
  coverDataUrl?: string;
  chapters: { title: string; href: string; text: string }[];
}

/**
 * Normalizes relative paths within an EPUB archive
 */
function resolvePath(basePath: string, relativePath: string): string {
  const stack = basePath.split('/');
  stack.pop(); // remove filename
  const parts = relativePath.split('/');
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return stack.join('/').replace(/^\//, '');
}

/**
 * Extracts text content from an HTML/XHTML string cleanly
 */
function extractTextFromHTML(htmlString: string): string {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');
    const scripts = doc.querySelectorAll('script, style, head, nav');
    scripts.forEach((s) => s.remove());
    const text = doc.body?.textContent || '';
    return text.replace(/\s+/g, ' ').trim();
  } catch (err) {
    return htmlString.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

/**
 * Extracts metadata, chapters, cover thumbnail, and chunks from an EPUB ArrayBuffer
 */
export async function parseEPUBArrayBuffer(arrayBuffer: ArrayBuffer, rawFileName?: string): Promise<ParsedEPUB> {
  const zip = await JSZip.loadAsync(arrayBuffer);

  // 1. Locate container.xml to find OPF file path
  let opfPath = 'OEBPS/content.opf';
  const containerFile = zip.file('META-INF/container.xml');
  if (containerFile) {
    const containerXml = await containerFile.async('string');
    const parser = new DOMParser();
    const doc = parser.parseFromString(containerXml, 'text/xml');
    const rootfile = doc.querySelector('rootfile');
    if (rootfile && rootfile.getAttribute('full-path')) {
      opfPath = rootfile.getAttribute('full-path')!;
    }
  }

  // 2. Load OPF Package document
  const opfFile = zip.file(opfPath);
  if (!opfFile) {
    throw new Error(`Arquivo de metadados OPF não encontrado em: ${opfPath}`);
  }

  const opfXml = await opfFile.async('string');
  const parser = new DOMParser();
  const opfDoc = parser.parseFromString(opfXml, 'text/xml');

  // Extract Metadata: Title, Creator/Author
  const titleEl = opfDoc.querySelector('title') || opfDoc.querySelector('dc\\:title');
  const creatorEl = opfDoc.querySelector('creator') || opfDoc.querySelector('dc\\:creator');

  let extractedTitle = titleEl?.textContent?.trim() || '';
  let extractedAuthor = creatorEl?.textContent?.trim() || '';

  // Manifest items map (id -> href & media-type)
  const manifestItems = new Map<string, { href: string; mediaType: string }>();
  const items = opfDoc.querySelectorAll('manifest > item');
  items.forEach((item) => {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    const mediaType = item.getAttribute('media-type') || '';
    if (id && href) {
      manifestItems.set(id, { href, mediaType });
    }
  });

  // 3. Extract Cover Image
  let coverDataUrl: string | undefined = undefined;
  try {
    let coverHref: string | undefined = undefined;

    const coverMeta = opfDoc.querySelector('meta[name="cover"]');
    if (coverMeta) {
      const coverId = coverMeta.getAttribute('content');
      if (coverId && manifestItems.has(coverId)) {
        coverHref = manifestItems.get(coverId)?.href;
      }
    }

    if (!coverHref) {
      const coverItem = opfDoc.querySelector('item[properties~="cover-image"]');
      if (coverItem) {
        coverHref = coverItem.getAttribute('href') || undefined;
      }
    }

    if (!coverHref) {
      for (const [id, item] of manifestItems.entries()) {
        if (id.toLowerCase().includes('cover') && item.mediaType.startsWith('image/')) {
          coverHref = item.href;
          break;
        }
      }
    }

    if (coverHref) {
      const fullCoverPath = resolvePath(opfPath, coverHref);
      const coverFile = zip.file(fullCoverPath);
      if (coverFile) {
        const coverBuffer = await coverFile.async('uint8array');
        const mime = manifestItems.get(coverHref)?.mediaType || 'image/jpeg';
        let binary = '';
        const bytes = new Uint8Array(coverBuffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);
        coverDataUrl = `data:${mime};base64,${base64}`;
      }
    }
  } catch (err) {
    console.warn('Não foi possível extrair a imagem de capa do EPUB:', err);
  }

  // 4. Extract Spine and Read Chapters in Order
  const spineItemRefs = opfDoc.querySelectorAll('spine > itemref');
  const chapterList: { title: string; href: string; text: string }[] = [];
  const chunks: { page_number: number; content: string }[] = [];
  let fullText = '';
  let pageCounter = 1;

  for (let i = 0; i < spineItemRefs.length; i++) {
    const idref = spineItemRefs[i].getAttribute('idref');
    if (!idref || !manifestItems.has(idref)) continue;

    const itemInfo = manifestItems.get(idref)!;
    const fullChapterPath = resolvePath(opfPath, itemInfo.href);
    const chapterZipFile = zip.file(fullChapterPath);

    if (chapterZipFile) {
      try {
        const chapterHtml = await chapterZipFile.async('string');
        const chapterText = extractTextFromHTML(chapterHtml);

        if (chapterText.length > 20) {
          let chTitle = `Capítulo ${chapterList.length + 1}`;
          try {
            const parsedChDoc = new DOMParser().parseFromString(chapterHtml, 'text/html');
            const hTag = parsedChDoc.querySelector('h1, h2, h3, title');
            if (hTag && hTag.textContent?.trim()) {
              chTitle = hTag.textContent.trim();
            }
          } catch (_) {}

          chapterList.push({
            title: chTitle,
            href: itemInfo.href,
            text: chapterText,
          });

          // Split chapter text into ~1200 char chunks
          const words = chapterText.split(' ');
          let currentChunk = '';

          for (const word of words) {
            currentChunk += (currentChunk ? ' ' : '') + word;
            if (currentChunk.length >= 1200) {
              chunks.push({
                page_number: pageCounter++,
                content: currentChunk,
              });
              fullText += ` [Cap ${chapterList.length}] ${currentChunk}`;
              currentChunk = '';
            }
          }

          if (currentChunk.trim().length > 10) {
            chunks.push({
              page_number: pageCounter++,
              content: currentChunk,
            });
            fullText += ` [Cap ${chapterList.length}] ${currentChunk}`;
          }
        }
      } catch (chErr) {
        console.warn(`Erro ao ler capítulo EPUB ${fullChapterPath}:`, chErr);
      }
    }
  }

  // 5. Fallback Metadata Extraction
  if (!extractedTitle || !extractedAuthor) {
    const firstTwoChapters = chapterList.slice(0, 2).map((c) => c.text).join(' ');
    const fallbackMeta = extractTitleAndAuthor(rawFileName, firstTwoChapters);
    if (!extractedTitle) extractedTitle = fallbackMeta.title;
    if (!extractedAuthor) extractedAuthor = fallbackMeta.author;
  }

  const totalWords = fullText.split(/\s+/).filter(Boolean).length;
  const estimatedPagesCount = Math.max(1, Math.ceil(totalWords / 250) || pageCounter - 1);
  const estimatedReadTimeMin = Math.max(2, Math.ceil(totalWords / 200));

  const cleanedFullText = cleanBookNoiseText(fullText);
  let extractedSummary = '';
  if (cleanedFullText.length > 50) {
    extractedSummary = cleanedFullText.length > 450
      ? cleanedFullText.substring(0, 450) + '...'
      : cleanedFullText;
  } else {
    extractedSummary = `Livro em formato EPUB composto por ${chapterList.length} capítulos e ~${estimatedPagesCount} páginas. O conteúdo está pronto para leitura fluida e busca interativa com IA.`;
  }

  return {
    title: extractedTitle,
    author: extractedAuthor,
    pagesCount: estimatedPagesCount,
    estimatedReadTimeMin,
    extractedSummary,
    chunks,
    rawText: fullText,
    coverDataUrl,
    chapters: chapterList,
  };
}

export async function parseEPUBFile(file: File): Promise<ParsedEPUB> {
  const arrayBuffer = await file.arrayBuffer();
  return parseEPUBArrayBuffer(arrayBuffer, file.name);
}

export async function parseEPUBFromUrl(url: string): Promise<ParsedEPUB> {
  const res = await fetch(url);
  const arrayBuffer = await res.arrayBuffer();
  const filename = url.split('/').pop() || '';
  return parseEPUBArrayBuffer(arrayBuffer, filename);
}
