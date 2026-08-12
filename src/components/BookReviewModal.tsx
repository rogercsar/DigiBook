import React, { useEffect, useState } from 'react';
import ReactDom from 'react-dom';
import { Star, X, Send, MessageSquare, User, Sparkles } from 'lucide-react';
import type { Book, BookReview, UserProfile } from '../types';
import { apiService } from '../lib/supabase';

interface BookReviewModalProps {
  book: Book;
  user: UserProfile | null;
  onClose: () => void;
  onReviewSubmitted?: () => void;
}

export const BookReviewModal: React.FC<BookReviewModalProps> = ({
  book,
  user,
  onClose,
  onReviewSubmitted,
}) => {
  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [userRating, setUserRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [userComment, setUserComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadReviews();
  }, [book.id]);

  async function loadReviews() {
    setIsLoading(true);
    try {
      const list = await apiService.getBookReviews(book.id);
      setReviews(list);

      // Pre-fill user existing review if present
      if (user) {
        const myReview = list.find((r) => r.user_id === user.id);
        if (myReview) {
          setUserRating(myReview.rating);
          setUserComment(myReview.comment);
        }
      }
    } catch (err) {
      console.error('Error loading book reviews:', err);
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userComment.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await apiService.saveBookReview(
        user.id,
        book.id,
        userRating,
        userComment.trim(),
        user.full_name,
        user.avatar_url
      );

      await loadReviews();
      if (onReviewSubmitted) onReviewSubmitted();
    } catch (err) {
      console.error('Error submitting review:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : '5.0';

  return ReactDom.createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      
      <div className="relative w-full max-w-2xl glass-panel bg-[#131722] border border-white/15 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
        
        {/* CLOSE BUTTON */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* HEADER */}
        <div className="flex items-center gap-4 border-b border-white/10 pb-5">
          <img
            src={book.cover_url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80'}
            alt={book.title}
            className="w-14 h-20 object-cover rounded-xl border border-white/10 shrink-0"
          />
          <div className="flex flex-col">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Avaliação & Resenhas dos Leitores
            </span>
            <h2 className="font-serif-title text-xl font-bold text-white line-clamp-1">{book.title}</h2>
            <span className="text-xs text-gray-400 font-light">{book.author}</span>

            {/* RATING SUMMARY PILL */}
            <div className="flex items-center gap-2 mt-2">
              <div className="flex items-center gap-1 text-amber-400">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= Math.round(Number(avgRating)) ? 'fill-amber-400 text-amber-400' : 'text-gray-600'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-bold text-white font-mono">{avgRating}</span>
              <span className="text-[11px] text-gray-400 font-light">({reviews.length} {reviews.length === 1 ? 'avaliação' : 'avaliações'})</span>
            </div>
          </div>
        </div>

        {/* ADD / EDIT REVIEW FORM */}
        {user ? (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-4 sm:p-5 rounded-2xl bg-black/40 border border-white/10">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-amber-400" />
              <span>Escreva sua Avaliação</span>
            </span>

            {/* INTERACTIVE STAR SELECTOR */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-300 font-medium">Sua nota:</span>
              <div className="flex items-center gap-1 cursor-pointer">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setUserRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 transition-transform hover:scale-125 focus:outline-none cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        star <= (hoverRating || userRating)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-gray-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-xs font-bold text-amber-400 font-mono ml-2">
                {hoverRating || userRating} de 5 Estrelas
              </span>
            </div>

            {/* COMMENT TEXTAREA */}
            <textarea
              rows={3}
              required
              placeholder="O que você achou desta obra? Escreva seus comentários e reflexões para outros leitores..."
              value={userComment}
              onChange={(e) => setUserComment(e.target.value)}
              className="w-full bg-black/60 border border-white/10 rounded-xl p-3.5 text-xs text-white leading-relaxed focus:outline-none focus:border-amber-500/50"
            />

            <button
              type="submit"
              disabled={!userComment.trim() || isSubmitting}
              className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-xs font-bold flex items-center justify-center gap-2 transition-all self-end disabled:opacity-50 cursor-pointer shadow-lg"
            >
              <Send className="w-3.5 h-3.5 text-black" />
              <span>{isSubmitting ? 'Publicando...' : 'Publicar Avaliação'}</span>
            </button>
          </form>
        ) : (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs text-center">
            Faça login para poder avaliar e deixar resenhas sobre esta obra.
          </div>
        )}

        {/* REVIEWS LIST */}
        <div className="flex flex-col gap-4">
          <h3 className="font-serif-title text-sm font-bold text-white flex items-center gap-2">
            <span>Todas as Avaliações</span>
            <span className="px-2 py-0.5 rounded text-[10px] bg-white/10 text-gray-300">{reviews.length}</span>
          </h3>

          {isLoading ? (
            <div className="py-8 text-center text-xs text-gray-400">Carregando avaliações...</div>
          ) : reviews.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400 italic">
              Seja o primeiro a avaliar este livro!
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-2xl bg-black/30 border border-white/5 flex flex-col gap-2.5 text-left"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      {rev.user_avatar ? (
                        <img src={rev.user_avatar} alt={rev.user_name} className="w-7 h-7 rounded-full object-cover" />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-indigo-500/20 text-indigo-300 flex items-center justify-center text-xs font-bold">
                          <User className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <span className="text-xs font-bold text-white">{rev.user_name}</span>
                    </div>

                    {/* STARS */}
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-700'}`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-gray-200 leading-relaxed font-sans">{rev.comment}</p>
                  <span className="text-[10px] text-gray-400 font-mono self-end">
                    {new Date(rev.created_at).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>,
    document.body
  );
};
