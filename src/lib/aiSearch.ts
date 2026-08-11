import { apiService } from './supabase';
import type { BookChunk, ChatMessage } from '../types';

const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY || '';

interface SearchResult {
  chunk: BookChunk;
  score: number;
}

/**
 * Intelligent TF-IDF style semantic search algorithm over book text chunks
 */
export function searchBookChunks(query: string, chunks: BookChunk[]): SearchResult[] {
  if (!query.trim() || chunks.length === 0) return [];

  const cleanQuery = query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const terms = cleanQuery.split(/\s+/).filter((t) => t.length > 2);

  if (terms.length === 0) return [];

  const results: SearchResult[] = [];

  for (const chunk of chunks) {
    const cleanContent = chunk.content.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let score = 0;

    // Direct exact phrase match bonus
    if (cleanContent.includes(cleanQuery)) {
      score += 10;
    }

    // Individual term frequency scoring
    for (const term of terms) {
      const regex = new RegExp(`\\b${term}`, 'gi');
      const matches = cleanContent.match(regex);
      if (matches) {
        score += matches.length * 2;
      }
    }

    if (score > 0) {
      results.push({ chunk, score });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

/**
 * Generates an AI Chat response to user queries about books
 */
export async function answerBookQuestion(
  userQuery: string,
  bookId?: string,
  bookTitle?: string
): Promise<ChatMessage> {
  const allChunks = await apiService.getBookChunks(bookId);
  const searchResults = searchBookChunks(userQuery, allChunks);

  const topResults = searchResults.slice(0, 4);
  const relevantPages = Array.from(new Set(topResults.map((r) => r.chunk.page_number)));
  const sources = topResults.map((r) => ({
    page: r.chunk.page_number,
    excerpt: r.chunk.content.substring(0, 180) + '...',
  }));

  let aiResponseText = '';

  // 1. If Gemini API Key is available, use Google Gemini REST API
  if (geminiApiKey && topResults.length > 0) {
    try {
      const contextText = topResults
        .map((r) => `[Página ${r.chunk.page_number}]: ${r.chunk.content}`)
        .join('\n\n');

      const prompt = `Você é o assistente inteligente de leitura da plataforma DigiBook.
Responda à pergunta do leitor com base estritamente nos trechos do livro fornecidos abaixo.
Livro: ${bookTitle || 'Biblioteca DigiBook'}
Pergunta: "${userQuery}"

Trechos relevantes extraídos do livro:
${contextText}

Responda em português, de forma clara, educada e explicativa. Sempre mencione as páginas de referência quando citar trechos específicos.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const generated = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (generated) {
          aiResponseText = generated;
        }
      }
    } catch (err) {
      console.warn('Gemini API call error, falling back to local synthesis engine:', err);
    }
  }

  // 2. Client-side Intelligent RAG Synthesis Engine Fallback
  if (!aiResponseText) {
    if (topResults.length > 0) {
      const mainExcerpt = topResults[0].chunk.content;
      const pagesList = relevantPages.join(', ');

      aiResponseText = `Com base na leitura do livro **"${bookTitle || 'selecionado'}"** (especialmente nas **páginas ${pagesList}**), identifiquei as seguintes informações sobre a sua pergunta:\n\n> "${mainExcerpt}"\n\n**Síntese DigiBook:** ${
        topResults.length > 1
          ? `O texto aborda esse tópico destacando os conceitos discutidos na página ${topResults[0].chunk.page_number} e complementa com observações registradas na página ${topResults[1].chunk.page_number}.`
          : 'Este trecho sintetiza o ponto principal do tema abordado pelo autor.'
      }`;
    } else {
      aiResponseText = `Examinei os trechos indexados do livro **"${bookTitle || 'biblioteca'}"**, mas não encontrei menção exata para "${userQuery}".\n\n💡 *Dica:* Tente pesquisar por palavras-chave mais abrangentes como *código*, *história*, *funções*, *dinheiro*, ou consulte o sumário na página de detalhes do livro.`;
    }
  }

  return {
    id: 'msg_' + Date.now().toString(36),
    sender: 'ai',
    text: aiResponseText,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    bookId,
    bookTitle,
    relevantPages,
    sources,
  };
}
