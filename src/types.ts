export type BookCategory =
  | 'Fiction'
  | 'Science'
  | 'Technology'
  | 'Biography'
  | 'History'
  | 'Self-development';

export type BookCondition = 'Like New' | 'Very Good' | 'Good' | 'Well Loved';

export type BookAvailability = 'available' | 'borrowed' | 'reserved' | 'pending_approval';

export type UserRole = 'member' | 'admin';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization: string;
  bio: string;
  rewardPoints: number;
  booksDonated: number;
  booksBorrowed: number;
  booksExchanged: number;
  emailNotifications: boolean;
  joinedAt: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  category: BookCategory;
  condition: BookCondition;
  description: string;
  coverUrl: string;
  coverPalette?: string;
  availability: BookAvailability;
  availableForExchange: boolean;
  ownerId: string;
  ownerName: string;
  borrowCount: number;
  pages: number;
  publishedYear: number;
  isbn: string;
  location: string;
  createdAt: string;
}

export interface Borrowing {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCoverUrl: string;
  userId: string;
  userName: string;
  userEmail: string;
  issueDate: string;
  dueDate: string;
  returnedAt: string | null;
  status: 'issued' | 'returned' | 'overdue';
  reminderSent: boolean;
  overdueAlertSent: boolean;
  returnInstructions: string;
}

export interface Donation {
  id: string;
  bookId: string;
  title: string;
  author: string;
  category: BookCategory;
  condition: BookCondition;
  description: string;
  coverUrl: string;
  donorId: string;
  donorName: string;
  donorEmail: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt: string | null;
}

export interface ExchangeRequest {
  id: string;
  targetBookId: string;
  targetBookTitle: string;
  targetBookAuthor: string;
  ownerId: string;
  ownerName: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  offeredBookTitle: string;
  offeredBookAuthor: string;
  offeredBookCondition: BookCondition;
  message: string;
  status: 'pending' | 'approved' | 'declined' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export interface WishlistItem {
  id: string;
  userId: string;
  bookId: string;
  createdAt: string;
}

export type NotificationType =
  | 'borrow_confirmation'
  | 'book_issued'
  | 'due_approaching'
  | 'overdue'
  | 'book_returned'
  | 'request_approved'
  | 'community';

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  relatedBookId?: string;
}

export interface EmailLog {
  id: string;
  to: string;
  recipientName: string;
  subject: string;
  eventType:
    | 'WELCOME_REGISTRATION'
    | 'BORROW_CONFIRMATION'
    | 'BOOK_ISSUED'
    | 'DUE_DATE_APPROACHING'
    | 'BOOK_OVERDUE'
    | 'BOOK_RETURNED'
    | 'REQUEST_APPROVED';
  textBody: string;
  htmlBody: string;
  deliveryMode: 'resend' | 'preview_outbox';
  status: 'sent' | 'logged' | 'failed';
  errorMessage?: string;
  sentAt: string;
}

export interface EmailDeliveryResult {
  status: 'sent' | 'logged' | 'failed';
  deliveryMode: 'resend' | 'preview_outbox';
  to: string;
  errorMessage?: string;
}

export interface ActivityItem {
  id: string;
  type: 'donation' | 'borrow' | 'return' | 'member' | 'exchange';
  title: string;
  detail: string;
  actorName: string;
  createdAt: string;
}

export interface DashboardPayload {
  stats: {
    totalBooksAvailable: number;
    totalBooksDonated: number;
    communityMembers: number;
    userRewardPoints: number;
  };
  readingImpact: {
    totalBooksShared: number;
    booksReused: number;
    goalTarget: number;
    goalPercent: number;
  };
  popularBooks: Book[];
  recentActivity: ActivityItem[];
}

export interface MongoUriDiagnostics {
  uriConfigured: boolean;
  uriValid: boolean;
  scheme: 'mongodb+srv' | 'mongodb' | 'invalid' | 'none';
  maskedHost: string;
  databaseName: string;
  issues: string[];
}

export interface MigrationCounts {
  users: number;
  books: number;
  donations: number;
  borrowings: number;
  exchanges: number;
  wishlists: number;
  notifications: number;
  emailLogs: number;
  activities: number;
}

export interface MongoDiagnosticReport {
  connected: boolean;
  storageMode: 'mongodb' | 'local';
  uriCheck: MongoUriDiagnostics;
  pingMs: number | null;
  storageNotice: string;
  lastError: string;
  migrationSummary: MigrationCounts | null;
}

