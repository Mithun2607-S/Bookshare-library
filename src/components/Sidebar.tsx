import {
  Bell,
  BookHeart,
  BookOpen,
  Compass,
  Gift,
  Heart,
  LayoutDashboard,
  LogIn,
  LogOut,
  Repeat,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import type { PublicUser } from '../types';

export type NavPage =
  | 'dashboard'
  | 'discover'
  | 'donate'
  | 'exchange'
  | 'borrowings'
  | 'wishlist'
  | 'community'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'admin';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  unreadCount: number;
  user: PublicUser | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'discover', label: 'Discover Books', icon: Compass },
  { id: 'donate', label: 'Donate a Book', icon: Gift },
  { id: 'exchange', label: 'Book Exchange', icon: Repeat },
  { id: 'borrowings', label: 'My Borrowings', icon: BookOpen },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'community', label: 'Community', icon: Users },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'admin', label: 'Admin Console', icon: ShieldCheck },
];

export function Sidebar({
  activePage,
  onNavigate,
  unreadCount,
  user,
  onOpenAuth,
  onLogout,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#145442] text-white select-none">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-6 py-6 border-b border-white/10">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#F4CB72] rounded-lg"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4CB72] text-[#145442] shadow-sm">
            <BookHeart className="h-5 w-5" />
          </div>
          <div>
            <span className="font-serif text-xl font-bold tracking-tight text-white block leading-none">
              BookShare
            </span>
            <span className="text-[11px] text-[#CBE2D9] tracking-wide mt-1 block">
              Community Library
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#F4CB72] ${
                isActive
                  ? 'bg-[#28765B] text-white shadow-sm'
                  : 'text-[#D6EAE1] hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive ? 'text-[#F4CB72]' : 'text-[#B5D6C9]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'notifications' && unreadCount > 0 && (
                <span className="tabular-nums text-xs font-semibold bg-[#F4CB72] text-[#145442] px-2 py-0.5 rounded-md">
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div className="p-4 border-t border-white/10">
        {user ? (
          <div className="space-y-2">
            <div className="flex items-center gap-3 px-2 py-1.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#28765B] text-[#F4CB72] font-serif font-semibold text-sm">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{user.name}</p>
                <p className="text-xs text-[#CBE2D9] truncate tabular-nums">
                  {user.role === 'admin' ? 'Administrator' : `${user.rewardPoints} pts`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#E8F3EE] hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <LogOut className="h-[18px] w-[18px] text-[#F4CB72]" />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenAuth();
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#F4CB72] text-[#145442] hover:bg-[#f7d68d] transition-colors whitespace-nowrap"
          >
            <LogIn className="h-4 w-4" />
            <span>Sign In / Join</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
