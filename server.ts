import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  cleanString,
  createAuthToken,
  hashPassword,
  safeComparePasscode,
  sanitizeCoverUrl,
  verifyAuthToken,
  verifyPassword,
} from './server/auth.js';
import { db, isValidRole, sanitizeUser } from './server/db.js';
import {
  buildBookIssuedEmail,
  buildBookReturnedEmail,
  buildBorrowConfirmationEmail,
  buildDueApproachingEmail,
  buildOverdueEmail,
  buildRequestApprovedEmail,
  buildWelcomeRegistrationEmail,
  DEFAULT_BOOK_COVER_PATH,
  dispatchEmail,
  isResendConfigured,
  resolveBookCoverEmailUrl,
  toEmailDeliveryResult,
} from './server/mailer.js';
import type {
  Book,
  BookCategory,
  BookCondition,
  Borrowing,
  NotificationItem,
  PublicUser,
} from './src/types.js';

const CATEGORIES: BookCategory[] = [
  'Fiction',
  'Science',
  'Technology',
  'Biography',
  'History',
  'Self-development',
];

const CONDITIONS: BookCondition[] = ['Like New', 'Very Good', 'Good', 'Well Loved'];

interface AuthenticatedRequest extends Request {
  authUser?: PublicUser;
  isAdminSession?: boolean;
}

function getConfiguredAdminEmail(): string {
  const raw = process.env.ADMIN_EMAIL?.trim().toLowerCase() || '';
  if (!raw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return '';
  if (raw.endsWith('.local') || raw.endsWith('.localhost')) return '';
  return raw;
}

function getPublicHttpsBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (envUrl && envUrl.startsWith('https://')) {
    return envUrl;
  }
  const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim();
  if (
    forwardedHost &&
    !forwardedHost.startsWith('localhost') &&
    !forwardedHost.startsWith('127.0.0.1')
  ) {
    return `https://${forwardedHost}`;
  }
  if (envUrl && envUrl.startsWith('http://')) {
    return envUrl;
  }
  return forwardedHost ? `http://${forwardedHost}` : 'http://localhost:3000';
}

function getBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

async function attachOptionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = getBearerToken(req);
  const payload = verifyAuthToken(token);
  if (!payload) {
    next();
    return;
  }

  if (payload.sub === 'admin_console' && payload.role === 'admin') {
    const adminEmail = getConfiguredAdminEmail() || (payload.email && !payload.email.endsWith('.local') ? payload.email : '');
    req.isAdminSession = true;
    req.authUser = {
      id: 'admin_console',
      name: 'Library Administrator',
      email: adminEmail,
      role: 'admin',
      organization: 'BookShare Governance',
      bio: 'Community library administrator.',
      rewardPoints: 0,
      booksDonated: 0,
      booksBorrowed: 0,
      booksExchanged: 0,
      emailNotifications: true,
      joinedAt: new Date().toISOString(),
    };
    next();
    return;
  }

  const user = await db.findUserById(payload.sub);
  if (user) {
    req.authUser = sanitizeUser(user);
    req.isAdminSession = user.role === 'admin';
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Please sign in to perform this action.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || (req.authUser.role !== 'admin' && !req.isAdminSession)) {
    res.status(403).json({ error: 'Administrator privileges are required.' });
    return;
  }
  next();
}

async function createNotification(
  userId: string,
  type: NotificationItem['type'],
  title: string,
  message: string,
  relatedBookId?: string
): Promise<void> {
  await db.insertNotification({
    id: `notif_${crypto.randomUUID()}`,
    userId,
    type,
    title,
    message,
    read: false,
    createdAt: new Date().toISOString(),
    relatedBookId,
  });
}

async function sweepBorrowingReminders(targetUserId?: string): Promise<{
  sentCount: number;
  loggedCount: number;
  failedCount: number;
  lastError?: string;
}> {
  const borrowings = await db.getBorrowings();
  const now = Date.now();
  const twoDaysMs = 2 * 86400_000;
  let sentCount = 0;
  let loggedCount = 0;
  let failedCount = 0;
  let lastError: string | undefined;

  for (const b of borrowings) {
    if (b.status === 'returned') continue;
    if (targetUserId && b.userId !== targetUserId) continue;

    const dueMs = new Date(b.dueDate).getTime();
    if (dueMs < now) {
      if (b.status !== 'overdue') {
        await db.updateBorrowing(b.id, { status: 'overdue' });
      }
      if (!b.overdueAlertSent) {
        const emailContent = buildOverdueEmail({
          userName: b.userName,
          bookTitle: b.bookTitle,
          dueDate: b.dueDate,
        });
        const log = await dispatchEmail(
          {
            to: b.userEmail,
            recipientName: b.userName,
            subject: emailContent.subject,
            eventType: 'BOOK_OVERDUE',
            textBody: emailContent.textBody,
            htmlBody: emailContent.htmlBody,
          },
          (item) => db.insertEmailLog(item)
        );
        await createNotification(
          b.userId,
          'overdue',
          'Book Overdue Notice',
          `"${b.bookTitle}" passed its due date. Please return it soon.`,
          b.bookId
        );
        await db.updateBorrowing(b.id, { overdueAlertSent: true, status: 'overdue' });
        if (log.status === 'sent') sentCount++;
        else if (log.status === 'failed') {
          failedCount++;
          lastError = log.errorMessage || lastError;
        } else loggedCount++;
      }
    } else if (dueMs - now <= twoDaysMs && !b.reminderSent) {
      const emailContent = buildDueApproachingEmail({
        userName: b.userName,
        bookTitle: b.bookTitle,
        dueDate: b.dueDate,
      });
      const log = await dispatchEmail(
        {
          to: b.userEmail,
          recipientName: b.userName,
          subject: emailContent.subject,
          eventType: 'DUE_DATE_APPROACHING',
          textBody: emailContent.textBody,
          htmlBody: emailContent.htmlBody,
        },
        (item) => db.insertEmailLog(item)
      );
      await createNotification(
        b.userId,
        'due_approaching',
        'Due Date Approaching',
        `"${b.bookTitle}" is due back within 48 hours.`,
        b.bookId
      );
      await db.updateBorrowing(b.id, { reminderSent: true });
      if (log.status === 'sent') sentCount++;
      else if (log.status === 'failed') {
        failedCount++;
        lastError = log.errorMessage || lastError;
      } else loggedCount++;
    }
  }

  return { sentCount, loggedCount, failedCount, lastError };
}

