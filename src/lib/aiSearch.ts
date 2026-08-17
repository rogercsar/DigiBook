import { apiService } from './supabase';

export interface AISearchResult {
  answer: string;
  citations: { bookId: string; pageNumber: number; snippet: string }[];
  authorName?: string;
}

/**
 * Normalizes Portuguese text by stripping accents and lowercasing for fuzzy semantic matching.
 */
function normalizeText(str: string): string {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Custom algorithmic RAG search engine across indexed PDF book chunks.
 * Supports "Fale com o Autor" persona mode and Gemini 1.5/2.0 AI integration.
 */
export async function performAISearch(
  query: string,
  bookId?: string,
  authorMode = false
): Promise<AISearchResult> {
  const chunks = await apiService.getBookChunks(bookId);

  const bookObj = bookId ? await apiService.getBookById(bookId) : null;
  const authorName = bookObj?.author || 'O Autor';
  const bookTitle = bookObj?.title || 'Biblioteca';

  if (!chunks || chunks.length === 0) {
    return {
      answer: authorMode
        ? `Olá! Eu sou ${authorName}, autor de "${bookTitle}". Ainda não temos páginas suficientes indexadas para eu responder com precisão sobre esta obra. Por favor, certifique-se de enviar o arquivo PDF do livro para que eu possa analisar todo o meu texto!`
        : 'Ainda não existem páginas indexadas deste livro para consulta. Faça o upload do arquivo PDF para que nosso algoritmo possa extrair e indexar o conteúdo das páginas.',
      citations: [],
      authorName,
    };
  }

  const normQuery = normalizeText(query);
  const queryTerms = normQuery
    .split(/\s+/)
    .filter((t) => t.length > 2);

  // Score each chunk by query term occurrences + exact phrase match bonuses
  const scoredChunks = chunks.map((chunk) => {
    const normChunkText = normalizeText(chunk.content);
    let score = 0;

    // Bonus for exact phrase match
    if (normQuery.length > 4 && normChunkText.includes(normQuery)) {
      score += 15;
    }

    let termMatchesCount = 0;
    for (const term of queryTerms) {
      if (normChunkText.includes(term)) {
        termMatchesCount++;
        const regex = new RegExp(term, 'g');
        const count = (normChunkText.match(regex) || []).length;
        score += count * 2;
      }
    }

    // Diversity bonus if multiple distinct terms match in the same page chunk
    if (termMatchesCount > 1) {
      score += termMatchesCount * 3;
    }

    return { chunk, score };
  });

  scoredChunks.sort((a, b) => b.score - a.score);

  // Take top 5 matching page chunks
  const topMatches = scoredChunks.filter((m) => m.score > 0).slice(0, 5);
  const selectedMatches =
    topMatches.length > 0 ? topMatches : scoredChunks.slice(0, 3);

  const citations = selectedMatches.map((m) => ({
    bookId: m.chunk.book_id,
    pageNumber: m.chunk.page_number,
    snippet:
      m.chunk.content.length > 180
        ? m.chunk.content.substring(0, 180) + '...'
        : m.chunk.content,
  }));

  const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;
  const isGeminiKeyValid = geminiApiKey && geminiApiKey.startsWith('AIzaSy');

  // 1. If a valid Gemini API Key is available, call Gemini AI models with RAG context
  if (isGeminiKeyValid) {
    const contextText = selectedMatches
      .map((m) => `[Página ${m.chunk.page_number}]: "${m.chunk.content}"`)
      .join('\n\n');

    let prompt = '';

    if (authorMode) {
      prompt = `Você é o próprio autor ${authorName}, escritor da obra "${bookTitle}".
Sua missão é responder ao leitor diretamente em PRIMEIRA PESSOA ("Eu escrevi...", "No meu livro na página X...", "Minha intenção com este trecho foi..."), adotando uma postura sábia, inspiradora, articulada e acolhedora.

Páginas extraídas da sua obra "${bookTitle}":
${contextText}

Pergunta recebida do leitor: "${query}"

Instruções Importantes:
1. Responda estritamente em 1ª pessoa como ${authorName}.
2. Cite as páginas específicas (ex: "Na página X do meu livro...") onde o assunto é abordado.
3. Se a informação não estiver explicita nas páginas fornecidas, responda de forma elegante mantendo seu estilo como autor.
4. Finalize com uma saudação calorosa e a sua assinatura como autor.`;
    } else {
      prompt = `Você é o Assistente Especialista em Leitura da plataforma DigiBook.
Sua missão é fornecer respostas ricas, estruturadas e precisas com base nos textos do livro PDF.

Livro Analisado: "${bookTitle}" (Autor: ${authorName})
Trechos Extraídos das Páginas do Livro:
${contextText}

Pergunta do Leitor: "${query}"

Instruções de Formatação:
- Responda em Markdown claro e profissional.
- Use títulos como "### 💡 Resposta", "📖 Trechos Citados" e "🔍 Páginas de Referência".
- Indique com precisão as páginas de onde as respostas foram extraídas.`;
    }

    const apiEndpoints = [
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`,
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${geminiApiKey}`,
    ];

    for (const endpoint of apiEndpoints) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        });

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
        console.warn(`Tentativa na API Gemini (${endpoint}) falhou:`, err);
      }
    }
  }

  // 2. Algorithmic Fallback RAG Synthesis
  const combinedContext = selectedMatches
    .map((m) => `• [Pág. ${m.chunk.page_number}]: ${m.chunk.content}`)
    .join('\n\n');
  const pagesList = selectedMatches.map((m) => `Pág. ${m.chunk.page_number}`).join(', ');

  let fallbackAnswer = '';

  if (authorMode) {
    fallbackAnswer = `Olá! Eu sou **${authorName}**, autor da obra *"${bookTitle}"*.\n\nCom base no que escrevi especialmente para você nas **páginas (${pagesList})**, aqui está a minha explicação:\n\n${combinedContext.substring(
      0,
      500
    )}...\n\nEspero que este conhecimento inspire sua jornada e aprofunde seu hábito de leitura!\n\n— *Com admiração pela sua leitura, ${authorName}*`;
  } else {
    fallbackAnswer = `### 💡 Resposta do Assistente DigiBook\nCom base na pesquisa profunda realizada em *"${bookTitle}"* (referências nas **páginas ${pagesList}**), encontramos os seguintes trechos relevantes:\n\n${combinedContext.substring(
      0,
      550
    )}...\n\n🔍 *Recomendamos a leitura direta das páginas citadas no leitor para o contexto completo.*`;
  }

  return {
    answer: fallbackAnswer,
    citations,
    authorName,
  };
}

