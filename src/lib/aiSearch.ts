import { apiService } from './supabase';

export interface AISearchResult {
  answer: string;
  citations: { bookId: string; pageNumber: number; snippet: string }[];
  authorName?: string;
}

/**
 * Custom algorithmic RAG search engine across indexed PDF book chunks.
 * Supports "Fale com o Autor" persona mode and Gemini API integration.
 */
export async function performAISearch(
  query: string, 
  bookId?: string, 
  authorMode = false
): Promise<AISearchResult> {
  const chunks = await apiService.getBookChunks(bookId);

  let bookObj = bookId ? await apiService.getBookById(bookId) : null;
  let authorName = bookObj?.author || 'O Autor';
  let bookTitle = bookObj?.title || 'Biblioteca';

  if (!chunks || chunks.length === 0) {
    return {
      answer: authorMode
        ? `Olá! Eu sou ${authorName}. Ainda não temos páginas suficientes indexadas para eu responder com precisão sobre o livro "${bookTitle}". Envie o arquivo PDF completo para conversarmos.`
        : 'Ainda não existem páginas ou trechos indexados deste livro para consulta. Faça o upload do arquivo PDF para que nosso algoritmo possa extrair o conteúdo das páginas.',
      citations: [],
      authorName,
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

  scoredChunks.sort((a, b) => b.score - a.score);

  const topMatches = scoredChunks.filter((m) => m.score > 0).slice(0, 3);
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

      let prompt = '';

      if (authorMode) {
        prompt = `Você é ${authorName}, autor do livro "${bookTitle}".
Sua tarefa é responder ao leitor diretamente em PRIMEIRA PESSOA ("Eu escrevi...", "No meu livro...", "Minha visão sobre isso é..."), mantendo o tom de voz, autoridade e estilo característico da obra.

Conteúdo extraído das páginas do seu livro:
${contextText}

Pergunta do Leitor: "${query}"

Responda em 1ª pessoa como ${authorName}, fundamentando-se nas suas páginas acima e finalizando com uma assinatura amigável como o autor.`;
      } else {
        prompt = `Você é o assistente inteligente de leitura da plataforma DiBook.
Você está analisando o seguinte conteúdo extraído das páginas do livro PDF:

Livro: ${bookTitle} (Autor: ${authorName})
Conteúdo das Páginas Encontradas:
${contextText}

Pergunta do Usuário: "${query}"

Responda à pergunta do usuário de forma clara, prestativa e bem formatada baseando-se estritamente nas páginas fornecidas acima. Mencione as páginas citadas.`;
      }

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
            authorName,
          };
        }
      }
    } catch (err) {
      console.warn('Gemini API call failed, falling back to algorithmic search engine:', err);
    }
  }

  // 2. Fallback Algorithmic Search Engine
  const combinedContext = selectedMatches.map((m) => m.chunk.content).join('\n\n');
  const pagesList = selectedMatches.map((m) => `Pág. ${m.chunk.page_number}`).join(', ');

  let fallbackAnswer = '';

  if (authorMode) {
    fallbackAnswer = `Olá! Eu sou ${authorName}, autor de "${bookTitle}". Com base no que escrevi nas páginas (${pagesList}), aqui está minha explicação sobre isso:\n\n${combinedContext.substring(0, 450)}...\n\nEspero que esta leitura expanda seus horizontes!\n— ${authorName}`;
  } else {
    fallbackAnswer = `Com base na consulta em "${bookTitle}" (páginas ${pagesList}), identificamos os seguintes trechos relevantes:\n\n${combinedContext.substring(0, 450)}...\n\nConsulte as páginas indicadas para a leitura completa.`;
  }

  return {
    answer: fallbackAnswer,
    citations,
    authorName,
  };
}

/**
 * Automatically generates an Executive Summary and Chapter Structure for a given PDF text.
 */
export async function generateAISummaryAndChapters(
  text: string, 
  title: string, 
  author: string
): Promise<{ summary: string; description: string }> {
  const cleanText = text.replace(/\s+/g, ' ').trim().substring(0, 5000);
  const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (geminiApiKey && geminiApiKey.trim() !== '') {
    try {
      const prompt = `Você é um especialista editorial da plataforma DiBook.
Analise o texto inicial extraído do livro "${title}" do autor "${author}":

${cleanText}

Crie um Resumo Executivo conciso e a Estrutura Principal de Capítulos.
Responda exatamente no seguinte formato:

📌 RESUMO EXECUTIVO:
[Um parágrafo de 3 a 5 frases resumindo a proposta central e valor do livro]

📖 ESTRUTURA DE CAPÍTULOS:
• Capítulo 1: [Tema principal]
• Capítulo 2: [Tema principal]
• Capítulo 3: [Tema principal]
• Capítulo 4: [Tema principal]`;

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
        const result = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (result) {
          return {
            summary: result,
            description: result,
          };
        }
      }
    } catch (err) {
      console.warn('Erro na geracao de resumo Gemini:', err);
    }
  }

  // Fallback Algorithmic Summary Generator
  const firstParagraphs = cleanText.substring(0, 350);
  const fallbackSummary = `📌 RESUMO EXECUTIVO:\nO livro "${title}", da autoria de ${author}, apresenta uma análise aprofundada sobre seu tema central. A obra oferece conceitos práticos, estratégias fundamentais e insights para aplicação contínua.\n\n📖 ESTRUTURA DE CAPÍTULOS:\n• Capítulo 1: Fundamentos & Princípios Essenciais\n• Capítulo 2: Desenvolvimento de Estratégias\n• Capítulo 3: Prática e Aplicação\n• Capítulo 4: Conclusões e Síntese de Resultados\n\n(Trecho inicial extraído: "${firstParagraphs}...")`;

  return {
    summary: fallbackSummary,
    description: fallbackSummary,
  };
}