async function startServer(): Promise<void> {
  await db.init();

  // Seed one pending donation if none exist so Admin Console has an actionable item on first run
  const existingDonations = await db.getDonations();
  if (existingDonations.length === 1) {
    const pendingBookId = 'book_pending_seed';
    const existingBook = await db.findBookById(pendingBookId);
    if (!existingBook) {
      await db.insertBook({
        id: pendingBookId,
        title: 'Thinking, Fast and Slow',
        author: 'Daniel Kahneman',
        category: 'Science',
        condition: 'Very Good',
        description:
          'Nobel laureate exploration of the two systems that drive how humans judge, decide, and reason.',
        coverUrl: '',
        coverPalette: 'teal',
        availability: 'pending_approval',
        availableForExchange: false,
        ownerId: 'user_maya',
        ownerName: 'Maya Lin',
        borrowCount: 0,
        pages: 499,
        publishedYear: 2011,
        isbn: '978-0374533557',
        location: 'Oakridge Shelf A4',
        createdAt: new Date().toISOString(),
      });
      await db.insertDonation({
        id: 'donation_pending_seed',
        bookId: pendingBookId,
        title: 'Thinking, Fast and Slow',
        author: 'Daniel Kahneman',
        category: 'Science',
        condition: 'Very Good',
        description: 'Clean paperback edition donated by Oakridge High Library.',
        coverUrl: '',
        donorId: 'user_maya',
        donorName: 'Maya Lin',
        donorEmail: 'maya.lin@community.edu',
        status: 'pending',
        createdAt: new Date().toISOString(),
        reviewedAt: null,
      });
    }
  }

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));
  app.use(attachOptionalAuth);

  // ---- Health ----
  app.get('/api/health', (_req, res) => {
    const mongo = db.getMongoDiagnostics();
    res.json({
      ok: true,
      storageMode: mongo.storageMode,
      storageNotice: mongo.storageNotice,
      mongo,
      emailConfigured: isResendConfigured(),
      adminEmailConfigured: Boolean(getConfiguredAdminEmail()),
    });
  });

  // ---- Authentication ----
  app.post('/api/auth/register', async (req: AuthenticatedRequest, res: Response) => {
    const name = cleanString(req.body?.name, 80);
    const email = cleanString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const organization = cleanString(req.body?.organization, 100) || 'Community Reader';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const existing = await db.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const newUser = {
      id: `user_${crypto.randomUUID()}`,
      name,
      email,
      role: 'member' as const,
      organization,
      bio: 'Community reader sharing stories and discovering new ideas.',
      rewardPoints: 50,
      booksDonated: 0,
      booksBorrowed: 0,
      booksExchanged: 0,
      emailNotifications: true,
      joinedAt: new Date().toISOString(),
      passwordHash: hash,
      salt,
    };

    await db.insertUser(newUser);
    await db.insertActivity({
      id: `act_${crypto.randomUUID()}`,
      type: 'member',
      title: 'New Community Member',
      detail: `${name} (${organization}) joined BookShare`,
      actorName: name,
      createdAt: new Date().toISOString(),
    });
    await createNotification(
      newUser.id,
      'community',
      'Welcome to BookShare!',
      'You received +50 starter reward points. Explore books or donate a title to grow the library.'
    );

    const welcomeMail = buildWelcomeRegistrationEmail({
      userName: newUser.name,
      email: newUser.email,
      organization: newUser.organization,
    });
    const welcomeLog = await dispatchEmail(
      {
        to: newUser.email,
        recipientName: newUser.name,
        subject: welcomeMail.subject,
        eventType: 'WELCOME_REGISTRATION',
        textBody: welcomeMail.textBody,
        htmlBody: welcomeMail.htmlBody,
      },
      (log) => db.insertEmailLog(log)
    );

    const publicUser = sanitizeUser(newUser);
    const token = createAuthToken(publicUser);
    res.status(201).json({
      token,
      user: publicUser,
      emailDelivery: toEmailDeliveryResult(welcomeLog),
    });
  });

  app.post('/api/auth/login', async (req: AuthenticatedRequest, res: Response) => {
    const email = cleanString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await db.findUserByEmail(email);
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash, user.salt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const publicUser = sanitizeUser(user);
    const token = createAuthToken(publicUser);
    res.json({ token, user: publicUser });
  });

  app.get('/api/auth/me', (req: AuthenticatedRequest, res: Response) => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    res.json({ user: req.authUser });
  });

  app.patch('/api/auth/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    if (req.authUser!.id === 'admin_console') {
      res.status(400).json({ error: 'Built-in admin session profile cannot be edited here.' });
      return;
    }
    const name = cleanString(req.body?.name, 80);
    const organization = cleanString(req.body?.organization, 100);
    const bio = cleanString(req.body?.bio, 300);
    const emailNotifications =
      typeof req.body?.emailNotifications === 'boolean' ? req.body.emailNotifications : undefined;

    const patch: Record<string, unknown> = {};
    if (name.length >= 2) patch.name = name;
    if (organization) patch.organization = organization;
    if (typeof req.body?.bio === 'string') patch.bio = bio;
    if (emailNotifications !== undefined) patch.emailNotifications = emailNotifications;

    const updated = await db.updateUser(req.authUser!.id, patch);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  });

  // ---- Dashboard ----
  app.get('/api/dashboard', async (req: AuthenticatedRequest, res: Response) => {
    const [books, users, borrowings, donations, exchanges, activities, meta] = await Promise.all([
      db.getBooks(),
      db.getUsers(),
      db.getBorrowings(),
      db.getDonations(),
      db.getExchanges(),
      db.getActivities(),
      db.getMeta(),
    ]);

    const visibleBooks = books.filter((b) => b.availability !== 'pending_approval');
    const availableCount = visibleBooks.filter((b) => b.availability === 'available').length;
    const totalDonated =
      donations.filter((d) => d.status === 'approved').length + visibleBooks.length;
    const totalShared =
      borrowings.length + exchanges.filter((e) => e.status === 'approved' || e.status === 'completed').length + 9;
    const goalTarget = meta.readingGoalTarget || 18;
    const goalPercent = Math.min(100, Math.round((totalShared / goalTarget) * 100));

    const popularBooks = [...visibleBooks]
      .sort((a, b) => b.borrowCount - a.borrowCount)
      .slice(0, 8);

    res.json({
      stats: {
        totalBooksAvailable: availableCount,
        totalBooksDonated: totalDonated,
        communityMembers: users.length,
        userRewardPoints: req.authUser?.rewardPoints ?? 120,
      },
      readingImpact: {
        totalBooksShared: totalShared,
        booksReused: visibleBooks.length + borrowings.filter((b) => b.status === 'returned').length,
        goalTarget,
        goalPercent,
      },
      popularBooks,
      recentActivity: activities.slice(0, 8),
    });
  });

  // ---- Books Catalog ----
  app.get('/api/books', async (req: Request, res: Response) => {
    const q = cleanString(req.query.q, 100).toLowerCase();
    const category = cleanString(req.query.category, 40);
    const availability = cleanString(req.query.availability, 30);
    const sort = cleanString(req.query.sort, 20) || 'popular';
    const exchangeOnly = req.query.exchangeOnly === 'true';

    let books = (await db.getBooks()).filter((b) => b.availability !== 'pending_approval');

    if (q) {
      books = books.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q)
      );
    }

    if (category && category !== 'All') {
      books = books.filter((b) => b.category === category);
    }

    if (availability && availability !== 'all') {
      books = books.filter((b) => b.availability === availability);
    }

    if (exchangeOnly) {
      books = books.filter((b) => b.availableForExchange);
    }

    if (sort === 'newest') {
      books.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else if (sort === 'title') {
      books.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      books.sort((a, b) => b.borrowCount - a.borrowCount);
    }

    res.json({ books });
  });

  app.get('/api/books/:id/cover', async (req: Request, res: Response) => {
    const book = await db.findBookById(req.params.id);
    const rawCover = (book?.coverUrl || '').trim();

    if (rawCover.startsWith('https://') || rawCover.startsWith('http://')) {
      res.redirect(302, rawCover);
      return;
    }

    const dataMatch = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
      rawCover
    );
    if (dataMatch) {
      const mimeType = dataMatch[1] === 'image/jpg' ? 'image/jpeg' : dataMatch[1];
      const buffer = Buffer.from(dataMatch[2], 'base64');
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buffer);
      return;
    }

    const resolveAssetFile = (assetPath: string): string | null => {
      if (!assetPath.startsWith('/src/assets/')) return null;
      const relativeSubpath = assetPath.slice('/src/assets/'.length);
      const roots = [
        path.resolve(process.cwd(), 'src/assets'),
        path.resolve(process.cwd(), 'dist/src/assets'),
      ];
      for (const root of roots) {
        const resolved = path.resolve(root, relativeSubpath);
        if (resolved.startsWith(root + path.sep) && fs.existsSync(resolved)) {
          return resolved;
        }
      }
      return null;
    };

    const assetFile =
      resolveAssetFile(rawCover) || resolveAssetFile(DEFAULT_BOOK_COVER_PATH);
    if (assetFile) {
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.sendFile(assetFile);
      return;
    }

    res.status(404).end();
  });

  app.get('/api/books/:id', async (req: Request, res: Response) => {
    const book = await db.findBookById(req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    res.json({ book });
  });

  // ---- Donate a Book ----
  app.get('/api/donations/my', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const all = await db.getDonations();
    const mine = all.filter((d) => d.donorId === req.authUser!.id);
    res.json({ donations: mine });
  });

  app.post('/api/books/donate', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const title = cleanString(req.body?.title, 140);
    const author = cleanString(req.body?.author, 100);
    const category = cleanString(req.body?.category, 40) as BookCategory;
    const condition = cleanString(req.body?.condition, 40) as BookCondition;
    const description = cleanString(req.body?.description, 800);
    const location = cleanString(req.body?.location, 100) || 'Community Shelf Drop-off';
    const isbn = cleanString(req.body?.isbn, 32) || 'Community Edition';
    const pages = Math.max(20, Math.min(2000, Number(req.body?.pages) || 240));
    const publishedYear = Math.max(
      1800,
      Math.min(new Date().getFullYear(), Number(req.body?.publishedYear) || 2022)
    );
    const availableForExchange = Boolean(req.body?.availableForExchange);
    const coverUrl = sanitizeCoverUrl(req.body?.coverUrl);
    const publishImmediately = req.body?.publishImmediately !== false;

    if (title.length < 2 || author.length < 2) {
      res.status(400).json({ error: 'Book title and author are required.' });
      return;
    }
    if (!CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }
    if (!CONDITIONS.includes(condition)) {
      res.status(400).json({ error: 'Please select a valid condition.' });
      return;
    }
    if (description.length < 10) {
      res.status(400).json({ error: 'Please provide a short description (at least 10 characters).' });
      return;
    }

    const palettes = ['forest', 'amber', 'emerald', 'terracotta', 'indigo', 'slate', 'gold'];
    const palette = palettes[Math.floor(Math.random() * palettes.length)];
    const bookId = `book_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const autoApprove = publishImmediately || req.isAdminSession;

    const newBook: Book = {
      id: bookId,
      title,
      author,
      category,
      condition,
      description,
      coverUrl,
      coverPalette: palette,
      availability: autoApprove ? 'available' : 'pending_approval',
      availableForExchange,
      ownerId: req.authUser!.id,
      ownerName: req.authUser!.name,
      borrowCount: 0,
      pages,
      publishedYear,
      isbn,
      location,
      createdAt: now,
    };

    await db.insertBook(newBook);
    await db.insertDonation({
      id: `don_${crypto.randomUUID()}`,
      bookId,
      title,
      author,
      category,
      condition,
      description,
      coverUrl,
      donorId: req.authUser!.id,
      donorName: req.authUser!.name,
      donorEmail: req.authUser!.email,
      status: autoApprove ? 'approved' : 'pending',
      createdAt: now,
      reviewedAt: autoApprove ? now : null,
    });

    let emailDelivery = null;
    if (autoApprove) {
      await db.incrementUserStats(req.authUser!.id, { rewardPoints: 40, booksDonated: 1 });
      await db.insertActivity({
        id: `act_${crypto.randomUUID()}`,
        type: 'donation',
        title: 'New Book Donated',
        detail: `${req.authUser!.name} donated "${title}" (${category})`,
        actorName: req.authUser!.name,
        createdAt: now,
      });

      const mail = buildRequestApprovedEmail({
        userName: req.authUser!.name,
        requestType: 'donation',
        bookTitle: title,
        detail: `Your donated copy is now live on ${location}. You earned +40 Community Reward Points.`,
      });
      const donationLog = await dispatchEmail(
        {
          to: req.authUser!.email,
          recipientName: req.authUser!.name,
          subject: mail.subject,
          eventType: 'REQUEST_APPROVED',
          textBody: mail.textBody,
          htmlBody: mail.htmlBody,
        },
        (log) => db.insertEmailLog(log)
      );
      emailDelivery = toEmailDeliveryResult(donationLog);
      await createNotification(
        req.authUser!.id,
        'request_approved',
        'Donation Approved & Listed',
        `"${title}" is now available in Discover Books (+40 pts).`,
        bookId
      );
    } else {
      await createNotification(
        req.authUser!.id,
        'community',
        'Donation Submitted for Review',
        `"${title}" is queued for library administrator verification.`,
        bookId
      );
    }

    res.status(201).json({
      book: newBook,
      approved: autoApprove,
      emailDelivery,
      message: autoApprove
        ? `"${title}" is now listed in the community library (+40 reward points).`
        : `"${title}" was submitted for admin approval.`,
    });
  });

  // ---- Borrow & Return ----
  app.post('/api/borrowings', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const bookId = cleanString(req.body?.bookId, 80);
    const loanDays = Math.max(7, Math.min(30, Number(req.body?.loanDays) || 14));
    const returnInstructions =
      cleanString(req.body?.returnInstructions, 200) ||
      'Return to the community shelf listed on the book card or confirm return in My Borrowings.';

    const book = await db.findBookById(bookId);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    if (book.availability !== 'available') {
      res.status(409).json({
        error: `"${book.title}" is currently ${book.availability.replace('_', ' ')} and cannot be borrowed right now.`,
      });
      return;
    }

    const issueDate = new Date();
    const dueDate = new Date(issueDate.getTime() + loanDays * 86400_000);
    const borrowing: Borrowing = {
      id: `bor_${crypto.randomUUID()}`,
      bookId: book.id,
      bookTitle: book.title,
      bookAuthor: book.author,
      bookCoverUrl: book.coverUrl,
      userId: req.authUser!.id,
      userName: req.authUser!.name,
      userEmail: req.authUser!.email,
      issueDate: issueDate.toISOString(),
      dueDate: dueDate.toISOString(),
      returnedAt: null,
      status: 'issued',
      reminderSent: false,
      overdueAlertSent: false,
      returnInstructions: `Drop off at ${book.location}. ${returnInstructions}`,
    };

    await db.insertBorrowing(borrowing);
    await db.updateBook(book.id, {
      availability: 'borrowed',
      borrowCount: book.borrowCount + 1,
    });
    await db.incrementUserStats(req.authUser!.id, { rewardPoints: 15, booksBorrowed: 1 });
    await db.insertActivity({
      id: `act_${crypto.randomUUID()}`,
      type: 'borrow',
      title: 'Book Borrowed',
      detail: `${req.authUser!.name} borrowed "${book.title}" by ${book.author}`,
      actorName: req.authUser!.name,
      createdAt: issueDate.toISOString(),
    });

    const publicBaseUrl = getPublicHttpsBaseUrl(req);
    const coverImageUrl = resolveBookCoverEmailUrl(book.coverUrl, book.id, publicBaseUrl);

    const confirmMail = buildBorrowConfirmationEmail({
      userName: req.authUser!.name,
      bookTitle: book.title,
      author: book.author,
      category: book.category,
      coverImageUrl,
      issueDate: borrowing.issueDate,
      dueDate: borrowing.dueDate,
      returnInstructions: borrowing.returnInstructions,
    });
    const confirmLog = await dispatchEmail(
      {
        to: req.authUser!.email,
        recipientName: req.authUser!.name,
        subject: confirmMail.subject,
        eventType: 'BORROW_CONFIRMATION',
        textBody: confirmMail.textBody,
        htmlBody: confirmMail.htmlBody,
      },
      (log) => db.insertEmailLog(log)
    );

    const issuedMail = buildBookIssuedEmail({
      userName: req.authUser!.name,
      bookTitle: book.title,
      author: book.author,
      dueDate: borrowing.dueDate,
    });
    await dispatchEmail(
      {
        to: req.authUser!.email,
        recipientName: req.authUser!.name,
        subject: issuedMail.subject,
        eventType: 'BOOK_ISSUED',
        textBody: issuedMail.textBody,
        htmlBody: issuedMail.htmlBody,
      },
      (log) => db.insertEmailLog(log)
    );

    await createNotification(
      req.authUser!.id,
      'borrow_confirmation',
      'Book Borrowed & Issued',
      confirmLog.deliveryMode === 'resend' && confirmLog.status === 'sent'
        ? `You borrowed "${book.title}". Due on ${dueDate.toLocaleDateString('en-US', { dateStyle: 'medium' })}. Confirmation email sent.`
        : `You borrowed "${book.title}". Due on ${dueDate.toLocaleDateString('en-US', { dateStyle: 'medium' })}.`,
      book.id
    );

    res.status(201).json({ borrowing, emailDelivery: toEmailDeliveryResult(confirmLog) });
  });

  app.get('/api/borrowings/my', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    await sweepBorrowingReminders(req.authUser!.id);
    const all = await db.getBorrowings();
    const mine = all
      .filter((b) => b.userId === req.authUser!.id)
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
    res.json({ borrowings: mine });
  });

  app.post(
    '/api/borrowings/:id/return',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const borrowing = await db.findBorrowingById(req.params.id);
      if (!borrowing) {
        res.status(404).json({ error: 'Borrowing record not found.' });
        return;
      }
      if (borrowing.userId !== req.authUser!.id && !req.isAdminSession) {
        res.status(403).json({ error: 'You can only return your own borrowed books.' });
        return;
      }
      if (borrowing.status === 'returned') {
        res.status(409).json({ error: 'This book has already been returned.' });
        return;
      }

      const returnedAt = new Date().toISOString();
      const updated = await db.updateBorrowing(borrowing.id, {
        status: 'returned',
        returnedAt,
      });
      await db.updateBook(borrowing.bookId, { availability: 'available' });

      const pointsEarned = 20;
      await db.incrementUserStats(borrowing.userId, { rewardPoints: pointsEarned });
      await db.insertActivity({
        id: `act_${crypto.randomUUID()}`,
        type: 'return',
        title: 'Book Returned',
        detail: `${borrowing.userName} returned "${borrowing.bookTitle}"`,
        actorName: borrowing.userName,
        createdAt: returnedAt,
      });

      const mail = buildBookReturnedEmail({
        userName: borrowing.userName,
        bookTitle: borrowing.bookTitle,
        pointsEarned,
      });
      const returnLog = await dispatchEmail(
        {
          to: borrowing.userEmail,
          recipientName: borrowing.userName,
          subject: mail.subject,
          eventType: 'BOOK_RETURNED',
          textBody: mail.textBody,
          htmlBody: mail.htmlBody,
        },
        (log) => db.insertEmailLog(log)
      );
      await createNotification(
        borrowing.userId,
        'book_returned',
        'Book Return Confirmed',
        `Thank you for returning "${borrowing.bookTitle}". You earned +${pointsEarned} reward points.`,
        borrowing.bookId
      );

      res.json({
        borrowing: updated,
        pointsEarned,
        emailDelivery: toEmailDeliveryResult(returnLog),
      });
    }
  );

  app.post(
    '/api/borrowings/check-reminders',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const summary = await sweepBorrowingReminders(
        req.isAdminSession ? undefined : req.authUser!.id
      );
      res.json(summary);
    }
  );

  // ---- Book Exchange ----
  app.get('/api/exchanges', async (req: AuthenticatedRequest, res: Response) => {
    const [books, exchanges] = await Promise.all([db.getBooks(), db.getExchanges()]);
    const exchangeableBooks = books.filter(
      (b) => b.availableForExchange && b.availability === 'available'
    );
    const visibleExchanges = req.authUser
      ? exchanges.filter(
          (e) =>
            req.isAdminSession ||
            e.requesterId === req.authUser!.id ||
            e.ownerId === req.authUser!.id
        )
      : exchanges.slice(0, 6);

    res.json({
      exchangeableBooks,
      exchanges: visibleExchanges.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    });
  });

  app.post('/api/exchanges/request', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const targetBookId = cleanString(req.body?.targetBookId, 80);
    const offeredBookTitle = cleanString(req.body?.offeredBookTitle, 140);
    const offeredBookAuthor = cleanString(req.body?.offeredBookAuthor, 100);
    const offeredBookCondition = cleanString(req.body?.offeredBookCondition, 40) as BookCondition;
    const message = cleanString(req.body?.message, 400);

    const book = await db.findBookById(targetBookId);
    if (!book) {
      res.status(404).json({ error: 'Target book not found.' });
      return;
    }
    if (!book.availableForExchange || book.availability !== 'available') {
      res.status(409).json({ error: 'This book is not currently open for exchange.' });
      return;
    }
    if (book.ownerId === req.authUser!.id) {
      res.status(400).json({ error: 'You cannot request an exchange on your own book.' });
      return;
    }
    if (offeredBookTitle.length < 2 || offeredBookAuthor.length < 2) {
      res.status(400).json({ error: 'Please specify the book title and author you are offering.' });
      return;
    }
    if (!CONDITIONS.includes(offeredBookCondition)) {
      res.status(400).json({ error: 'Please select a valid condition for your offered book.' });
      return;
    }

    const now = new Date().toISOString();
    const requestItem = {
      id: `exc_${crypto.randomUUID()}`,
      targetBookId: book.id,
      targetBookTitle: book.title,
      targetBookAuthor: book.author,
      ownerId: book.ownerId,
      ownerName: book.ownerName,
      requesterId: req.authUser!.id,
      requesterName: req.authUser!.name,
      requesterEmail: req.authUser!.email,
      offeredBookTitle,
      offeredBookAuthor,
      offeredBookCondition,
      message: message || `Offering "${offeredBookTitle}" by ${offeredBookAuthor}.`,
      status: 'pending' as const,
      createdAt: now,
      updatedAt: now,
    };

    await db.insertExchange(requestItem);
    await createNotification(
      book.ownerId,
      'community',
      'New Book Exchange Request',
      `${req.authUser!.name} offered "${offeredBookTitle}" in exchange for "${book.title}".`,
      book.id
    );
    await db.insertActivity({
      id: `act_${crypto.randomUUID()}`,
      type: 'exchange',
      title: 'Exchange Requested',
      detail: `${req.authUser!.name} offered "${offeredBookTitle}" for "${book.title}"`,
      actorName: req.authUser!.name,
      createdAt: now,
    });

    res.status(201).json({ exchange: requestItem });
  });

  app.patch('/api/exchanges/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const status = cleanString(req.body?.status, 20);
    if (!['approved', 'declined', 'completed'].includes(status)) {
      res.status(400).json({ error: 'Invalid exchange status.' });
      return;
    }

    const exchange = await db.findExchangeById(req.params.id);
    if (!exchange) {
      res.status(404).json({ error: 'Exchange request not found.' });
      return;
    }

    const isOwnerOrAdmin = exchange.ownerId === req.authUser!.id || req.isAdminSession;
    if (!isOwnerOrAdmin) {
      res.status(403).json({ error: 'Only the book owner or an administrator can update this exchange.' });
      return;
    }

    const updated = await db.updateExchange(exchange.id, {
      status: status as 'approved' | 'declined' | 'completed',
      updatedAt: new Date().toISOString(),
    });

    if (status === 'approved') {
      await db.incrementUserStats(exchange.requesterId, { rewardPoints: 30, booksExchanged: 1 });
      await db.incrementUserStats(exchange.ownerId, { rewardPoints: 30, booksExchanged: 1 });
      await db.insertActivity({
        id: `act_${crypto.randomUUID()}`,
        type: 'exchange',
        title: 'Book Exchange Approved',
        detail: `${exchange.ownerName} & ${exchange.requesterName} swapped "${exchange.targetBookTitle}"`,
        actorName: exchange.ownerName,
        createdAt: new Date().toISOString(),
      });

      const mail = buildRequestApprovedEmail({
        userName: exchange.requesterName,
        requestType: 'exchange',
        bookTitle: exchange.targetBookTitle,
        detail: `Your offer of "${exchange.offeredBookTitle}" was accepted by ${exchange.ownerName}.`,
      });
      const exchangeLog = await dispatchEmail(
        {
          to: exchange.requesterEmail,
          recipientName: exchange.requesterName,
          subject: mail.subject,
          eventType: 'REQUEST_APPROVED',
          textBody: mail.textBody,
          htmlBody: mail.htmlBody,
        },
        (log) => db.insertEmailLog(log)
      );
      await createNotification(
        exchange.requesterId,
        'request_approved',
        'Book Exchange Approved!',
        `Your swap for "${exchange.targetBookTitle}" was approved by ${exchange.ownerName}.`,
        exchange.targetBookId
      );
      res.json({ exchange: updated, emailDelivery: toEmailDeliveryResult(exchangeLog) });
      return;
    }

    res.json({ exchange: updated, emailDelivery: null });
  });

  // ---- Wishlist ----
  app.get('/api/wishlist', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const [items, books] = await Promise.all([
      db.getWishlistsByUser(req.authUser!.id),
      db.getBooks(),
    ]);
    const bookIds = new Set(items.map((w) => w.bookId));
    const wishlistBooks = books.filter((b) => bookIds.has(b.id));
    res.json({ bookIds: Array.from(bookIds), books: wishlistBooks });
  });

  app.post('/api/wishlist/toggle', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const bookId = cleanString(req.body?.bookId, 80);
    const book = await db.findBookById(bookId);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    const saved = await db.toggleWishlist(req.authUser!.id, bookId);
    res.json({ saved, bookId });
  });

  // ---- Community ----
  app.get('/api/community', async (_req: Request, res: Response) => {
    const [users, activities] = await Promise.all([db.getUsers(), db.getActivities()]);
    const members = users
      .map(sanitizeUser)
      .sort((a, b) => b.rewardPoints - a.rewardPoints);
    res.json({ members, activities });
  });

  // ---- Notifications & Email Outbox ----
  app.get('/api/notifications', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const [notifications, emailLogs] = await Promise.all([
      db.getNotificationsByUser(req.authUser!.id),
      db.getEmailLogs(),
    ]);
    const userEmails = req.isAdminSession
      ? emailLogs
      : emailLogs.filter((e) => e.to.toLowerCase() === req.authUser!.email.toLowerCase());
    res.json({ notifications, emailLogs: userEmails });
  });

  app.patch(
    '/api/notifications/:id/read',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      await db.markNotificationRead(req.params.id, req.authUser!.id);
      res.json({ ok: true });
    }
  );

  app.post(
    '/api/notifications/read-all',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      await db.markAllNotificationsRead(req.authUser!.id);
      res.json({ ok: true });
    }
  );

  // ---- Admin Auth & Management ----
  app.get('/api/admin/status', async (_req: Request, res: Response) => {
    const meta = await db.getMeta();
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const claimed = Boolean(meta.adminPasswordHash);
    const mongo = db.getMongoDiagnostics();
    res.json({
      hasEnvPasscode,
      claimed,
      configured: hasEnvPasscode || claimed,
      storageMode: mongo.storageMode,
      storageNotice: mongo.storageNotice,
      mongo,
      emailConfigured: isResendConfigured(),
      adminEmailConfigured: Boolean(getConfiguredAdminEmail()),
    });
  });

  app.post('/api/admin/claim', async (req: Request, res: Response) => {
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE?.trim());
    if (hasEnvPasscode) {
      res.status(403).json({
        error: 'An environment admin passcode is already configured. Sign in with your passcode.',
      });
      return;
    }
    const meta = await db.getMeta();
    if (meta.adminPasswordHash) {
      res.status(409).json({ error: 'Admin access has already been claimed.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Choose an admin passcode of at least 8 characters.' });
      return;
    }

    const { hash, salt } = hashPassword(passcode);
    await db.updateMeta({ adminPasswordHash: hash, adminPasswordSalt: salt });

    const adminUser: PublicUser = {
      id: 'admin_console',
      name: 'Library Administrator',
      email: getConfiguredAdminEmail(),
      role: 'admin',
      organization: 'BookShare Governance',
      bio: 'Community library administrator.',
      rewardPoints: 0,
      booksDonated: 0,
      booksBorrowed: 0,
      booksExchanged: 0,
      emailNotifications: true,
      joinedAt: new Date().toISOString(),
    };
    const token = createAuthToken(adminUser);
    res.status(201).json({ token, user: adminUser });
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const meta = await db.getMeta();

    let valid = false;
    if (envPasscode) {
      valid = safeComparePasscode(passcode, envPasscode);
    } else if (meta.adminPasswordHash && meta.adminPasswordSalt) {
      valid = verifyPassword(passcode, meta.adminPasswordHash, meta.adminPasswordSalt);
    } else {
      res.status(409).json({ error: 'Admin access is not configured yet. Claim admin access first.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect administrator passcode.' });
      return;
    }

    const adminUser: PublicUser = {
      id: 'admin_console',
      name: 'Library Administrator',
      email: getConfiguredAdminEmail(),
      role: 'admin',
      organization: 'BookShare Governance',
      bio: 'Community library administrator.',
      rewardPoints: 0,
      booksDonated: 0,
      booksBorrowed: 0,
      booksExchanged: 0,
      emailNotifications: true,
      joinedAt: new Date().toISOString(),
    };
    const token = createAuthToken(adminUser);
    res.json({ token, user: adminUser });
  });

  app.get('/api/admin/overview', requireAdmin, async (_req: Request, res: Response) => {
    const [users, books, borrowings, donations, exchanges, emailLogs, meta] = await Promise.all([
      db.getUsers(),
      db.getBooks(),
      db.getBorrowings(),
      db.getDonations(),
      db.getExchanges(),
      db.getEmailLogs(),
      db.getMeta(),
    ]);
    res.json({
      users: users.map(sanitizeUser),
      books,
      borrowings,
      donations,
      exchanges,
      emailLogs,
      readingGoalTarget: meta.readingGoalTarget,
      mongo: db.getMongoDiagnostics(),
    });
  });

  app.post('/api/admin/mongodb/test', requireAdmin, async (_req: Request, res: Response) => {
    const report = await db.testAndConnectMongo();
    res.json({ mongo: report });
  });

  app.patch('/api/admin/donations/:id', requireAdmin, async (req: Request, res: Response) => {
    const status = cleanString(req.body?.status, 20);
    if (status !== 'approved' && status !== 'rejected') {
      res.status(400).json({ error: 'Status must be approved or rejected.' });
      return;
    }

    const donations = await db.getDonations();
    const target = donations.find((d) => d.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Donation not found.' });
      return;
    }

    const reviewedAt = new Date().toISOString();
    const updated = await db.updateDonation(target.id, { status, reviewedAt });

    let emailDelivery = null;
    if (status === 'approved') {
      await db.updateBook(target.bookId, { availability: 'available' });
      await db.incrementUserStats(target.donorId, { rewardPoints: 40, booksDonated: 1 });
      await db.insertActivity({
        id: `act_${crypto.randomUUID()}`,
        type: 'donation',
        title: 'Donation Approved',
        detail: `"${target.title}" donated by ${target.donorName} is now available`,
        actorName: target.donorName,
        createdAt: reviewedAt,
      });

      const mail = buildRequestApprovedEmail({
        userName: target.donorName,
        requestType: 'donation',
        bookTitle: target.title,
        detail: 'An administrator approved your book donation. You earned +40 Community Reward Points!',
      });
      const log = await dispatchEmail(
        {
          to: target.donorEmail,
          recipientName: target.donorName,
          subject: mail.subject,
          eventType: 'REQUEST_APPROVED',
          textBody: mail.textBody,
          htmlBody: mail.htmlBody,
        },
        (item) => db.insertEmailLog(item)
      );
      emailDelivery = toEmailDeliveryResult(log);
      await createNotification(
        target.donorId,
        'request_approved',
        'Donation Approved',
        `"${target.title}" has been approved and added to Discover Books (+40 pts).`,
        target.bookId
      );
    } else {
      await db.deleteBook(target.bookId);
    }

    res.json({ donation: updated, emailDelivery });
  });

  app.delete('/api/admin/books/:id', requireAdmin, async (req: Request, res: Response) => {
    const ok = await db.deleteBook(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.patch('/api/admin/books/:id', requireAdmin, async (req: Request, res: Response) => {
    const book = await db.findBookById(req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    const patch: Partial<Book> = {};
    if (req.body?.availability && ['available', 'borrowed', 'reserved'].includes(req.body.availability)) {
      patch.availability = req.body.availability;
    }
    if (typeof req.body?.availableForExchange === 'boolean') {
      patch.availableForExchange = req.body.availableForExchange;
    }
    const updated = await db.updateBook(book.id, patch);
    res.json({ book: updated });
  });

  app.patch('/api/admin/users/:id', requireAdmin, async (req: Request, res: Response) => {
    const role = req.body?.role;
    if (!isValidRole(role)) {
      res.status(400).json({ error: 'Role must be member or admin.' });
      return;
    }
    const updated = await db.updateUser(req.params.id, { role });
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  });

  app.patch('/api/admin/goal', requireAdmin, async (req: Request, res: Response) => {
    const target = Math.max(5, Math.min(10000, Number(req.body?.readingGoalTarget) || 18));
    const meta = await db.updateMeta({ readingGoalTarget: target });
    res.json({ readingGoalTarget: meta.readingGoalTarget });
  });

  // ---- Vite or Static Frontend ----
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BookShare running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BookShare server:', err);
  process.exit(1);
});
