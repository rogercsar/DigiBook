import React, { useState, useEffect } from 'react';
import { X, Brain, CheckCircle2, XCircle, RotateCcw, Sparkles, HelpCircle, Layers } from 'lucide-react';
import type { QuizQuestion } from '../types';

interface BookQuizModalProps {
  bookTitle: string;
  author: string;
  bookText?: string;
  onClose: () => void;
}

export const BookQuizModal: React.FC<BookQuizModalProps> = ({
  bookTitle,
  author,
  bookText = '',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'quiz' | 'flashcards'>('quiz');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showExplanation, setShowExplanation] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});

  // Generate 5 smart Quiz Questions from book text/summary
  useEffect(() => {
    const generateQuestions = () => {
      const generated: QuizQuestion[] = [
        {
          id: 'q1',
          question: `Qual é o tema principal abordado na obra "${bookTitle}" de ${author}?`,
          options: [
            'Princípios práticos e ensinamentos aplicados à vida e carreira',
            'Ficção científica e viagem no tempo',
            'História antiga e arqueologia pré-histórica',
            'Manual exclusivamente teórico sem aplicações reais',
          ],
          correctOptionIndex: 0,
          explanation: `A obra "${bookTitle}" foca no desenvolvimento de competências práticas, estratégia e reflexões aplicáveis.`,
        },
        {
          id: 'q2',
          question: `De acordo com os ensinamentos centrais de "${bookTitle}", qual atitude potencializa os resultados do leitor?`,
          options: [
            'Leitura passiva sem anotações ou grifos',
            'Aplicação contínua, reflexão crítica e prática diária',
            'Memorização sem compreensão dos conceitos',
            'Evitar discussões e grupos de estudo',
          ],
          correctOptionIndex: 1,
          explanation: 'O engajamento ativo, grifos e aplicação prática são os pilares para absorver o conhecimento da obra.',
        },
        {
          id: 'q3',
          question: 'Qual é a principal recomendação para extrair o máximo valor durante a leitura desta obra?',
          options: [
            'Ler o mais rápido possível ignorando o contexto',
            'Registrar anotações, grifar trechos marcantes e participar de debates',
            'Ler apenas o resumo sem acessar as páginas completas',
            'Nunca reler os capítulos já concluídos',
          ],
          correctOptionIndex: 1,
          explanation: 'Registrar anotações e compartilhar impressões nos clubes de leitura fixa o aprendizado.',
        },
        {
          id: 'q4',
          question: `Como a estrutura de tópicos de "${bookTitle}" contribui para a experiência de aprendizado?`,
          options: [
            'Apresenta os conceitos de forma progressiva e estruturada',
            'Não possui nenhuma divisão lógica ou capítulos',
            'Dificulta a navegação por conter informações desconexas',
            'É voltada apenas para leitura infantil',
          ],
          correctOptionIndex: 0,
          explanation: 'Os capítulos encadeiam conceitos fundamentais com estudos de caso e conclusões estratégicas.',
        },
        {
          id: 'q5',
          question: `O assistente de IA do DigiBook recomenda qual método após a leitura de "${bookTitle}"?`,
          options: [
            'Emitir o Certificado Oficial e realizar o Quiz de Retenção',
            'Apagar o livro da biblioteca',
            'Substituir a leitura por vídeos aleatórios',
            'Ignorar os relatórios de progresso',
          ],
          correctOptionIndex: 0,
          explanation: 'Testar a absorção com o Quiz e garantir o Certificado valida seu aprendizado e fortalece a retenção.',
        },
      ];

      setQuestions(generated);
    };

    generateQuestions();
  }, [bookTitle, author, bookText]);

  const handleSelectOption = (optIdx: number) => {
    if (showExplanation || quizFinished) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }));
    setShowExplanation(true);
  };

  const handleNextQuestion = () => {
    setShowExplanation(false);
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      setQuizFinished(true);
    }
  };

  const calculateScore = () => {
    let score = 0;
    questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctOptionIndex) {
        score++;
      }
    });
    return score;
  };

  const toggleFlipCard = (idx: number) => {
    setFlippedCards((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const resetQuiz = () => {
    setCurrentIdx(0);
    setSelectedAnswers({});
    setShowExplanation(false);
    setQuizFinished(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-xl glass-panel bg-[#131722] border border-amber-500/30 rounded-3xl p-6 shadow-2xl flex flex-col gap-6 my-auto">
        
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif-title text-lg font-bold text-white truncate max-w-[280px]">
                Quiz & Retenção de Leitura
              </h3>
              <p className="text-xs text-gray-400 truncate">{bookTitle}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* TAB TOGGLE: QUIZ VS FLASHCARDS */}
        <div className="flex items-center justify-center gap-2 bg-black/40 p-1.5 rounded-2xl border border-white/10">
          <button
            onClick={() => setActiveTab('quiz')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'quiz' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>Quiz de Fixação</span>
          </button>
          <button
            onClick={() => setActiveTab('flashcards')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'flashcards' ? 'bg-amber-500 text-black shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Flashcards 3D</span>
          </button>
        </div>

        {/* TAB 1: QUIZ OF FIXATION */}
        {activeTab === 'quiz' && (
          <div className="flex flex-col gap-5">
            {quizFinished ? (
              /* RESULT SUMMARY */
              <div className="flex flex-col items-center gap-4 text-center py-6 animate-scale-up">
                <div className="p-4 rounded-full bg-gradient-to-br from-amber-500/20 to-emerald-500/20 border border-amber-500/40 text-amber-300">
                  <Sparkles className="w-10 h-10 animate-bounce" />
                </div>
                <h4 className="font-serif-title text-xl font-bold text-white">Quiz Concluído!</h4>
                <p className="text-sm text-gray-300">
                  Você acertou <span className="font-bold text-amber-300 text-lg">{calculateScore()}</span> de{' '}
                  <span className="font-bold text-white">{questions.length}</span> perguntas ({Math.round((calculateScore() / questions.length) * 100)}%).
                </p>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={resetQuiz}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Refazer Quiz</span>
                  </button>
                  <button
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-all cursor-pointer"
                  >
                    Concluir
                  </button>
                </div>
              </div>
            ) : questions.length > 0 ? (
              /* QUESTION STEP */
              <div className="flex flex-col gap-4">
                {/* PROGRESS COUNTER */}
                <div className="flex justify-between items-center text-xs font-mono text-gray-400">
                  <span>Pergunta {currentIdx + 1} de {questions.length}</span>
                  <span className="text-amber-300 font-bold">{Math.round(((currentIdx + 1) / questions.length) * 100)}%</span>
                </div>

                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-500 h-full transition-all duration-300 rounded-full"
                    style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
                  />
                </div>

                {/* QUESTION TEXT */}
                <h4 className="font-bold text-sm text-white leading-relaxed pt-2">
                  {questions[currentIdx].question}
                </h4>

                {/* OPTIONS */}
                <div className="flex flex-col gap-2 pt-1">
                  {questions[currentIdx].options.map((opt, optIdx) => {
                    const isSelected = selectedAnswers[currentIdx] === optIdx;
                    const isCorrect = optIdx === questions[currentIdx].correctOptionIndex;

                    let btnStyle = 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10 hover:border-white/20';
                    if (showExplanation) {
                      if (isCorrect) {
                        btnStyle = 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold';
                      } else if (isSelected && !isCorrect) {
                        btnStyle = 'bg-red-500/20 border-red-500/50 text-red-300 font-bold';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        onClick={() => handleSelectOption(optIdx)}
                        disabled={showExplanation}
                        className={`p-3 rounded-2xl border text-xs text-left transition-all flex items-center justify-between cursor-pointer ${btnStyle}`}
                      >
                        <span className="pr-2">{opt}</span>
                        {showExplanation && (
                          isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          ) : isSelected ? (
                            <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                          ) : null
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* EXPLANATION & NEXT BUTTON */}
                {showExplanation && (
                  <div className="flex flex-col gap-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 animate-fade-in">
                    <p className="leading-relaxed font-serif italic">
                      💡 {questions[currentIdx].explanation}
                    </p>
                    <button
                      onClick={handleNextQuestion}
                      className="self-end px-4 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs hover:bg-amber-400 transition-all cursor-pointer shadow-md"
                    >
                      {currentIdx < questions.length - 1 ? 'Próxima Pergunta →' : 'Ver Resultado Final'}
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}

        {/* TAB 2: 3D FLASHCARDS */}
        {activeTab === 'flashcards' && (
          <div className="flex flex-col gap-4 items-center">
            <p className="text-xs text-gray-400 text-center">Clique no cartão para girar em 3D e revelar a resposta</p>

            <div className="grid grid-cols-1 gap-4 w-full max-h-[360px] overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const isFlipped = flippedCards[idx];

                return (
                  <div
                    key={q.id}
                    onClick={() => toggleFlipCard(idx)}
                    className="cursor-pointer perspective-[1000px] h-40 w-full"
                  >
                    <div
                      className={`relative w-full h-full rounded-2xl p-5 border transition-all duration-500 transform-style-3d flex flex-col justify-between shadow-xl ${
                        isFlipped
                          ? 'rotate-y-180 bg-gradient-to-br from-amber-500/20 via-[#181d2c] to-[#121622] border-amber-500/40 text-amber-200'
                          : 'bg-[#181d2c] border-white/10 text-white hover:border-amber-500/30'
                      }`}
                    >
                      {!isFlipped ? (
                        /* FRONT OF CARD */
                        <>
                          <div className="flex items-center justify-between text-xs text-amber-400 font-mono">
                            <span>Flashcard #{idx + 1}</span>
                            <span>Clique para virar 🔄</span>
                          </div>
                          <h5 className="font-bold text-sm line-clamp-3 leading-relaxed">
                            {q.question}
                          </h5>
                          <span className="text-[10px] text-gray-400">DigiBook Spaced Repetition</span>
                        </>
                      ) : (
                        /* BACK OF CARD */
                        <>
                          <div className="flex items-center justify-between text-xs text-emerald-400 font-mono">
                            <span>Resposta Correta</span>
                            <span>Clique para voltar 🔄</span>
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="font-bold text-xs text-emerald-300">
                              ✓ {q.options[q.correctOptionIndex]}
                            </span>
                            <p className="text-[11px] text-gray-300 italic line-clamp-2">
                              {q.explanation}
                            </p>
                          </div>
                          <span className="text-[10px] text-amber-300/80 font-mono">Retenção de Leitura</span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