/**
 * Strips EPUB conversion headers, legal copyright disclaimers, and publisher noise from book text.
 */
export function cleanBookNoiseText(text: string): string {
  if (!text) return '';

  let cleaned = text.replace(/\[Pág \d+\]/gi, ' ');

  const noisePatterns = [
    /d d Livros Livros \{.*?\}/gi,
    /Baixe Livros de forma Rápida e Gratuita/gi,
    /Converted by convertEPub/gi,
    /Copyright\s*(?:©|\(c\))?\s*\d{4}.*?(?=\n|\.|[A-ZÀ-Ú]|$)/gi,
    /Todos os direitos reservados.*?(?=\n|\.|[A-ZÀ-Ú]|$)/gi,
    /Nenhuma parte deste livro pode ser utilizada.*?(?=\n|\.|$)/gi,
    /Título original:.*?(?=\n|\.|$)/gi,
    /Editora Ltda.*?(?=\n|\.|$)/gi,
    /tradução:.*?(?=\n|\.|$)/gi,
    /https?:\/\/\S+/gi,
    /www\.\S+/gi,
  ];

  for (const pattern of noisePatterns) {
    cleaned = cleaned.replace(pattern, ' ');
  }

  return cleaned.replace(/\s+/g, ' ').trim();
}

/**
 * Intelligently separates title and author if concatenated or poorly formatted.
 */
export function extractTitleAndAuthor(rawTitle?: string, textSample?: string): { title: string; author: string } {
  let title = (rawTitle || '').replace(/\.(pdf|epub|txt)$/i, '').trim();
  let author = 'Autor Desconhecido';

  if (title) {
    const doubleSpaceParts = title.split(/\s{2,}/);
    if (doubleSpaceParts.length >= 2) {
      title = doubleSpaceParts[0].trim();
      author = doubleSpaceParts[1].trim();
    } else {
      const dashParts = title.split(/\s+[-|—–]\s+/);
      if (dashParts.length >= 2) {
        title = dashParts[0].trim();
        author = dashParts[1].trim();
      } else {
        const porMatch = title.match(/(.+?)\s+(?:por|by)\s+(.+)/i);
        if (porMatch) {
          title = porMatch[1].trim();
          author = porMatch[2].trim();
        }
      }
    }
  }

  if (author === 'Autor Desconhecido' && textSample) {
    const copyMatch = textSample.match(/(?:copyright|por|by|autor:?)\s*(?:©|\(c\))?\s*(\d{4})?\s*(?:por)?\s*([A-ZÀ-Ú][a-zà-ú]+(?:\s+[A-ZÀ-Ú][a-zà-ú]+){1,3})/i);
    if (copyMatch && copyMatch[2]) {
      const candidate = copyMatch[2].trim();
      if (!/Editores|Publisher|Livros|Direitos|Tradução|Baixe/i.test(candidate)) {
        author = candidate;
      }
    }
  }

  title = title.replace(/\s+/g, ' ').trim();
  author = author.replace(/\s+/g, ' ').trim();

  return { title: title || 'Livro Sem Título', author: author || 'Autor Desconhecido' };
}

