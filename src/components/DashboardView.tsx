import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookCheck,
  BookOpen,
  BookPlus,
  Gift,
  Leaf,
  Repeat,
  RotateCcw,
  Search,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import type { Book, BookCategory, DashboardPayload } from '../types';
import { BookCard } from './BookCard';
import type { NavPage } from './Sidebar';

const CATEGORIES: Array<'All' | BookCategory> = [
  'All',
  'Fiction',
  'Science',
  'Technology',
  'Biography',
  'History',
  'Self-development',
];

interface DashboardViewProps {
  data: DashboardPayload | null;
  allBooks: Book[];
  loading: boolean;
  wishlistIds: Set<string>;
  onNavigate: (page: NavPage) => void;
  onToggleWishlist: (bookId: string) => void;
  onBorrow: (book: Book) => void;
  onSelectBook: (book: Book) => void;
}

export function DashboardView({
  data,
  allBooks,
  loading,
  wishlistIds,
  onNavigate,
  onToggleWishlist,
  onBorrow,
  onSelectBook,
}: DashboardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | BookCategory>('All');

  const filteredPopular = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBooks
      .filter((b) => {
        const matchesCategory = selectedCategory === 'All' || b.category === selectedCategory;
        const matchesQuery =
          !q ||
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q);
        return matchesCategory && matchesQuery;
      })
      .slice(0, 8);
  }, [allBooks, searchQuery, selectedCategory]);

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-56 rounded-2xl bg-[#E9E7DC] dark:bg-[#192C25]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#E9E7DC] dark:bg-[#192C25]" />
          ))}
        </div>
      </div>
    );
  }

  const stats = data?.stats ?? {
    totalBooksAvailable: 0,
    totalBooksDonated: 0,
    communityMembers: 0,
    userRewardPoints: 0,
  };

  const impact = data?.readingImpact ?? {
    totalBooksShared: 12,
    booksReused: 12,
    goalTarget: 18,
    goalPercent: 67,
  };

  const activities = data?.recentActivity ?? [];

  const statCards = [
    {
      label: 'Total Books Available',
      value: stats.totalBooksAvailable,
      icon: BookOpen,
      detail: 'Ready on community shelves',
    },
    {
      label: 'Total Books Donated',
      value: stats.totalBooksDonated,
      icon: Gift,
      detail: 'Contributed by readers',
    },
    {
      label: 'Community Members',
      value: stats.communityMembers,
      icon: Users,
      detail: 'Students, schools & readers',
    },
    {
      label: 'Your Reward Points',
      value: stats.userRewardPoints,
      icon: Award,
      detail: 'Earned from sharing books',
    },
  ];

  const quickActions = [
    {
      title: 'Donate a Book',
      description: 'Upload cover details and share a book with your community.',
      icon: BookPlus,
      page: 'donate' as NavPage,
      accent: 'bg-[#145442] text-[#F4CB72]',
    },
    {
      title: 'Borrow a Book',
      description: 'Browse available titles and reserve your next read.',
      icon: BookCheck,
      page: 'discover' as NavPage,
      accent: 'bg-[#28765B] text-white',
    },
    {
      title: 'Exchange Books',
      description: 'Swap books directly with fellow community readers.',
      icon: Repeat,
      page: 'exchange' as NavPage,
      accent: 'bg-[#F4CB72] text-[#145442]',
    },
    {
      title: 'Return a Book',
      description: 'Track due dates and confirm your returned copies.',
      icon: RotateCcw,
      page: 'borrowings' as NavPage,
      accent: 'bg-[#E8E6DA] dark:bg-[#1F352C] text-[#145442] dark:text-[#F4CB72]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-[#145442] text-white shadow-[0_14px_34px_rgba(20,84,66,0.18)]">
        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] items-stretch">
          <div className="relative z-10 p-7 sm:p-10 flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F4CB72]">
              Community Reading Exchange
            </p>
            <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-bold leading-tight text-white max-w-xl">
              Share a book, spread knowledge.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#D7EAE2] max-w-lg leading-relaxed">
              Discover your next favourite read, pass on a story, and help books find new homes in your community.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('discover')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F4CB72] text-[#145442] font-semibold text-sm hover:bg-[#f7d68d] transition-colors shadow-sm whitespace-nowrap"
              >
                <span>Explore Books</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('donate')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 text-white font-medium text-sm hover:bg-white/20 transition-colors whitespace-nowrap"
              >
                <span>Donate a Title</span>
              </button>
            </div>
          </div>

          <div className="relative min-h-[220px] lg:min-h-full">
            <img
              src="/src/assets/images/hero_community_library_1797048546860.jpg"
              alt="Sunlit community library reading room with wooden bookshelves"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#145442] via-[#145442]/45 to-transparent lg:block hidden"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#145442]/70 via-transparent to-transparent lg:hidden"
            />
          </div>
        </div>
      </section>

      {/* Statistics Cards */}
      <section aria-label="Library statistics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-5 shadow-[0_2px_10px_rgba(20,84,66,0.03)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#5B6B63] dark:text-[#A9BEB4]">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-serif text-3xl font-bold text-[#145442] dark:text-[#EDF4F0] tabular-nums">
                    {stat.value}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4F2E8] dark:bg-[#1C3229] text-[#145442] dark:text-[#F4CB72]">
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2 text-xs text-[#6B7A72] dark:text-[#8DA79A]">{stat.detail}</p>
            </div>
          );
        })}
      </section>

      {/* Quick Actions */}
      <section aria-label="Quick actions">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-xl font-bold text-[#145442] dark:text-[#EDF4F0]">
            Quick Actions
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.title}
                type="button"
                onClick={() => onNavigate(action.page)}
                className="group text-left rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-5 shadow-[0_2px_10px_rgba(20,84,66,0.03)] hover:border-[#28765B] dark:hover:border-[#F4CB72] hover:-translate-y-0.5 transition-all duration-150"
              >
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${action.accent} mb-3.5`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-serif text-base font-semibold text-[#145442] dark:text-[#EDF4F0] flex items-center justify-between">
                  <span>{action.title}</span>
                  <ArrowRight className="h-4 w-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-[#28765B] dark:text-[#F4CB72]" />
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5B6B63] dark:text-[#A9BEB4]">
                  {action.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Books */}
      <section aria-label="Popular books">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#145442] dark:text-[#EDF4F0]">
              Popular Books
            </h2>
            <p className="text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
              Most borrowed and shared editions across our neighborhood shelves
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7A72]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, author..."
              aria-label="Search popular books"
              className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-white dark:bg-[#13221C] pl-10 pr-4 py-2 text-sm focus:border-[#145442] focus:outline-none"
            />
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-5">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#145442] text-white dark:bg-[#F4CB72] dark:text-[#145442]'
                    : 'bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] text-[#4D5C55] dark:text-[#CBE2D9] hover:border-[#28765B]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {filteredPopular.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-10 text-center">
            <p className="font-serif text-lg font-semibold text-[#145442] dark:text-[#EDF4F0]">
              No matching books found
            </p>
            <p className="text-sm text-[#5B6B63] dark:text-[#A9BEB4] mt-1">
              Try clearing your search or choosing another category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredPopular.map((book) => (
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
      </section>

      {/* Bottom Row: Recent Activity + Reading Impact */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 items-stretch">
        {/* Recent Activity */}
        <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-bold text-[#145442] dark:text-[#EDF4F0]">
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('community')}
              className="text-xs font-semibold text-[#28765B] dark:text-[#F4CB72] hover:underline"
            >
              View Community
            </button>
          </div>

          <ul className="divide-y divide-[#F0EFE7] dark:divide-[#20362D]">
            {activities.slice(0, 6).map((act) => {
              const Icon =
                act.type === 'donation'
                  ? Gift
                  : act.type === 'borrow'
                  ? BookOpen
                  : act.type === 'return'
                  ? RotateCcw
                  : act.type === 'exchange'
                  ? Repeat
                  : UserPlus;
              return (
                <li key={act.id} className="py-3 flex items-start gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F2E8] dark:bg-[#1C3229] text-[#145442] dark:text-[#F4CB72]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1C2A24] dark:text-[#EDF4F0]">
                      {act.title}
                    </p>
                    <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4] mt-0.5">
                      {act.detail}
                    </p>
                  </div>
                  <span className="text-xs text-[#7B8881] dark:text-[#8DA79A] whitespace-nowrap tabular-nums">
                    {new Date(act.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Reading Impact */}
        <div className="rounded-2xl bg-[#145442] text-white p-6 flex flex-col justify-between shadow-[0_8px_24px_rgba(20,84,66,0.14)]">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F4CB72]">
                <Leaf className="h-4 w-4" />
                Reading Impact
              </span>
              <Sparkles className="h-4 w-4 text-[#F4CB72]" />
            </div>

            <h2 className="mt-3 font-serif text-2xl font-bold text-white">
              Sustainability Through Shared Stories
            </h2>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-white/10 p-4">
                <p className="text-xs text-[#CBE2D9]">Total Books Shared</p>
                <p className="mt-1 font-serif text-3xl font-bold tabular-nums text-white">
                  {impact.totalBooksShared}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 p-4">
                <p className="text-xs text-[#CBE2D9]">Books Reused</p>
                <p className="mt-1 font-serif text-3xl font-bold tabular-nums text-[#F4CB72]">
                  {impact.booksReused}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/15">
            <div className="flex items-center justify-between text-xs font-medium text-[#E4F1EB] mb-2">
              <span>Community Reading Goal ({impact.goalTarget} books)</span>
              <span className="tabular-nums font-semibold text-[#F4CB72]">
                {impact.goalPercent}%
              </span>
            </div>
            <div
              className="h-3 w-full rounded-full bg-white/15 overflow-hidden"
              role="progressbar"
              aria-valuenow={impact.goalPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-[#F4CB72] transition-all duration-500"
                style={{ width: `${impact.goalPercent}%` }}
              />
            </div>
            <p className="mt-3 text-sm font-medium text-[#EDF4F0] tabular-nums">
              {impact.totalBooksShared} books shared – Community reading goal {impact.goalPercent}% achieved.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
