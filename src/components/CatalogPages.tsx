import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Heart,
  ImagePlus,
  Loader2,
  Mail,
  Repeat,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api, formatEmailFeedback, type ToastType } from '../api/client';
import type {
  Book,
  BookCategory,
  BookCondition,
  Borrowing,
  Donation,
  EmailDeliveryResult,
  ExchangeRequest,
  PublicUser,
} from '../types';
import { BookCard } from './BookCard';
import { BookCover } from './BookCover';

const CATEGORIES: Array<'All' | BookCategory> = [
  'All',
  'Fiction',
  'Science',
  'Technology',
  'Biography',
  'History',
  'Self-development',
];

/* ---- 1. Discover Books ---- */
interface DiscoverBooksViewProps {
  books: Book[];
  wishlistIds: Set<string>;
  onToggleWishlist: (bookId: string) => void;
  onBorrow: (book: Book) => void;
  onSelectBook: (book: Book) => void;
}

export function DiscoverBooksView({
  books,
  wishlistIds,
  onToggleWishlist,
  onBorrow,
  onSelectBook,
}: DiscoverBooksViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | BookCategory>('All');
  const [availability, setAvailability] = useState<'all' | 'available' | 'borrowed'>('all');
  const [sort, setSort] = useState<'popular' | 'newest' | 'title'>('popular');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = books.filter((b) => {
      const matchesQ =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q);
      const matchesCat = category === 'All' || b.category === category;
      const matchesAvail = availability === 'all' || b.availability === availability;
      return matchesQ && matchesCat && matchesAvail;
    });

    if (sort === 'newest') return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sort === 'title') return [...list].sort((a, b) => a.title.localeCompare(b.title));
    return [...list].sort((a, b) => b.borrowCount - a.borrowCount);
  }, [books, query, category, availability, sort]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#145442] dark:text-[#EDF4F0]">
          Discover Books
        </h1>
        <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
          Search across community donations, filter by availability, and inspect full edition details.
        </p>
      </div>

      {/* Filters & Controls */}
      <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7A72]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by book title, author, or topic..."
              aria-label="Search books"
              className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] pl-10 pr-4 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
            />
          </div>

          <select
            value={availability}
            onChange={(e) => setAvailability(e.target.value as 'all' | 'available' | 'borrowed')}
            aria-label="Filter by availability"
            className="rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available Only</option>
            <option value="borrowed">Currently Borrowed</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'popular' | 'newest' | 'title')}
            aria-label="Sort books"
            className="rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
          >
            <option value="popular">Most Popular</option>
            <option value="newest">Recently Added</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#145442] text-white dark:bg-[#F4CB72] dark:text-[#145442]'
                    : 'bg-[#F4F2E8] dark:bg-[#1A2D25] text-[#4D5C55] dark:text-[#CBE2D9] hover:text-[#145442]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs font-medium text-[#5B6B63] dark:text-[#A9BEB4] tabular-nums">
        Showing {filtered.length} {filtered.length === 1 ? 'book' : 'books'}
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-12 text-center">
          <BookOpen className="h-10 w-10 mx-auto text-[#28765B] opacity-70" />
          <h3 className="mt-3 font-serif text-lg font-semibold text-[#145442] dark:text-[#EDF4F0]">
            No books match your filters
          </h3>
          <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
            Reset your search filters or donate a title to expand this category.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              isWishlisted={wishlistIds.has(book.id)}
              onToggleWishlist={onToggleWishlist}
              onBorrow={onBorrow}
              onSelect={onSelectBook}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ---- 2. Donate a Book ---- */
interface DonateBookViewProps {
  user: PublicUser | null;
  onRequireAuth: () => void;
  onDonated: (message: string, emailDelivery?: EmailDeliveryResult | null) => Promise<void>;
}

