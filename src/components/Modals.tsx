import { useState, type FormEvent } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Heart,
  Loader2,
  Mail,
  MapPin,
  Repeat,
  User as UserIcon,
  X,
} from 'lucide-react';
import { api, setAuthToken } from '../api/client';
import type { Book, BookCondition, EmailDeliveryResult, PublicUser } from '../types';
import { BookCover } from './BookCover';

/* ---- Auth Modal ---- */
interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: PublicUser, emailDelivery?: EmailDeliveryResult | null) => void;
}

export function AuthModal({
  open,
  initialMode = 'login',
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [organization, setOrganization] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await api.register({ name, email, password, organization });
        setAuthToken(res.token);
        onSuccess(res.user, res.emailDelivery);
      } else {
        const res = await api.login({ email, password });
        setAuthToken(res.token);
        onSuccess(res.user);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-5 bg-[#145442] text-white">
          <div>
            <h2 id="auth-modal-title" className="font-serif text-xl font-semibold">
              {mode === 'login' ? 'Welcome Back, Reader' : 'Join BookShare'}
            </h2>
            <p className="text-xs text-[#CBE2D9] mt-0.5">
              {mode === 'login'
                ? 'Sign in to borrow, donate, and exchange books.'
                : 'Create your community library account in seconds.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F2F0E8] dark:bg-[#1A2D25] mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-sm font-medium rounded-lg transition-colors ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#13221C] text-[#145442] dark:text-[#F4CB72] shadow-sm'
                  : 'text-[#5B6B63] dark:text-[#A9BEB4]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 text-sm font-medium rounded-lg transition-colors ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#13221C] text-[#145442] dark:text-[#F4CB72] shadow-sm'
                  : 'text-[#5B6B63] dark:text-[#A9BEB4]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#2C3531] dark:text-[#CBE2D9] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Elena Rostova"
                    className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C3531] dark:text-[#CBE2D9] mb-1.5">
                    School, Library, or Community
                  </label>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g. Oakridge High School"
                    className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#2C3531] dark:text-[#CBE2D9] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="reader@community.org"
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2C3531] dark:text-[#CBE2D9] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#145442] hover:bg-[#28765B] text-white font-semibold py-2.5 px-4 text-sm transition-colors disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{mode === 'login' ? 'Sign In' : 'Create Account & Get +50 pts'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ---- Book Detail Modal ---- */
interface BookDetailModalProps {
  book: Book | null;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (bookId: string) => void;
  onBorrow: (book: Book) => void;
  onRequestExchange: (book: Book) => void;
}

export function BookDetailModal({
  book,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onBorrow,
  onRequestExchange,
}: BookDetailModalProps) {
  if (!book) return null;
  const isAvailable = book.availability === 'available';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECEAE0] dark:border-[#243B32]">
          <span className="text-xs font-medium text-[#28765B] dark:text-[#7ED3B2]">
            {book.category} · {book.condition}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close book details"
            className="rounded-lg p-1.5 text-[#5B6B63] hover:bg-[#F2F0E8] dark:hover:bg-[#1D3129]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-6">
          <div>
            <BookCover book={book} className="aspect-[3/4] w-full max-w-[200px] mx-auto shadow-md" />
          </div>

          <div className="flex flex-col">
            <h2 className="font-serif text-2xl font-bold text-[#145442] dark:text-[#EDF4F0]">
              {book.title}
            </h2>
            <p className="text-sm font-medium text-[#4D5C55] dark:text-[#A9BEB4] mt-1">
              by {book.author}
            </p>

            <p className="mt-4 text-sm leading-relaxed text-[#2C3531] dark:text-[#D5E3DC]">
              {book.description}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 text-xs text-[#4D5C55] dark:text-[#A9BEB4] border-y border-[#ECEAE0] dark:border-[#243B32] py-3.5">
              <div className="flex items-center gap-2">
                <UserIcon className="h-3.5 w-3.5 text-[#28765B]" />
                <span>Shared by {book.ownerName}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#28765B]" />
                <span className="truncate">{book.location}</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums">
                <BookOpen className="h-3.5 w-3.5 text-[#28765B]" />
                <span>{book.pages} pages · {book.publishedYear}</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#28765B]" />
                <span>Borrowed {book.borrowCount} times</span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!isAvailable}
                onClick={() => {
                  onClose();
                  onBorrow(book);
                }}
                className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  isAvailable
                    ? 'bg-[#145442] text-white hover:bg-[#28765B] dark:bg-[#F4CB72] dark:text-[#145442]'
                    : 'bg-[#ECEAE0] dark:bg-[#1D3129] text-[#7B8881] cursor-not-allowed'
                }`}
              >
                {isAvailable ? 'Borrow Book' : 'Currently Borrowed'}
              </button>

              {book.availableForExchange && isAvailable && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestExchange(book);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#145442] dark:border-[#F4CB72] text-[#145442] dark:text-[#F4CB72] hover:bg-[#145442]/5 transition-colors whitespace-nowrap"
                >
                  <Repeat className="h-4 w-4" />
                  <span>Request Exchange</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onToggleWishlist(book.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors whitespace-nowrap ${
                  isWishlisted
                    ? 'border-[#145442] bg-[#145442]/10 text-[#145442] dark:border-[#F4CB72] dark:text-[#F4CB72]'
                    : 'border-[#DDDCD2] dark:border-[#2A443A] text-[#4D5C55] dark:text-[#CBE2D9] hover:bg-[#F8F7F2] dark:hover:bg-[#1A2D25]'
                }`}
              >
                <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
                <span>{isWishlisted ? 'Saved' : 'Wishlist'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---- Borrow Modal ---- */
interface BorrowModalProps {
  book: Book | null;
  onClose: () => void;
  onConfirm: (bookId: string, loanDays: number) => Promise<void>;
}

export function BorrowModal({ book, onClose, onConfirm }: BorrowModalProps) {
  const [loanDays, setLoanDays] = useState(14);
  const [submitting, setSubmitting] = useState(false);

  if (!book) return null;

  const issueDate = new Date();
  const dueDate = new Date(issueDate.getTime() + loanDays * 86400_000);

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onConfirm(book.id, loanDays);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#145442] text-white">
          <h3 className="font-serif text-lg font-semibold">Confirm Book Borrowing</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-white/80 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex gap-4 items-center">
            <BookCover book={book} className="w-16 aspect-[3/4] shrink-0" />
            <div className="min-w-0">
              <h4 className="font-serif font-semibold text-base text-[#145442] dark:text-[#EDF4F0] truncate">
                {book.title}
              </h4>
              <p className="text-sm text-[#4D5C55] dark:text-[#A9BEB4]">{book.author}</p>
              <p className="text-xs text-[#28765B] dark:text-[#7ED3B2] mt-1">
                Pickup: {book.location}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2C3531] dark:text-[#CBE2D9] mb-1.5">
              Borrowing Duration
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[7, 14, 21].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setLoanDays(days)}
                  className={`py-2 rounded-xl text-sm font-medium border transition-colors tabular-nums ${
                    loanDays === days
                      ? 'border-[#145442] bg-[#145442] text-white dark:border-[#F4CB72] dark:bg-[#F4CB72] dark:text-[#145442]'
                      : 'border-[#DDDCD2] dark:border-[#2A443A] text-[#3B4B44] dark:text-[#CBE2D9]'
                  }`}
                >
                  {days} Days
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#F8F7F2] dark:bg-[#0D1814] p-4 space-y-2 text-sm border border-[#ECEAE0] dark:border-[#243B32]">
            <div className="flex items-center justify-between">
              <span className="text-[#5B6B63] dark:text-[#A9BEB4] inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#28765B]" />
                Issue Date
              </span>
              <span className="font-medium tabular-nums">
                {issueDate.toLocaleDateString('en-US', { dateStyle: 'medium' })}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#5B6B63] dark:text-[#A9BEB4] inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#D97706]" />
                Due Date
              </span>
              <span className="font-semibold text-[#145442] dark:text-[#F4CB72] tabular-nums">
                {dueDate.toLocaleDateString('en-US', { dateStyle: 'medium' })}
              </span>
            </div>
          </div>

          <p className="text-xs text-[#5B6B63] dark:text-[#9BB5A8] flex items-start gap-2">
            <Mail className="h-4 w-4 shrink-0 text-[#28765B] mt-0.5" />
            <span>
              A confirmation email with issue date, due date, and return instructions will be sent to your registered email address via the configured SMTP provider.
            </span>
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-[#4D5C55] dark:text-[#CBE2D9] hover:bg-[#F2F0E8] dark:hover:bg-[#1D3129]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirm}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold bg-[#145442] text-white hover:bg-[#28765B] dark:bg-[#F4CB72] dark:text-[#145442] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Confirm Borrow</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---- Exchange Request Modal ---- */
interface ExchangeModalProps {
  book: Book | null;
  onClose: () => void;
  onSubmit: (payload: {
    targetBookId: string;
    offeredBookTitle: string;
    offeredBookAuthor: string;
    offeredBookCondition: BookCondition;
    message: string;
  }) => Promise<void>;
}

export function ExchangeRequestModal({ book, onClose, onSubmit }: ExchangeModalProps) {
  const [offeredBookTitle, setOfferedBookTitle] = useState('');
  const [offeredBookAuthor, setOfferedBookAuthor] = useState('');
  const [offeredBookCondition, setOfferedBookCondition] = useState<BookCondition>('Like New');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!book) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        targetBookId: book.id,
        offeredBookTitle,
        offeredBookAuthor,
        offeredBookCondition,
        message,
      });
      setOfferedBookTitle('');
      setOfferedBookAuthor('');
      setMessage('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#145442] text-white">
          <div>
            <h3 className="font-serif text-lg font-semibold">Propose Book Exchange</h3>
            <p className="text-xs text-[#CBE2D9]">For &ldquo;{book.title}&rdquo; ({book.ownerName})</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-white/80 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Book You Offer</label>
            <input
              type="text"
              required
              minLength={2}
              value={offeredBookTitle}
              onChange={(e) => setOfferedBookTitle(e.target.value)}
              placeholder="e.g. Deep Work"
              className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Author</label>
              <input
                type="text"
                required
                minLength={2}
                value={offeredBookAuthor}
                onChange={(e) => setOfferedBookAuthor(e.target.value)}
                placeholder="e.g. Cal Newport"
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Condition</label>
              <select
                value={offeredBookCondition}
                onChange={(e) => setOfferedBookCondition(e.target.value as BookCondition)}
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
              >
                <option value="Like New">Like New</option>
                <option value="Very Good">Very Good</option>
                <option value="Good">Good</option>
                <option value="Well Loved">Well Loved</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Note to {book.ownerName}</label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share where or when you'd like to swap..."
              className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-[#4D5C55] dark:text-[#CBE2D9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold bg-[#145442] text-white hover:bg-[#28765B] dark:bg-[#F4CB72] dark:text-[#145442] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Send Exchange Request</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
