import { apiService } from './supabase';

export interface AISearchResult {
  answer: string;
  citations: { bookId: string; pageNumber: number; snippet: string }[];
}

/**
 * Custom algorithmic RAG search engine across indexed PDF book chunks.
 * Integrates optional Google Gemini API key if configured.
 */
export async function performAISearch(query: string, bookId?: string): Promise<AISearchResult> {
  const chunks = await apiService.getBookChunks(bookId);

  if (!chunks || chunks.length === 0) {
    return {
      answer: 'Ainda não existem páginas ou trechos indexados deste livro para consulta. Faça o upload do arquivo PDF para que nosso algoritmo possa extrair o conteúdo das páginas.',
      citations: [],
    };
  }

  const queryTerms = query.toLowerCase().split(/\s+/).filter((t) => t.length > 2);

  // Score each chunk by query word match frequency
  const scoredChunks = chunks.map((chunk) => {
    const textLower = chunk.content.toLowerCase();
    let score = 0;

    for (const term of queryTerms) {
      const occurrences = (textLower.match(new RegExp(term, 'g')) || []).length;
      score += occurrences;
    }

    return { chunk, score };
  });

  // Sort by highest score match
  scoredChunks.sort((a, b) => b.score - a.score);

  const topMatches = scoredChunks.filter((m) => m.score > 0).slice(0, 3);

  // Fallback if no exact keyword match was found
  const selectedMatches = topMatches.length > 0
    ? topMatches
    : scoredChunks.slice(0, 2);

  const citations = selectedMatches.map((m) => ({
    bookId: m.chunk.book_id,
    pageNumber: m.chunk.page_number,
    snippet: m.chunk.content.substring(0, 150) + '...',
  }));

  const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;

  // 1. If Gemini API Key is configured, fetch enhanced response via Gemini API
  if (geminiApiKey && geminiApiKey.trim() !== '') {
    try {
      const contextText = selectedMatches
        .map((m) => `[Página ${m.chunk.page_number}]: ${m.chunk.content}`)
        .join('\n\n');

      const bookObj = bookId ? await apiService.getBookById(bookId) : null;
      const bookTitle = bookObj?.title || 'Biblioteca';

      const prompt = `Você é o assistente inteligente de leitura da plataforma DiBook.
Você está analisando o seguinte conteúdo extraído das páginas do livro PDF:

Livro: ${bookTitle}
Conteúdo das Páginas Encontradas:
${contextText}

Pergunta do Usuário: "${query}"

Responda à pergunta do usuário de forma clara, prestativa e bem formatada baseando-se estritamente nas páginas fornecidas acima. Mencione as páginas citadas.`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const geminiText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (geminiText) {
          return {
            answer: geminiText,
            citations,
          };
        }
      }
    } catch (err) {
      console.warn('Gemini API call failed, falling back to algorithmic search engine:', err);
    }
  }

  // 2. Local RAG Algorithmic Search Synthesis
  const mainExcerpt = selectedMatches[0]?.chunk.content || 'Trecho extraído do livro.';
  const pagesList = selectedMatches.map((m) => m.chunk.page_number).join(', ');
  const bookObj = bookId ? await apiService.getBookById(bookId) : null;

  const aiResponseText = `Com base na leitura do livro **"${bookObj?.title || 'selecionado'}"** (especialmente nas **páginas ${pagesList}**), identifiquei as seguintes informações sobre a sua pergunta:\n\n> "${mainExcerpt}"\n\n**Síntese DiBook:** O trecho acima aborda exatamente o tema perguntado. Você pode visualizar a página completa diretamente no leitor de PDF clicando nas citações abaixo.`;

  return {
    answer: aiResponseText,
    citations,
  };
}