export function DonateBookView({ user, onRequireAuth, onDonated }: DonateBookViewProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState<BookCategory>('Fiction');
  const [condition, setCondition] = useState<BookCondition>('Like New');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('Community Shelf Drop-off');
  const [pages, setPages] = useState('260');
  const [publishedYear, setPublishedYear] = useState('2021');
  const [availableForExchange, setAvailableForExchange] = useState(true);
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [coverUrl, setCoverUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [myDonations, setMyDonations] = useState<Donation[]>([]);

  useEffect(() => {
    if (!user) return;
    api
      .getMyDonations()
      .then((res) => setMyDonations(res.donations))
      .catch(() => {});
  }, [user]);

  const handleCoverUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please upload a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 2_500_000) {
      setError('Cover image must be under 2.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await api.donateBook({
        title,
        author,
        category,
        condition,
        description,
        location,
        pages: Number(pages) || 240,
        publishedYear: Number(publishedYear) || 2021,
        availableForExchange,
        publishImmediately,
        coverUrl,
      });
      setTitle('');
      setAuthor('');
      setDescription('');
      setCoverUrl('');
      await onDonated(res.message, res.emailDelivery);
      const updated = await api.getMyDonations();
      setMyDonations(updated.donations);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit donation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#145442] dark:text-[#EDF4F0]">
          Donate a Book
        </h1>
        <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
          Pass on a story to students and neighbors. Approved donations earn +40 Community Reward Points.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-6 space-y-5"
        >
          {error && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Book Title</label>
              <input
                type="text"
                required
                minLength={2}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. The Midnight Library"
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Author Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Matt Haig"
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BookCategory)}
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Book Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as BookCondition)}
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
              >
                <option value="Like New">Like New</option>
                <option value="Very Good">Very Good</option>
                <option value="Good">Good</option>
                <option value="Well Loved">Well Loved</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Description</label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write a brief synopsis or why you recommend this book..."
              className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Shelf / Pickup Spot</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Pages</label>
              <input
                type="number"
                min={20}
                max={2000}
                value={pages}
                onChange={(e) => setPages(e.target.value)}
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm tabular-nums focus:border-[#145442] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Year</label>
              <input
                type="number"
                min={1800}
                max={2027}
                value={publishedYear}
                onChange={(e) => setPublishedYear(e.target.value)}
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm tabular-nums focus:border-[#145442] focus:outline-none"
              />
            </div>
          </div>

          {/* Cover Upload */}
          <div>
            <label className="block text-xs font-semibold mb-1.5">Book Cover Image (Optional)</label>
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer rounded-xl border border-dashed border-[#28765B] bg-[#F8F7F2] dark:bg-[#0D1814] px-4 py-2.5 text-sm font-medium text-[#145442] dark:text-[#F4CB72] hover:bg-[#F0EFE7] dark:hover:bg-[#192C25] transition-colors">
                <ImagePlus className="h-4 w-4" />
                <span>Upload Cover Photo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
              </label>
              {coverUrl && (
                <button
                  type="button"
                  onClick={() => setCoverUrl('')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove image</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#ECEAE0] dark:border-[#243B32]">
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={availableForExchange}
                onChange={(e) => setAvailableForExchange(e.target.checked)}
                className="h-4 w-4 rounded accent-[#145442]"
              />
              <span>Also make this book open for Book Exchange requests</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={publishImmediately}
                onChange={(e) => setPublishImmediately(e.target.checked)}
                className="h-4 w-4 rounded accent-[#145442]"
              />
              <span>Publish directly to community shelf (uncheck to queue for Admin review)</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#145442] hover:bg-[#28765B] text-white font-semibold text-sm transition-colors disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{user ? 'Submit Book Donation' : 'Sign In to Donate'}</span>
          </button>
        </form>

        {/* Live Cover Preview & My Donations */}
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-6">
            <h2 className="font-serif text-lg font-semibold text-[#145442] dark:text-[#EDF4F0] mb-4">
              Shelf Card Preview
            </h2>
            <div className="max-w-[210px] mx-auto">
              <BookCover
                book={{
                  title: title || 'Your Donated Book',
                  author: author || 'Author Name',
                  category,
                  coverUrl,
                  coverPalette: 'forest',
                }}
              />
            </div>
          </div>

          {user && myDonations.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-5">
              <h3 className="font-serif text-base font-semibold text-[#145442] dark:text-[#EDF4F0] mb-3">
                Your Recent Donations
              </h3>
              <ul className="space-y-3">
                {myDonations.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-3 text-sm border-b border-[#F0EFE7] dark:border-[#20362D] pb-2.5 last:border-none last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{d.title}</p>
                      <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4]">{d.author}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        d.status === 'approved'
                          ? 'text-[#1A6B4A] dark:text-[#6EE7B7]'
                          : d.status === 'pending'
                          ? 'text-[#B45309] dark:text-[#FBBF24]'
                          : 'text-red-600'
                      }`}
                    >
                      {d.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---- 3. Book Exchange ---- */
interface ExchangeViewProps {
  user: PublicUser | null;
  onRequireAuth: () => void;
  onRequestExchange: (book: Book) => void;
  onToast: (msg: string, type?: ToastType) => void;
  refreshTick: number;
}

export function ExchangeView({
  user,
  onRequireAuth,
  onRequestExchange,
  onToast,
  refreshTick,
}: ExchangeViewProps) {
  const [books, setBooks] = useState<Book[]>([]);
  const [exchanges, setExchanges] = useState<ExchangeRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const loadExchanges = () => {
    setLoading(true);
    api
      .getExchanges()
      .then((res) => {
        setBooks(res.exchangeableBooks);
        setExchanges(res.exchanges);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadExchanges();
  }, [user, refreshTick]);

  const handleAction = async (id: string, status: 'approved' | 'declined') => {
    try {
      const res = await api.updateExchangeStatus(id, status);
      if (status === 'approved') {
        const feedback = formatEmailFeedback(
          'Exchange approved and +30 points awarded!',
          res.emailDelivery
        );
        onToast(feedback.message, feedback.type);
      } else {
        onToast('Exchange request declined.', 'info');
      }
      loadExchanges();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update exchange.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#145442] dark:text-[#EDF4F0]">
          Book Exchange
        </h1>
        <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
          Swap books one-for-one with community readers. Approved swaps award +30 reward points to both readers.
        </p>
      </div>

      {/* Exchange Requests Status */}
      <section className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-6">
        <h2 className="font-serif text-xl font-bold text-[#145442] dark:text-[#EDF4F0] mb-4">
          Exchange Requests
        </h2>
        {loading ? (
          <p className="text-sm text-[#5B6B63]">Loading exchange requests...</p>
        ) : exchanges.length === 0 ? (
          <p className="text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
            No exchange requests yet. Choose any swap-eligible book below to propose a trade.
          </p>
        ) : (
          <div className="space-y-3">
            {exchanges.map((ex) => {
              const canApprove =
                user && (ex.ownerId === user.id || user.role === 'admin') && ex.status === 'pending';
              return (
                <div
                  key={ex.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl bg-[#F8F7F2] dark:bg-[#0D1814] border border-[#ECEAE0] dark:border-[#243B32] p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#145442] dark:text-[#EDF4F0]">
                      <span>{ex.offeredBookTitle}</span>
                      <Repeat className="h-3.5 w-3.5 text-[#28765B]" />
                      <span>{ex.targetBookTitle}</span>
                    </div>
                    <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4]">
                      {ex.requesterName} offered &ldquo;{ex.offeredBookTitle}&rdquo; ({ex.offeredBookCondition}) to {ex.ownerName}
                    </p>
                    <p className="text-xs text-[#6B7A72] dark:text-[#8DA79A] italic">
                      &ldquo;{ex.message}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-semibold capitalize px-2.5 py-1 rounded-lg ${
                        ex.status === 'approved' || ex.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : ex.status === 'pending'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                      }`}
                    >
                      {ex.status}
                    </span>

                    {canApprove && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAction(ex.id, 'approved')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#145442] text-white hover:bg-[#28765B]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAction(ex.id, 'declined')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#DDDCD2] dark:border-[#2A443A] text-[#5B6B63] hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Decline</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Books Available for Exchange */}
      <section>
        <h2 className="font-serif text-xl font-bold text-[#145442] dark:text-[#EDF4F0] mb-4">
          Books Open for Exchange
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {books.map((book) => (
            <div
              key={book.id}
              className="flex flex-col rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-4"
            >
              <BookCover book={book} className="aspect-[3/4] w-full mb-3" />
              <p className="text-xs text-[#28765B] dark:text-[#7ED3B2] font-medium">
                {book.category} · {book.condition}
              </p>
              <h3 className="font-serif text-base font-semibold text-[#145442] dark:text-[#EDF4F0] mt-1 line-clamp-1">
                {book.title}
              </h3>
              <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4] mt-0.5">
                Owner: {book.ownerName}
              </p>
              <button
                type="button"
                onClick={() => (user ? onRequestExchange(book) : onRequireAuth())}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold bg-[#145442] text-white hover:bg-[#28765B] dark:bg-[#F4CB72] dark:text-[#145442]"
              >
                <Repeat className="h-3.5 w-3.5" />
                <span>Request Exchange</span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---- 4. My Borrowings ---- */
interface MyBorrowingsViewProps {
  user: PublicUser | null;
  onRequireAuth: () => void;
  onReturned: (msg: string, type?: ToastType) => Promise<void>;
  refreshTick: number;
}

export function MyBorrowingsView({
  user,
  onRequireAuth,
  onReturned,
  refreshTick,
}: MyBorrowingsViewProps) {
  const [borrowings, setBorrowings] = useState<Borrowing[]>([]);
  const [loading, setLoading] = useState(false);
  const [returningId, setReturningId] = useState<string | null>(null);
  const [checkingReminders, setCheckingReminders] = useState(false);

  const load = () => {
    if (!user) return;
    setLoading(true);
    api
      .getMyBorrowings()
      .then((res) => setBorrowings(res.borrowings))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [user, refreshTick]);

  const handleReturn = async (id: string) => {
    setReturningId(id);
    try {
      const res = await api.returnBook(id);
      const feedback = formatEmailFeedback(
        `Book returned! You earned +${res.pointsEarned} reward points.`,
        res.emailDelivery
      );
      await onReturned(feedback.message, feedback.type);
      load();
    } catch (err) {
      await onReturned(err instanceof Error ? err.message : 'Unable to return book.', 'error');
    } finally {
      setReturningId(null);
    }
  };

  const handleCheckReminders = async () => {
    setCheckingReminders(true);
    try {
      const res = await api.checkDueReminders();
      if (res.failedCount > 0) {
        await onReturned(
          `Reminder email sending failed (${res.failedCount} failed): ${res.lastError || 'Check Resend API configuration.'}`,
          'error'
        );
      } else if (res.sentCount > 0) {
        await onReturned(
          `Sent ${res.sentCount} due-date / overdue reminder email(s).`,
          'success'
        );
      } else if (res.loggedCount > 0) {
        await onReturned(
          `Logged ${res.loggedCount} due-date / overdue reminder(s) in Server Outbox (RESEND_API_KEY not configured).`,
          'info'
        );
      } else {
        await onReturned(
          'All your active borrowings are within their comfortable loan window.',
          'info'
        );
      }
      load();
    } catch (err) {
      await onReturned(
        err instanceof Error ? err.message : 'Unable to check due reminders.',
        'error'
      );
    } finally {
      setCheckingReminders(false);
    }
  };

  if (!user) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-10 text-center max-w-lg mx-auto my-8">
        <BookOpen className="h-10 w-10 mx-auto text-[#145442] dark:text-[#F4CB72]" />
        <h2 className="mt-3 font-serif text-2xl font-bold text-[#145442] dark:text-[#EDF4F0]">
          Sign In to View Your Borrowings
        </h2>
        <p className="mt-2 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
          Track issue dates, due dates, email reminders, and return borrowed community books.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-5 px-5 py-2.5 rounded-xl bg-[#145442] text-white font-semibold text-sm hover:bg-[#28765B]"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#145442] dark:text-[#EDF4F0]">
            My Borrowings
          </h1>
          <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
            Manage active loans, view due dates, and return books back to the community shelf.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCheckReminders}
          disabled={checkingReminders}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#145442] dark:border-[#F4CB72] text-xs font-semibold text-[#145442] dark:text-[#F4CB72] hover:bg-[#145442]/5 whitespace-nowrap self-start"
        >
          {checkingReminders ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Mail className="h-4 w-4" />
          )}
          <span>Check Due Reminders</span>
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#5B6B63]">Loading your borrowings...</div>
      ) : borrowings.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-12 text-center">
          <Sparkles className="h-9 w-9 mx-auto text-[#28765B]" />
          <h3 className="mt-3 font-serif text-lg font-semibold text-[#145442] dark:text-[#EDF4F0]">
            No borrowed books yet
          </h3>
          <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
            Explore Discover Books to borrow your first title from the community!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {borrowings.map((b) => {
            const isReturned = b.status === 'returned';
            const isOverdue = b.status === 'overdue';
            return (
              <div
                key={b.id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-5"
              >
                <div className="flex items-start gap-4">
                  <BookCover
                    book={{
                      title: b.bookTitle,
                      author: b.bookAuthor,
                      category: 'Fiction',
                      coverUrl: b.bookCoverUrl,
                      coverPalette: 'forest',
                    }}
                    className="w-14 aspect-[3/4] shrink-0"
                  />
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#145442] dark:text-[#EDF4F0]">
                      {b.bookTitle}
                    </h3>
                    <p className="text-sm text-[#5B6B63] dark:text-[#A9BEB4]">{b.bookAuthor}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4D5C55] dark:text-[#CBE2D9] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#28765B]" />
                        Issued: {new Date(b.issueDate).toLocaleDateString('en-US', { dateStyle: 'medium' })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#D97706]" />
                        Due: {new Date(b.dueDate).toLocaleDateString('en-US', { dateStyle: 'medium' })}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#6B7A72] dark:text-[#8DA79A]">
                      {b.returnInstructions}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end md:self-center">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-lg ${
                      isReturned
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : isOverdue
                        ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {isReturned ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : isOverdue ? (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" />
                    )}
                    <span className="capitalize">{b.status}</span>
                  </span>

                  {!isReturned && (
                    <button
                      type="button"
                      disabled={returningId === b.id}
                      onClick={() => handleReturn(b.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#145442] text-white hover:bg-[#28765B] dark:bg-[#F4CB72] dark:text-[#145442] disabled:opacity-60 whitespace-nowrap"
                    >
                      {returningId === b.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="h-3.5 w-3.5" />
                      )}
                      <span>Return Book</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---- 5. Wishlist ---- */
interface WishlistViewProps {
  user: PublicUser | null;
  books: Book[];
  wishlistIds: Set<string>;
  onRequireAuth: () => void;
  onToggleWishlist: (bookId: string) => void;
  onBorrow: (book: Book) => void;
  onSelectBook: (book: Book) => void;
}

export function WishlistView({
  user,
  books,
  wishlistIds,
  onRequireAuth,
  onToggleWishlist,
  onBorrow,
  onSelectBook,
}: WishlistViewProps) {
  if (!user) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-10 text-center max-w-lg mx-auto my-8">
        <Heart className="h-10 w-10 mx-auto text-[#145442] dark:text-[#F4CB72]" />
        <h2 className="mt-3 font-serif text-2xl font-bold text-[#145442] dark:text-[#EDF4F0]">
          Sign In to Save Your Wishlist
        </h2>
        <p className="mt-2 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
          Bookmark books you want to read next and borrow them when they return to the shelf.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-5 px-5 py-2.5 rounded-xl bg-[#145442] text-white font-semibold text-sm hover:bg-[#28765B]"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  const savedBooks = books.filter((b) => wishlistIds.has(b.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#145442] dark:text-[#EDF4F0]">
          Wishlist
        </h1>
        <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
          Your curated reading queue ({savedBooks.length} saved)
        </p>
      </div>

      {savedBooks.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-12 text-center">
          <Heart className="h-10 w-10 mx-auto text-[#28765B] opacity-60" />
          <h3 className="mt-3 font-serif text-lg font-semibold text-[#145442] dark:text-[#EDF4F0]">
            Your wishlist is empty
          </h3>
          <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
            Click the heart icon on any book card to save it here for later.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {savedBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              isWishlisted={true}
              onToggleWishlist={onToggleWishlist}
              onBorrow={onBorrow}
              onSelect={onSelectBook}
            />
          ))}
        </div>
      )}
    </div>
  );
}