/**
 * Automatically generates an Executive Summary and Chapter Structure for a given PDF text.
 */
export async function generateAISummaryAndChapters(
  text: string,
  rawTitle: string,
  rawAuthor: string
): Promise<{ summary: string; description: string }> {
  const cleanedText = cleanBookNoiseText(text);
  const parsed = extractTitleAndAuthor(rawTitle, text);
  const title = parsed.title || rawTitle || 'Obra Literária';
  const author = (rawAuthor && rawAuthor !== 'Autor Desconhecido') ? rawAuthor : parsed.author;

  const sampleForAI = cleanedText.substring(0, 8000);
  const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;
  const isGeminiKeyValid = geminiApiKey && geminiApiKey.startsWith('AIzaSy');

  if (isGeminiKeyValid) {
    const prompt = `Você é um editor sênior e analista literário da plataforma DigiBook.
Analise o conteúdo real extraído do livro "${title}" do autor "${author}":

${sampleForAI}

Instruções:
- Elabore um Resumo Executivo profissional, profundo e envolvente baseando-se estritamente na proposta central e nos ensinamentos do livro.
- Identifique ou elabore a Estrutura Principal dos Capítulos/Tópicos da obra (de 4 a 6 capítulos reais ou temas centrais).
- Não inclua mensagens genéricas como "apresenta conceitos fundamentais" ou "autor desconhecido".

Responda exatamente neste formato Markdown:

📌 RESUMO EXECUTIVO:
[Escreva 2 parágrafos envolventes sobre o tema central, objetivos e aprendizados da obra]

📖 ESTRUTURA DE CAPÍTULOS:
• Capítulo 1: [Nome ou Tema real do capítulo]
• Capítulo 2: [Nome ou Tema real do capítulo]
• Capítulo 3: [Nome ou Tema real do capítulo]
• Capítulo 4: [Nome ou Tema real do capítulo]
• Capítulo 5: [Nome ou Tema real do capítulo]`;

    const apiEndpoints = [
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`,
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${geminiApiKey}`,
    ];

    for (const endpoint of apiEndpoints) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const result = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (result && result.trim().length > 100) {
            return {
              summary: result.trim(),
              description: result.trim(),
            };
          }
        }
      } catch (err) {
        console.warn('Erro na geração de resumo Gemini:', err);
      }
    }
  }

  // Smart Algorithmic Summary Generator (fallback if Gemini key unavailable or offline)
  const sentences = cleanedText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25 && !/copyright|direitos|editores|tradução|baixe/i.test(s));

  const introParagraph = sentences.slice(0, 5).join(' ');

  const chapterMatches = Array.from(
    cleanedText.matchAll(/(?:capítulo|cap\.?|parte|seção|módulo)\s+(\d+|[ivxlcdm]+)[:.-]?\s*([^\n.]{3,60})/gi)
  ).map((m) => `${m[0].trim()}`);

  const uniqueChapters = Array.from(new Set(chapterMatches)).slice(0, 5);

  let chapterStructure = '';
  if (uniqueChapters.length >= 3) {
    chapterStructure = uniqueChapters.map((c) => `• ${c}`).join('\n');
  } else {
    const words = cleanedText
      .replace(/[^a-zà-ú0-9\s]/gi, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 5 && !['livro', 'páginas', 'capítulo', 'editores', 'direitos', 'autor'].includes(w.toLowerCase()));

    const wordFreq: Record<string, number> = {};
    words.forEach((w) => {
      const lower = w.toLowerCase();
      wordFreq[lower] = (wordFreq[lower] || 0) + 1;
    });

    const topKeywords = Object.keys(wordFreq)
      .sort((a, b) => wordFreq[b] - wordFreq[a])
      .slice(0, 5)
      .map((k) => k.charAt(0).toUpperCase() + k.slice(1));

    if (topKeywords.length >= 3) {
      chapterStructure = topKeywords.map((kw, i) => `• Capítulo ${i + 1}: ${kw} & Aplicação Prática`).join('\n');
    } else {
      chapterStructure = `• Capítulo 1: Introdução & Proposta Central\n• Capítulo 2: Princípios Fundamentais\n• Capítulo 3: Metodologia e Desenvolvimento\n• Capítulo 4: Estudos de Caso & Aplicação\n• Capítulo 5: Conclusões e Síntese`;
    }
  }

  const executiveSummaryText = introParagraph || `A obra "${title}", de ${author}, reúne ensinamentos práticos e análises detalhadas sobre sua temática central, oferecendo uma leitura enriquecedora e transformadora.`;

  const fallbackSummary = `📌 RESUMO EXECUTIVO:\n${executiveSummaryText}\n\n📖 ESTRUTURA DE CAPÍTULOS:\n${chapterStructure}`;

  return {
    summary: fallbackSummary,
    description: fallbackSummary,
  };
}
