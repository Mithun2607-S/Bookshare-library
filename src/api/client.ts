import type {
  ActivityItem,
  Book,
  BookCategory,
  BookCondition,
  Borrowing,
  DashboardPayload,
  Donation,
  EmailDeliveryResult,
  EmailLog,
  ExchangeRequest,
  MongoDiagnosticReport,
  NotificationItem,
  PublicUser,
} from '../types';

export type ToastType = 'success' | 'error' | 'info';

export function formatEmailFeedback(
  baseMessage: string,
  emailDelivery?: EmailDeliveryResult | null
): { message: string; type: ToastType } {
  if (!emailDelivery) {
    return { message: baseMessage, type: 'success' };
  }
  if (emailDelivery.status === 'failed') {
    const reason =
      emailDelivery.errorMessage || 'Email provider rejected the message or delivery failed.';
    return {
      message: `${baseMessage} Email delivery failed: ${reason}`,
      type: 'error',
    };
  }
  if (emailDelivery.deliveryMode === 'resend' && emailDelivery.status === 'sent') {
    return {
      message: `${baseMessage} Confirmation email sent to ${emailDelivery.to}.`,
      type: 'success',
    };
  }
  return {
    message: `${baseMessage} Email saved to Server Outbox (RESEND_API_KEY not configured).`,
    type: 'info',
  };
}

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export const api = {
  getDashboard: () => request<DashboardPayload>('/api/dashboard'),

  getBooks: (params?: {
    q?: string;
    category?: string;
    availability?: string;
    sort?: string;
    exchangeOnly?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.category && params.category !== 'All') qs.set('category', params.category);
    if (params?.availability && params.availability !== 'all') qs.set('availability', params.availability);
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.exchangeOnly) qs.set('exchangeOnly', 'true');
    const query = qs.toString();
    return request<{ books: Book[] }>(`/api/books${query ? `?${query}` : ''}`);
  },

  register: (payload: { name: string; email: string; password: string; organization: string }) =>
    request<{ token: string; user: PublicUser; emailDelivery?: EmailDeliveryResult | null }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request<{ user: PublicUser }>('/api/auth/me'),

  updateProfile: (payload: {
    name?: string;
    organization?: string;
    bio?: string;
    emailNotifications?: boolean;
  }) =>
    request<{ user: PublicUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  donateBook: (payload: {
    title: string;
    author: string;
    category: BookCategory;
    condition: BookCondition;
    description: string;
    coverUrl?: string;
    location?: string;
    isbn?: string;
    pages?: number;
    publishedYear?: number;
    availableForExchange?: boolean;
    publishImmediately?: boolean;
  }) =>
    request<{
      book: Book;
      approved: boolean;
      message: string;
      emailDelivery?: EmailDeliveryResult | null;
    }>('/api/books/donate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyDonations: () => request<{ donations: Donation[] }>('/api/donations/my'),

  borrowBook: (payload: { bookId: string; loanDays: number; returnInstructions?: string }) =>
    request<{ borrowing: Borrowing; emailDelivery?: EmailDeliveryResult | null }>('/api/borrowings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyBorrowings: () => request<{ borrowings: Borrowing[] }>('/api/borrowings/my'),

  returnBook: (borrowingId: string) =>
    request<{
      borrowing: Borrowing;
      pointsEarned: number;
      emailDelivery?: EmailDeliveryResult | null;
    }>(`/api/borrowings/${encodeURIComponent(borrowingId)}/return`, { method: 'POST' }),

  checkDueReminders: () =>
    request<{
      sentCount: number;
      loggedCount: number;
      failedCount: number;
      lastError?: string;
    }>('/api/borrowings/check-reminders', { method: 'POST' }),

  getExchanges: () =>
    request<{ exchangeableBooks: Book[]; exchanges: ExchangeRequest[] }>('/api/exchanges'),

  requestExchange: (payload: {
    targetBookId: string;
    offeredBookTitle: string;
    offeredBookAuthor: string;
    offeredBookCondition: BookCondition;
    message: string;
  }) =>
    request<{ exchange: ExchangeRequest }>('/api/exchanges/request', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateExchangeStatus: (id: string, status: 'approved' | 'declined' | 'completed') =>
    request<{ exchange: ExchangeRequest; emailDelivery?: EmailDeliveryResult | null }>(
      `/api/exchanges/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    ),

  getWishlist: () => request<{ bookIds: string[]; books: Book[] }>('/api/wishlist'),

  toggleWishlist: (bookId: string) =>
    request<{ saved: boolean; bookId: string }>('/api/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ bookId }),
    }),

  getCommunity: () => request<{ members: PublicUser[]; activities: ActivityItem[] }>('/api/community'),

  getNotifications: () =>
    request<{ notifications: NotificationItem[]; emailLogs: EmailLog[] }>('/api/notifications'),

  markNotificationRead: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    }),

  markAllNotificationsRead: () =>
    request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),

  // Admin
  getAdminStatus: () =>
    request<{
      hasEnvPasscode: boolean;
      claimed: boolean;
      configured: boolean;
      storageMode: 'mongodb' | 'local';
      storageNotice: string;
      mongo: MongoDiagnosticReport;
      emailConfigured: boolean;
      adminEmailConfigured: boolean;
    }>('/api/admin/status'),

  claimAdmin: (passcode: string) =>
    request<{ token: string; user: PublicUser }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  loginAdmin: (passcode: string) =>
    request<{ token: string; user: PublicUser }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  getAdminOverview: () =>
    request<{
      users: PublicUser[];
      books: Book[];
      borrowings: Borrowing[];
      donations: Donation[];
      exchanges: ExchangeRequest[];
      emailLogs: EmailLog[];
      readingGoalTarget: number;
      mongo: MongoDiagnosticReport;
    }>('/api/admin/overview'),

  testMongoConnection: () =>
    request<{ mongo: MongoDiagnosticReport }>('/api/admin/mongodb/test', {
      method: 'POST',
    }),

  reviewDonation: (id: string, status: 'approved' | 'rejected') =>
    request<{ donation: Donation; emailDelivery?: EmailDeliveryResult | null }>(
      `/api/admin/donations/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    ),

  updateAdminBook: (
    id: string,
    patch: { availability?: 'available' | 'borrowed' | 'reserved'; availableForExchange?: boolean }
  ) =>
    request<{ book: Book }>(`/api/admin/books/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteAdminBook: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/books/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateAdminUserRole: (id: string, role: 'member' | 'admin') =>
    request<{ user: PublicUser }>(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  updateReadingGoal: (readingGoalTarget: number) =>
    request<{ readingGoalTarget: number }>('/api/admin/goal', {
      method: 'PATCH',
      body: JSON.stringify({ readingGoalTarget }),
    }),
};
