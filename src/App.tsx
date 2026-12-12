import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Bell, CheckCircle2, Info, Menu, Moon, Sun, User, X } from 'lucide-react';
import { api, formatEmailFeedback, setAuthToken, type ToastType } from './api/client';
import {
  AdminConsoleView,
  CommunityView,
  NotificationsView,
  ProfileSettingsView,
} from './components/AccountAdminPages';
import {
  DiscoverBooksView,
  DonateBookView,
  ExchangeView,
  MyBorrowingsView,
  WishlistView,
} from './components/CatalogPages';
import { DashboardView } from './components/DashboardView';
import {
  AuthModal,
  BookDetailModal,
  BorrowModal,
  ExchangeRequestModal,
} from './components/Modals';
import { Sidebar, type NavPage } from './components/Sidebar';
import type {
  Book,
  BookCondition,
  DashboardPayload,
  EmailDeliveryResult,
  PublicUser,
} from './types';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const [user, setUser] = useState<PublicUser | null>(null);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [detailBook, setDetailBook] = useState<Book | null>(null);
  const [borrowBookTarget, setBorrowBookTarget] = useState<Book | null>(null);
  const [exchangeBookTarget, setExchangeBookTarget] = useState<Book | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, type === 'error' ? 7000 : 4500);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const loadPublicData = useCallback(async () => {
    try {
      const [dashRes, booksRes] = await Promise.all([api.getDashboard(), api.getBooks()]);
      setDashboard(dashRes);
      setBooks(booksRes.books);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load library catalog.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const loadUserScopedData = useCallback(async (currentUser: PublicUser | null) => {
    if (!currentUser) {
      setWishlistIds(new Set());
      setUnreadCount(0);
      return;
    }
    try {
      const [meRes, wishRes, notifRes] = await Promise.all([
        api.getMe(),
        api.getWishlist(),
        api.getNotifications(),
      ]);
      setUser(meRes.user);
      setWishlistIds(new Set(wishRes.bookIds));
      setUnreadCount(notifRes.notifications.filter((n) => !n.read).length);
    } catch {
      // Ignore if session expired
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  const refreshAll = useCallback(async () => {
    await loadPublicData();
    await loadUserScopedData(user);
    setRefreshTick((t) => t + 1);
  }, [loadPublicData, loadUserScopedData, user]);

  const handleAuthSuccess = async (
    loggedInUser: PublicUser,
    emailDelivery?: EmailDeliveryResult | null
  ) => {
    setUser(loggedInUser);
    await loadPublicData();
    await loadUserScopedData(loggedInUser);
    if (emailDelivery) {
      const feedback = formatEmailFeedback(`Welcome, ${loggedInUser.name}!`, emailDelivery);
      showToast(feedback.message, feedback.type);
    } else {
      showToast(`Welcome, ${loggedInUser.name}!`);
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setWishlistIds(new Set());
    setUnreadCount(0);
    setActivePage('dashboard');
    loadPublicData();
    showToast('Signed out of BookShare.');
  };

  const handleToggleWishlist = async (bookId: string) => {
    if (!user) {
      setAuthModalOpen(true);
      showToast('Sign in to save books to your wishlist.');
      return;
    }
    try {
      const res = await api.toggleWishlist(bookId);
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (res.saved) next.add(bookId);
        else next.delete(bookId);
        return next;
      });
      showToast(res.saved ? 'Saved book to your wishlist.' : 'Removed book from wishlist.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update wishlist.', 'error');
    }
  };

  const handleStartBorrow = (book: Book) => {
    if (book.availability !== 'available') {
      showToast(`"${book.title}" is currently unavailable.`, 'info');
      return;
    }
    if (!user) {
      setAuthModalOpen(true);
      showToast('Please sign in or create an account to borrow books.', 'info');
      return;
    }
    setBorrowBookTarget(book);
  };

  const handleConfirmBorrow = async (bookId: string, loanDays: number) => {
    try {
      const res = await api.borrowBook({ bookId, loanDays });
      await refreshAll();
      const feedback = formatEmailFeedback(
        `Borrowed "${res.borrowing.bookTitle}"!`,
        res.emailDelivery
      );
      showToast(feedback.message, feedback.type);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to borrow book.', 'error');
    }
  };

  const handleStartExchange = (book: Book) => {
    if (!user) {
      setAuthModalOpen(true);
      showToast('Please sign in to propose a book exchange.');
      return;
    }
    setExchangeBookTarget(book);
  };

  const handleSubmitExchange = async (payload: {
    targetBookId: string;
    offeredBookTitle: string;
    offeredBookAuthor: string;
    offeredBookCondition: BookCondition;
    message: string;
  }) => {
    try {
      await api.requestExchange(payload);
      await refreshAll();
      showToast('Book exchange request sent!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send exchange request.', 'error');
    }
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const firstName = user ? user.name.split(' ')[0] : 'reader';

  return (
    <div className="min-h-screen flex bg-[#F8F7F2] dark:bg-[#0D1814] text-[#1C2A24] dark:text-[#EDF4F0] transition-colors duration-200">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        unreadCount={unreadCount}
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 bg-[#F8F7F2]/90 dark:bg-[#0D1814]/90 backdrop-blur-md border-b border-[#E5E3D8] dark:border-[#1E332B] px-4 sm:px-8 py-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden rounded-xl p-2 bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] text-[#145442] dark:text-[#EDF4F0]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#5B6B63] dark:text-[#A9BEB4] truncate">
                  {todayFormatted}
                </p>
                <p className="font-serif text-lg sm:text-xl font-bold text-[#145442] dark:text-[#EDF4F0] truncate">
                  Good morning, {firstName}!
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] text-[#145442] dark:text-[#F4CB72] hover:border-[#28765B] transition-colors"
              >
                {darkMode ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
              </button>

              <button
                type="button"
                onClick={() => setActivePage('notifications')}
                aria-label="Open notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] text-[#145442] dark:text-[#EDF4F0] hover:border-[#28765B] transition-colors"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F4CB72] px-1 text-[10px] font-bold text-[#145442] tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => (user ? setActivePage('profile') : setAuthModalOpen(true))}
                aria-label={user ? 'Open profile' : 'Sign in'}
                className="flex items-center gap-2 h-10 px-3 rounded-xl bg-[#145442] text-white hover:bg-[#28765B] transition-colors text-xs font-semibold whitespace-nowrap"
              >
                <User className="h-4 w-4 text-[#F4CB72]" />
                <span className="hidden sm:inline">{user ? user.name.split(' ')[0] : 'Sign In'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Page Content */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8">
          <div className="max-w-7xl mx-auto">
            {activePage === 'dashboard' && (
              <DashboardView
                data={dashboard}
                allBooks={books}
                loading={loading}
                wishlistIds={wishlistIds}
                onNavigate={setActivePage}
                onToggleWishlist={handleToggleWishlist}
                onBorrow={handleStartBorrow}
                onSelectBook={setDetailBook}
              />
            )}

            {activePage === 'discover' && (
              <DiscoverBooksView
                books={books}
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onBorrow={handleStartBorrow}
                onSelectBook={setDetailBook}
              />
            )}

            {activePage === 'donate' && (
              <DonateBookView
                user={user}
                onRequireAuth={() => setAuthModalOpen(true)}
                onDonated={async (msg, emailDelivery) => {
                  await refreshAll();
                  const feedback = formatEmailFeedback(msg, emailDelivery);
                  showToast(feedback.message, feedback.type);
                }}
              />
            )}

            {activePage === 'exchange' && (
              <ExchangeView
                user={user}
                onRequireAuth={() => setAuthModalOpen(true)}
                onRequestExchange={handleStartExchange}
                onToast={(msg, type) => {
                  refreshAll();
                  showToast(msg, type);
                }}
                refreshTick={refreshTick}
              />
            )}

            {activePage === 'borrowings' && (
              <MyBorrowingsView
                user={user}
                onRequireAuth={() => setAuthModalOpen(true)}
                onReturned={async (msg, type) => {
                  await refreshAll();
                  showToast(msg, type);
                }}
                refreshTick={refreshTick}
              />
            )}

            {activePage === 'wishlist' && (
              <WishlistView
                user={user}
                books={books}
                wishlistIds={wishlistIds}
                onRequireAuth={() => setAuthModalOpen(true)}
                onToggleWishlist={handleToggleWishlist}
                onBorrow={handleStartBorrow}
                onSelectBook={setDetailBook}
              />
            )}

            {activePage === 'community' && <CommunityView />}

            {activePage === 'notifications' && (
              <NotificationsView
                user={user}
                onRequireAuth={() => setAuthModalOpen(true)}
                onUpdated={() => loadUserScopedData(user)}
              />
            )}

            {(activePage === 'profile' || activePage === 'settings') && (
              <ProfileSettingsView
                mode={activePage}
                user={user}
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode((d) => !d)}
                onRequireAuth={() => setAuthModalOpen(true)}
                onUserUpdated={(updated) => setUser(updated)}
                onToast={showToast}
              />
            )}

            {activePage === 'admin' && (
              <AdminConsoleView
                user={user}
                onAdminAuthenticated={handleAuthSuccess}
                onDataChanged={refreshAll}
                onToast={showToast}
              />
            )}
          </div>
        </main>
      </div>

      {/* Interactive Modals */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <BookDetailModal
        book={detailBook}
        isWishlisted={detailBook ? wishlistIds.has(detailBook.id) : false}
        onClose={() => setDetailBook(null)}
        onToggleWishlist={handleToggleWishlist}
        onBorrow={handleStartBorrow}
        onRequestExchange={handleStartExchange}
      />

      <BorrowModal
        book={borrowBookTarget}
        onClose={() => setBorrowBookTarget(null)}
        onConfirm={handleConfirmBorrow}
      />

      <ExchangeRequestModal
        book={exchangeBookTarget}
        onClose={() => setExchangeBookTarget(null)}
        onSubmit={handleSubmitExchange}
      />

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 shadow-xl border text-sm ${
              t.type === 'error'
                ? 'bg-red-700 text-white border-red-400/30'
                : t.type === 'info'
                ? 'bg-[#1D4E40] text-white border-white/15'
                : 'bg-[#145442] text-white border-white/10'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              {t.type === 'error' ? (
                <AlertCircle className="h-4 w-4 text-red-200 shrink-0" />
              ) : t.type === 'info' ? (
                <Info className="h-4 w-4 text-[#F4CB72] shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-[#F4CB72] shrink-0" />
              )}
              <span className="break-words">{t.message}</span>
            </span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              aria-label="Dismiss notification"
              className="text-white/70 hover:text-white shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
