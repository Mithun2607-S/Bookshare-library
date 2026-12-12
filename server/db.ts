import fs from 'fs';
import path from 'path';
import { MongoClient, type Db } from 'mongodb';
import type {
  ActivityItem,
  Book,
  Borrowing,
  Donation,
  EmailLog,
  ExchangeRequest,
  NotificationItem,
  PublicUser,
  UserRole,
  WishlistItem,
} from '../src/types.js';

export interface StoredUser extends PublicUser {
  passwordHash: string;
  salt: string;
}

export interface MetaDoc {
  id: string;
  adminPasswordHash?: string;
  adminPasswordSalt?: string;
  readingGoalTarget: number;
}

export interface DatabaseState {
  users: StoredUser[];
  books: Book[];
  borrowings: Borrowing[];
  donations: Donation[];
  exchanges: ExchangeRequest[];
  wishlists: WishlistItem[];
  notifications: NotificationItem[];
  emailLogs: EmailLog[];
  activities: ActivityItem[];
  meta: MetaDoc;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'bookshare-db.json');

function createSeedData(): DatabaseState {
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();
  const daysAhead = (d: number) => new Date(now + d * 86400_000).toISOString();

  const users: StoredUser[] = [
    {
      id: 'user_maya',
      name: 'Maya Lin',
      email: 'maya.lin@community.edu',
      role: 'member',
      organization: 'Oakridge High Library',
      bio: 'Literature teacher sharing timeless novels and philosophy titles with students.',
      rewardPoints: 340,
      booksDonated: 6,
      booksBorrowed: 4,
      booksExchanged: 3,
      emailNotifications: true,
      joinedAt: daysAgo(90),
      passwordHash: '',
      salt: '',
    },
    {
      id: 'user_aarav',
      name: 'Aarav Patel',
      email: 'aarav.patel@northside.org',
      role: 'member',
      organization: 'Northside Makers Club',
      bio: 'Software builder exchanging engineering, design, and behavioral science books.',
      rewardPoints: 280,
      booksDonated: 4,
      booksBorrowed: 5,
      booksExchanged: 2,
      emailNotifications: true,
      joinedAt: daysAgo(72),
      passwordHash: '',
      salt: '',
    },
    {
      id: 'user_clara',
      name: 'Clara Vance',
      email: 'clara.vance@greenleaf.org',
      role: 'member',
      organization: 'Greenleaf Community Center',
      bio: 'Coordinator for neighborhood reading circles and weekend book swaps.',
      rewardPoints: 410,
      booksDonated: 7,
      booksBorrowed: 3,
      booksExchanged: 4,
      emailNotifications: true,
      joinedAt: daysAgo(110),
      passwordHash: '',
      salt: '',
    },
    {
      id: 'user_julian',
      name: 'Julian Brooks',
      email: 'julian.brooks@westvalley.edu',
      role: 'member',
      organization: 'West Valley College',
      bio: 'Physics undergraduate collecting cosmology and world history editions.',
      rewardPoints: 195,
      booksDonated: 3,
      booksBorrowed: 6,
      booksExchanged: 1,
      emailNotifications: true,
      joinedAt: daysAgo(45),
      passwordHash: '',
      salt: '',
    },
    {
      id: 'user_priya',
      name: 'Priya Nair',
      email: 'priya.nair@civicreads.org',
      role: 'member',
      organization: 'Civic Reads Initiative',
      bio: 'Passionate about accessible public education and sustainable book reuse.',
      rewardPoints: 250,
      booksDonated: 5,
      booksBorrowed: 2,
      booksExchanged: 2,
      emailNotifications: true,
      joinedAt: daysAgo(18),
      passwordHash: '',
      salt: '',
    },
  ];

  const books: Book[] = [
    {
      id: 'book_alchemist',
      title: 'The Alchemist',
      author: 'Paulo Coelho',
      category: 'Fiction',
      condition: 'Like New',
      description:
        'A poetic fable about Santiago, an Andalusian shepherd boy who journeys across the Egyptian desert in search of his Personal Legend.',
      coverUrl: '/src/assets/images/cover_the_alchemist_1797048546395.jpg',
      availability: 'available',
      availableForExchange: true,
      ownerId: 'user_maya',
      ownerName: 'Maya Lin',
      borrowCount: 19,
      pages: 208,
      publishedYear: 1988,
      isbn: '978-0062315007',
      location: 'Oakridge Shelf A2',
      createdAt: daysAgo(30),
    },
    {
      id: 'book_atomic_habits',
      title: 'Atomic Habits',
      author: 'James Clear',
      category: 'Self-development',
      condition: 'Like New',
      description:
        'An actionable framework for improving every day through tiny, compounding behavioral systems and habit architecture.',
      coverUrl: '/src/assets/images/cover_atomic_habits_1797048546901.jpg',
      availability: 'available',
      availableForExchange: true,
      ownerId: 'user_aarav',
      ownerName: 'Aarav Patel',
      borrowCount: 24,
      pages: 320,
      publishedYear: 2018,
      isbn: '978-0735211292',
      location: 'Northside Hub B1',
      createdAt: daysAgo(28),
    },
    {
      id: 'book_brief_history',
      title: 'A Brief History of Time',
      author: 'Stephen Hawking',
      category: 'Science',
      condition: 'Very Good',
      description:
        'A landmark exploration of black holes, the Big Bang, relativity, and the nature of space and time written for curious readers.',
      coverUrl: '/src/assets/images/cover_brief_history_time_1797048546035.jpg',
      availability: 'available',
      availableForExchange: false,
      ownerId: 'user_julian',
      ownerName: 'Julian Brooks',
      borrowCount: 15,
      pages: 256,
      publishedYear: 1988,
      isbn: '978-0553380163',
      location: 'West Valley Science Desk',
      createdAt: daysAgo(25),
    },
    {
      id: 'book_psychology_money',
      title: 'The Psychology of Money',
      author: 'Morgan Housel',
      category: 'Self-development',
      condition: 'Like New',
      description:
        'Nineteen short stories exploring the human psychology, patience, and behavior behind sound financial decision-making.',
      coverUrl: '/src/assets/images/cover_psychology_money_1797048546320.jpg',
      availability: 'available',
      availableForExchange: true,
      ownerId: 'user_clara',
      ownerName: 'Clara Vance',
      borrowCount: 21,
      pages: 252,
      publishedYear: 2020,
      isbn: '978-0857197689',
      location: 'Greenleaf Center Shelf 4',
      createdAt: daysAgo(22),
    },
    {
      id: 'book_design_things',
      title: 'The Design of Everyday Things',
      author: 'Don Norman',
      category: 'Technology',
      condition: 'Very Good',
      description:
        'Foundational guide to human-centered interaction design, affordances, signifiers, and intuitive everyday systems.',
      coverUrl: '/src/assets/images/cover_design_everyday_things_1797048546514.jpg',
      availability: 'available',
      availableForExchange: true,
      ownerId: 'user_aarav',
      ownerName: 'Aarav Patel',
      borrowCount: 14,
      pages: 368,
      publishedYear: 2013,
      isbn: '978-0465050659',
      location: 'Northside Hub B3',
      createdAt: daysAgo(20),
    },
    {
      id: 'book_sapiens',
      title: 'Sapiens: A Brief History of Humankind',
      author: 'Yuval Noah Harari',
      category: 'History',
      condition: 'Good',
      description:
        'Sweeping narrative of how cognitive, agricultural, and scientific revolutions shaped human societies across millennia.',
      coverUrl: '',
      coverPalette: 'amber',
      availability: 'available',
      availableForExchange: true,
      ownerId: 'user_priya',
      ownerName: 'Priya Nair',
      borrowCount: 17,
      pages: 464,
      publishedYear: 2014,
      isbn: '978-0062316097',
      location: 'Civic Reads Locker 2',
      createdAt: daysAgo(18),
    },
    {
      id: 'book_steve_jobs',
      title: 'Steve Jobs',
      author: 'Walter Isaacson',
      category: 'Biography',
      condition: 'Very Good',
      description:
        'An intimate portrait of creativity, obsession, and industrial design based on over forty exclusive interviews.',
      coverUrl: '',
      coverPalette: 'slate',
      availability: 'borrowed',
      availableForExchange: false,
      ownerId: 'user_clara',
      ownerName: 'Clara Vance',
      borrowCount: 13,
      pages: 656,
      publishedYear: 2011,
      isbn: '978-1451648539',
      location: 'Greenleaf Center Shelf 1',
      createdAt: daysAgo(16),
    },
    {
      id: 'book_clean_code',
      title: 'Clean Code',
      author: 'Robert C. Martin',
      category: 'Technology',
      condition: 'Good',
      description:
        'Practical handbook of agile software craftsmanship, naming discipline, refactoring patterns, and readable architectures.',
      coverUrl: '',
      coverPalette: 'emerald',
      availability: 'available',
      availableForExchange: true,
      ownerId: 'user_aarav',
      ownerName: 'Aarav Patel',
      borrowCount: 16,
      pages: 464,
      publishedYear: 2008,
      isbn: '978-0132350884',
      location: 'Northside Hub B2',
      createdAt: daysAgo(14),
    },
    {
      id: 'book_cosmos',
      title: 'Cosmos',
      author: 'Carl Sagan',
      category: 'Science',
      condition: 'Like New',
      description:
        'Fifteen billion years of cosmic evolution weaving astronomy, biology, and human curiosity into luminous prose.',
      coverUrl: '',
      coverPalette: 'indigo',
      availability: 'available',
      availableForExchange: true,
      ownerId: 'user_julian',
      ownerName: 'Julian Brooks',
      borrowCount: 11,
      pages: 384,
      publishedYear: 1980,
      isbn: '978-0345539434',
      location: 'West Valley Science Desk',
      createdAt: daysAgo(12),
    },
    {
      id: 'book_educated',
      title: 'Educated',
      author: 'Tara Westover',
      category: 'Biography',
      condition: 'Like New',
      description:
        'A gripping memoir of resilience and self-invention from a rural Idaho childhood to earning a Cambridge doctorate.',
      coverUrl: '',
      coverPalette: 'terracotta',
      availability: 'available',
      availableForExchange: false,
      ownerId: 'user_maya',
      ownerName: 'Maya Lin',
      borrowCount: 12,
      pages: 352,
      publishedYear: 2018,
      isbn: '978-0399590504',
      location: 'Oakridge Shelf A5',
      createdAt: daysAgo(9),
    },
    {
      id: 'book_achilles',
      title: 'The Song of Achilles',
      author: 'Madeline Miller',
      category: 'Fiction',
      condition: 'Very Good',
      description:
        'A lyrical retelling of the Trojan War seen through the lifelong devotion between Patroclus and Achilles.',
      coverUrl: '',
      coverPalette: 'gold',
      availability: 'available',
      availableForExchange: true,
      ownerId: 'user_priya',
      ownerName: 'Priya Nair',
      borrowCount: 10,
      pages: 416,
      publishedYear: 2011,
      isbn: '978-0062060624',
      location: 'Civic Reads Locker 5',
      createdAt: daysAgo(6),
    },
    {
      id: 'book_silk_roads',
      title: 'The Silk Roads: A New History of the World',
      author: 'Peter Frankopan',
      category: 'History',
      condition: 'Like New',
      description:
        'Re-centers world history along the bustling overland corridors connecting East Asia, Persia, and the Mediterranean.',
      coverUrl: '',
      coverPalette: 'forest',
      availability: 'available',
      availableForExchange: true,
      ownerId: 'user_clara',
      ownerName: 'Clara Vance',
      borrowCount: 9,
      pages: 672,
      publishedYear: 2015,
      isbn: '978-1101912379',
      location: 'Greenleaf Center Shelf 7',
      createdAt: daysAgo(3),
    },
  ];

  const borrowings: Borrowing[] = [
    {
      id: 'borrow_seed_1',
      bookId: 'book_steve_jobs',
      bookTitle: 'Steve Jobs',
      bookAuthor: 'Walter Isaacson',
      bookCoverUrl: '',
      userId: 'user_julian',
      userName: 'Julian Brooks',
      userEmail: 'julian.brooks@westvalley.edu',
      issueDate: daysAgo(12),
      dueDate: daysAhead(2),
      returnedAt: null,
      status: 'issued',
      reminderSent: false,
      overdueAlertSent: false,
      returnInstructions: 'Drop off at Greenleaf Center Shelf 1 or mark returned in My Borrowings.',
    },
    {
      id: 'borrow_seed_2',
      bookId: 'book_alchemist',
      bookTitle: 'The Alchemist',
      bookAuthor: 'Paulo Coelho',
      bookCoverUrl: '/src/assets/images/cover_the_alchemist_1797048546395.jpg',
      userId: 'user_priya',
      userName: 'Priya Nair',
      userEmail: 'priya.nair@civicreads.org',
      issueDate: daysAgo(18),
      dueDate: daysAgo(4),
      returnedAt: daysAgo(5),
      status: 'returned',
      reminderSent: true,
      overdueAlertSent: false,
      returnInstructions: 'Drop off at Oakridge Shelf A2.',
    },
  ];

  const donations: Donation[] = [
    {
      id: 'donation_seed_1',
      bookId: 'book_silk_roads',
      title: 'The Silk Roads: A New History of the World',
      author: 'Peter Frankopan',
      category: 'History',
      condition: 'Like New',
      description: 'Hardcover copy donated to Greenleaf Community Center reading pool.',
      coverUrl: '',
      donorId: 'user_clara',
      donorName: 'Clara Vance',
      donorEmail: 'clara.vance@greenleaf.org',
      status: 'approved',
      createdAt: daysAgo(3),
      reviewedAt: daysAgo(3),
    },
  ];

  const exchanges: ExchangeRequest[] = [
    {
      id: 'exchange_seed_1',
      targetBookId: 'book_atomic_habits',
      targetBookTitle: 'Atomic Habits',
      targetBookAuthor: 'James Clear',
      ownerId: 'user_aarav',
      ownerName: 'Aarav Patel',
      requesterId: 'user_maya',
      requesterName: 'Maya Lin',
      requesterEmail: 'maya.lin@community.edu',
      offeredBookTitle: 'Deep Work',
      offeredBookAuthor: 'Cal Newport',
      offeredBookCondition: 'Like New',
      message: 'Happy to swap my hardcover copy of Deep Work for a 2-week community circle!',
      status: 'pending',
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      id: 'exchange_seed_2',
      targetBookId: 'book_psychology_money',
      targetBookTitle: 'The Psychology of Money',
      targetBookAuthor: 'Morgan Housel',
      ownerId: 'user_clara',
      ownerName: 'Clara Vance',
      requesterId: 'user_julian',
      requesterName: 'Julian Brooks',
      requesterEmail: 'julian.brooks@westvalley.edu',
      offeredBookTitle: 'Thinking, Fast and Slow',
      offeredBookAuthor: 'Daniel Kahneman',
      offeredBookCondition: 'Very Good',
      message: 'Exchanged at the Saturday Greenleaf reading swap.',
      status: 'approved',
      createdAt: daysAgo(7),
      updatedAt: daysAgo(6),
    },
  ];

  const activities: ActivityItem[] = [
    {
      id: 'act_1',
      type: 'donation',
      title: 'New Book Donated',
      detail: 'Clara Vance donated "The Silk Roads" to History shelf',
      actorName: 'Clara Vance',
      createdAt: daysAgo(1),
    },
    {
      id: 'act_2',
      type: 'borrow',
      title: 'Book Borrowed',
      detail: 'Julian Brooks borrowed "Steve Jobs" by Walter Isaacson',
      actorName: 'Julian Brooks',
      createdAt: daysAgo(2),
    },
    {
      id: 'act_3',
      type: 'return',
      title: 'Book Returned',
      detail: 'Priya Nair returned "The Alchemist" in Like New condition',
      actorName: 'Priya Nair',
      createdAt: daysAgo(4),
    },
    {
      id: 'act_4',
      type: 'exchange',
      title: 'Book Exchange Approved',
      detail: 'Clara Vance & Julian Brooks swapped "The Psychology of Money"',
      actorName: 'Clara Vance',
      createdAt: daysAgo(6),
    },
    {
      id: 'act_5',
      type: 'member',
      title: 'New Community Member',
      detail: 'Priya Nair from Civic Reads Initiative joined BookShare',
      actorName: 'Priya Nair',
      createdAt: daysAgo(10),
    },
  ];

  return {
    users,
    books,
    borrowings,
    donations,
    exchanges,
    wishlists: [],
    notifications: [],
    emailLogs: [],
    activities,
    meta: {
      id: 'global',
      readingGoalTarget: 18,
    },
  };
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

function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.replace(/mongodb(\+srv)?:\/\/[^\s@]+@/gi, 'mongodb$1://***:***@');
}

function inspectMongoUri(): MongoUriDiagnostics {
  const raw = process.env.MONGODB_URI?.trim() || '';
  const envDbName = process.env.MONGODB_DB_NAME?.trim() || '';

  if (!raw) {
    return {
      uriConfigured: false,
      uriValid: false,
      scheme: 'none',
      maskedHost: '',
      databaseName: envDbName || 'bookshare',
      issues: ['MONGODB_URI environment variable is not set.'],
    };
  }

  const issues: string[] = [];
  const isSrv = raw.startsWith('mongodb+srv://');
  const isStd = raw.startsWith('mongodb://');
  if (!isSrv && !isStd) {
    return {
      uriConfigured: true,
      uriValid: false,
      scheme: 'invalid',
      maskedHost: '',
      databaseName: envDbName || 'bookshare',
      issues: ['MONGODB_URI must begin with mongodb+srv:// or mongodb://.'],
    };
  }

  let maskedHost = '';
  let pathDbName = '';
  try {
    const normalizedForUrl = raw.replace(/^mongodb(\+srv)?:\/\//, 'https://');
    const parsed = new URL(normalizedForUrl);
    maskedHost = parsed.host || '';
    const cleanedPath = parsed.pathname.replace(/^\//, '').trim();
    if (cleanedPath) pathDbName = cleanedPath;
    if (!parsed.username || !parsed.password) {
      issues.push('URI does not appear to contain both username and password.');
    }
    if (raw.includes('<password>') || raw.includes('<username>')) {
      issues.push('URI still contains placeholder brackets (<username> or <password>).');
    }
  } catch {
    issues.push(
      'MONGODB_URI could not be parsed cleanly (check for unescaped special characters like @, :, or / in the password).'
    );
  }

  return {
    uriConfigured: true,
    uriValid: issues.length === 0,
    scheme: isSrv ? 'mongodb+srv' : 'mongodb',
    maskedHost,
    databaseName: envDbName || pathDbName || 'bookshare',
    issues,
  };
}

class DataStore {
  private mongoClient: MongoClient | null = null;
  private mongoDb: Db | null = null;
  private localState: DatabaseState | null = null;
  private mode: 'mongodb' | 'local' = 'local';
  private storageNotice = '';
  private lastError = '';
  private lastPingMs: number | null = null;
  private lastMigrationSummary: MigrationCounts | null = null;

  private loadOrInitLocalState(): DatabaseState {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        return JSON.parse(raw) as DatabaseState;
      } catch {
        const seed = createSeedData();
        this.localState = seed;
        this.flushLocal();
        return seed;
      }
    }
    const seed = createSeedData();
    this.localState = seed;
    this.flushLocal();
    return seed;
  }

  private async tryConnectMongo(uri: string, dbName: string): Promise<{
    client: MongoClient;
    db: Db;
    pingMs: number;
  }> {
    const hasExplicitAuthSource = /authSource=/i.test(uri);
    const attempts = [
      {
        serverSelectionTimeoutMS: 4500,
        connectTimeoutMS: 4500,
        socketTimeoutMS: 10000,
        autoSelectFamily: false,
      },
      ...(!hasExplicitAuthSource
        ? [
            {
              serverSelectionTimeoutMS: 4500,
              connectTimeoutMS: 4500,
              socketTimeoutMS: 10000,
              autoSelectFamily: false,
              authSource: 'admin',
            },
          ]
        : []),
      {
        serverSelectionTimeoutMS: 4500,
        connectTimeoutMS: 4500,
        socketTimeoutMS: 10000,
        family: 4,
        ...(hasExplicitAuthSource ? {} : { authSource: 'admin' }),
      },
    ];

    let lastErr: unknown = null;
    for (const opts of attempts) {
      const client = new MongoClient(uri, opts);
      try {
        const start = Date.now();
        await client.connect();
        await client.db('admin').command({ ping: 1 });
        const pingMs = Date.now() - start;
        return { client, db: client.db(dbName), pingMs };
      } catch (err) {
        lastErr = err;
        await client.close().catch(() => {});
      }
    }
    throw lastErr;
  }

  async init(): Promise<void> {
    this.localState = this.loadOrInitLocalState();
    const uriCheck = inspectMongoUri();

    if (uriCheck.uriConfigured && (uriCheck.scheme === 'mongodb+srv' || uriCheck.scheme === 'mongodb')) {
      const uri = process.env.MONGODB_URI!.trim();
      try {
        const { client, db: mdb, pingMs } = await this.tryConnectMongo(uri, uriCheck.databaseName);
        this.mongoClient = client;
        this.mongoDb = mdb;
        this.mode = 'mongodb';
        this.lastPingMs = pingMs;
        this.lastError = '';
        this.storageNotice = '';
        this.lastMigrationSummary = await this.migrateLocalToMongo();
        await this.seedMongoIfEmpty();
        console.log(`BookShare connected to MongoDB Atlas database "${uriCheck.databaseName}" (${pingMs}ms)`);
        return;
      } catch (err) {
        this.mongoClient = null;
        this.mongoDb = null;
        this.lastPingMs = null;
        const cleaned = sanitizeErrorMessage(err);
        this.lastError = cleaned;
        this.storageNotice =
          cleaned.includes('SSL alert') || cleaned.includes('tlsv1')
            ? 'MongoDB Atlas rejected the TLS handshake (ensure 0.0.0.0/0 is added under Network Access in Atlas). Using local persistent store.'
            : cleaned.includes('bad auth') || cleaned.includes('Authentication')
            ? 'MongoDB Atlas rejected the database username or password (check Database Access credentials and URL-encode special characters in MONGODB_URI). Using local persistent store.'
            : `MongoDB Atlas unreachable (${cleaned}). Using local persistent store.`;
        console.info('BookShare initialized with local persistent store (see Admin Console for MongoDB Atlas status).');
      }
    } else if (uriCheck.issues.length > 0) {
      this.storageNotice = uriCheck.issues[0];
    }

    this.mode = 'local';
  }

  async testAndConnectMongo(): Promise<MongoDiagnosticReport> {
    const uriCheck = inspectMongoUri();
    if (!uriCheck.uriConfigured || (uriCheck.scheme !== 'mongodb+srv' && uriCheck.scheme !== 'mongodb')) {
      return this.getMongoDiagnostics();
    }

    // If already connected, ping to verify live health and migrate any local records
    if (this.mongoDb && this.mongoClient) {
      try {
        const start = Date.now();
        await this.mongoClient.db('admin').command({ ping: 1 });
        this.lastPingMs = Date.now() - start;
        this.lastError = '';
        this.storageNotice = '';
        this.lastMigrationSummary = await this.migrateLocalToMongo();
        return this.getMongoDiagnostics();
      } catch (err) {
        await this.mongoClient.close().catch(() => {});
        this.mongoClient = null;
        this.mongoDb = null;
        this.mode = 'local';
        this.lastPingMs = null;
        this.lastError = sanitizeErrorMessage(err);
      }
    }

    const uri = process.env.MONGODB_URI!.trim();
    try {
      const { client, db: mdb, pingMs } = await this.tryConnectMongo(uri, uriCheck.databaseName);
      this.mongoClient = client;
      this.mongoDb = mdb;
      this.mode = 'mongodb';
      this.lastPingMs = pingMs;
      this.lastError = '';
      this.storageNotice = '';
      this.lastMigrationSummary = await this.migrateLocalToMongo();
      await this.seedMongoIfEmpty();
    } catch (err) {
      this.mongoClient = null;
      this.mongoDb = null;
      this.mode = 'local';
      this.lastPingMs = null;
      const cleaned = sanitizeErrorMessage(err);
      this.lastError = cleaned;
      this.storageNotice =
        cleaned.includes('SSL alert') || cleaned.includes('tlsv1')
          ? 'MongoDB Atlas rejected the TLS handshake (ensure 0.0.0.0/0 is allowed in MongoDB Atlas Network Access).'
          : `MongoDB connection failed: ${cleaned}`;
    }

    return this.getMongoDiagnostics();
  }

  async migrateLocalToMongo(): Promise<MigrationCounts | null> {
    if (!this.mongoDb) return null;
    if (!fs.existsSync(DB_FILE) && !this.localState) return null;

    const source = fs.existsSync(DB_FILE)
      ? (JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as DatabaseState)
      : this.localState!;

    const upsertById = async <T extends { id: string }>(
      collectionName: string,
      docs: T[]
    ): Promise<number> => {
      if (!docs || docs.length === 0) return 0;
      let inserted = 0;
      for (const doc of docs) {
        const cleanDoc = { ...doc };
        const res = await this.mongoDb!
          .collection<T>(collectionName)
          .updateOne({ id: doc.id } as never, { $setOnInsert: cleanDoc as never }, { upsert: true });
        if (res.upsertedCount > 0) inserted++;
      }
      return inserted;
    };

    const counts: MigrationCounts = {
      users: await upsertById('users', source.users || []),
      books: await upsertById('books', source.books || []),
      donations: await upsertById('donations', source.donations || []),
      borrowings: await upsertById('borrowings', source.borrowings || []),
      exchanges: await upsertById('exchanges', source.exchanges || []),
      wishlists: await upsertById('wishlists', source.wishlists || []),
      notifications: await upsertById('notifications', source.notifications || []),
      emailLogs: await upsertById('emailLogs', source.emailLogs || []),
      activities: await upsertById('activities', source.activities || []),
    };

    if (source.meta) {
      await this.mongoDb
        .collection<MetaDoc>('meta')
        .updateOne({ id: 'global' }, { $setOnInsert: { ...source.meta } }, { upsert: true });
    }

    return counts;
  }

  getMongoDiagnostics(): MongoDiagnosticReport {
    return {
      connected: this.mode === 'mongodb' && this.mongoDb !== null,
      storageMode: this.mode,
      uriCheck: inspectMongoUri(),
      pingMs: this.lastPingMs,
      storageNotice: this.storageNotice,
      lastError: this.lastError,
      migrationSummary: this.lastMigrationSummary,
    };
  }

  getStorageMode(): 'mongodb' | 'local' {
    return this.mode;
  }

  getStorageNotice(): string {
    return this.storageNotice;
  }

  private flushLocal(): void {
    if (!this.localState) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.localState, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  }

  private async seedMongoIfEmpty(): Promise<void> {
    if (!this.mongoDb) return;
    const bookCount = await this.mongoDb.collection('books').countDocuments();
    if (bookCount > 0) return;

    const seed = createSeedData();
    if (seed.users.length) await this.mongoDb.collection('users').insertMany(seed.users.map((d) => ({ ...d })));
    if (seed.books.length) await this.mongoDb.collection('books').insertMany(seed.books.map((d) => ({ ...d })));
    if (seed.borrowings.length) await this.mongoDb.collection('borrowings').insertMany(seed.borrowings.map((d) => ({ ...d })));
    if (seed.donations.length) await this.mongoDb.collection('donations').insertMany(seed.donations.map((d) => ({ ...d })));
    if (seed.exchanges.length) await this.mongoDb.collection('exchanges').insertMany(seed.exchanges.map((d) => ({ ...d })));
    if (seed.activities.length) await this.mongoDb.collection('activities').insertMany(seed.activities.map((d) => ({ ...d })));
    await this.mongoDb.collection('meta').updateOne({ id: 'global' }, { $setOnInsert: { ...seed.meta } }, { upsert: true });
  }

  // ---- Generic Collection Operations ----

  async getMeta(): Promise<MetaDoc> {
    if (this.mongoDb) {
      const doc = await this.mongoDb
        .collection<MetaDoc>('meta')
        .findOne({ id: 'global' }, { projection: { _id: 0 } });
      if (doc) return doc;
      const fresh: MetaDoc = { id: 'global', readingGoalTarget: 18 };
      await this.mongoDb.collection<MetaDoc>('meta').insertOne({ ...fresh });
      return fresh;
    }
    return this.localState!.meta;
  }

  async updateMeta(patch: Partial<MetaDoc>): Promise<MetaDoc> {
    if (this.mongoDb) {
      await this.mongoDb
        .collection<MetaDoc>('meta')
        .updateOne({ id: 'global' }, { $set: patch }, { upsert: true });
      return this.getMeta();
    }
    this.localState!.meta = { ...this.localState!.meta, ...patch };
    this.flushLocal();
    return this.localState!.meta;
  }

  async getUsers(): Promise<StoredUser[]> {
    if (this.mongoDb) {
      return this.mongoDb.collection<StoredUser>('users').find({}, { projection: { _id: 0 } }).toArray();
    }
    return [...this.localState!.users];
  }

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const normalized = email.toLowerCase().trim();
    if (this.mongoDb) {
      return this.mongoDb
        .collection<StoredUser>('users')
        .findOne({ email: normalized }, { projection: { _id: 0 } });
    }
    return this.localState!.users.find((u) => u.email === normalized) ?? null;
  }

  async findUserById(id: string): Promise<StoredUser | null> {
    if (this.mongoDb) {
      return this.mongoDb
        .collection<StoredUser>('users')
        .findOne({ id }, { projection: { _id: 0 } });
    }
    return this.localState!.users.find((u) => u.id === id) ?? null;
  }

  async insertUser(user: StoredUser): Promise<void> {
    if (this.mongoDb) {
      await this.mongoDb.collection<StoredUser>('users').insertOne({ ...user });
      return;
    }
    this.localState!.users.push(user);
    this.flushLocal();
  }

  async updateUser(id: string, patch: Partial<StoredUser>): Promise<StoredUser | null> {
    if (this.mongoDb) {
      await this.mongoDb.collection<StoredUser>('users').updateOne({ id }, { $set: patch });
      return this.findUserById(id);
    }
    const idx = this.localState!.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    this.localState!.users[idx] = { ...this.localState!.users[idx], ...patch };
    this.flushLocal();
    return this.localState!.users[idx];
  }

  async incrementUserStats(
    id: string,
    deltas: {
      rewardPoints?: number;
      booksDonated?: number;
      booksBorrowed?: number;
      booksExchanged?: number;
    }
  ): Promise<void> {
    if (this.mongoDb) {
      await this.mongoDb.collection<StoredUser>('users').updateOne({ id }, { $inc: deltas });
      return;
    }
    const user = this.localState!.users.find((u) => u.id === id);
    if (!user) return;
    if (deltas.rewardPoints) user.rewardPoints += deltas.rewardPoints;
    if (deltas.booksDonated) user.booksDonated += deltas.booksDonated;
    if (deltas.booksBorrowed) user.booksBorrowed += deltas.booksBorrowed;
    if (deltas.booksExchanged) user.booksExchanged += deltas.booksExchanged;
    this.flushLocal();
  }

  async getBooks(): Promise<Book[]> {
    if (this.mongoDb) {
      return this.mongoDb.collection<Book>('books').find({}, { projection: { _id: 0 } }).toArray();
    }
    return [...this.localState!.books];
  }

  async findBookById(id: string): Promise<Book | null> {
    if (this.mongoDb) {
      return this.mongoDb.collection<Book>('books').findOne({ id }, { projection: { _id: 0 } });
    }
    return this.localState!.books.find((b) => b.id === id) ?? null;
  }

  async insertBook(book: Book): Promise<void> {
    if (this.mongoDb) {
      await this.mongoDb.collection<Book>('books').insertOne({ ...book });
      return;
    }
    this.localState!.books.unshift(book);
    this.flushLocal();
  }

  async updateBook(id: string, patch: Partial<Book>): Promise<Book | null> {
    if (this.mongoDb) {
      await this.mongoDb.collection<Book>('books').updateOne({ id }, { $set: patch });
      return this.findBookById(id);
    }
    const idx = this.localState!.books.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    this.localState!.books[idx] = { ...this.localState!.books[idx], ...patch };
    this.flushLocal();
    return this.localState!.books[idx];
  }

  async deleteBook(id: string): Promise<boolean> {
    if (this.mongoDb) {
      const res = await this.mongoDb.collection<Book>('books').deleteOne({ id });
      return res.deletedCount > 0;
    }
    const before = this.localState!.books.length;
    this.localState!.books = this.localState!.books.filter((b) => b.id !== id);
    if (this.localState!.books.length !== before) {
      this.flushLocal();
      return true;
    }
    return false;
  }

  async getBorrowings(): Promise<Borrowing[]> {
    if (this.mongoDb) {
      return this.mongoDb
        .collection<Borrowing>('borrowings')
        .find({}, { projection: { _id: 0 } })
        .toArray();
    }
    return [...this.localState!.borrowings];
  }

  async findBorrowingById(id: string): Promise<Borrowing | null> {
    if (this.mongoDb) {
      return this.mongoDb
        .collection<Borrowing>('borrowings')
        .findOne({ id }, { projection: { _id: 0 } });
    }
    return this.localState!.borrowings.find((b) => b.id === id) ?? null;
  }

  async insertBorrowing(item: Borrowing): Promise<void> {
    if (this.mongoDb) {
      await this.mongoDb.collection<Borrowing>('borrowings').insertOne({ ...item });
      return;
    }
    this.localState!.borrowings.unshift(item);
    this.flushLocal();
  }

  async updateBorrowing(id: string, patch: Partial<Borrowing>): Promise<Borrowing | null> {
    if (this.mongoDb) {
      await this.mongoDb.collection<Borrowing>('borrowings').updateOne({ id }, { $set: patch });
      return this.findBorrowingById(id);
    }
    const idx = this.localState!.borrowings.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    this.localState!.borrowings[idx] = { ...this.localState!.borrowings[idx], ...patch };
    this.flushLocal();
    return this.localState!.borrowings[idx];
  }

  async getDonations(): Promise<Donation[]> {
    if (this.mongoDb) {
      return this.mongoDb
        .collection<Donation>('donations')
        .find({}, { projection: { _id: 0 } })
        .toArray();
    }
    return [...this.localState!.donations];
  }

  async insertDonation(item: Donation): Promise<void> {
    if (this.mongoDb) {
      await this.mongoDb.collection<Donation>('donations').insertOne({ ...item });
      return;
    }
    this.localState!.donations.unshift(item);
    this.flushLocal();
  }

  async updateDonation(id: string, patch: Partial<Donation>): Promise<Donation | null> {
    if (this.mongoDb) {
      await this.mongoDb.collection<Donation>('donations').updateOne({ id }, { $set: patch });
      return this.mongoDb
        .collection<Donation>('donations')
        .findOne({ id }, { projection: { _id: 0 } });
    }
    const idx = this.localState!.donations.findIndex((d) => d.id === id);
    if (idx === -1) return null;
    this.localState!.donations[idx] = { ...this.localState!.donations[idx], ...patch };
    this.flushLocal();
    return this.localState!.donations[idx];
  }

  async getExchanges(): Promise<ExchangeRequest[]> {
    if (this.mongoDb) {
      return this.mongoDb
        .collection<ExchangeRequest>('exchanges')
        .find({}, { projection: { _id: 0 } })
        .toArray();
    }
    return [...this.localState!.exchanges];
  }

  async findExchangeById(id: string): Promise<ExchangeRequest | null> {
    if (this.mongoDb) {
      return this.mongoDb
        .collection<ExchangeRequest>('exchanges')
        .findOne({ id }, { projection: { _id: 0 } });
    }
    return this.localState!.exchanges.find((e) => e.id === id) ?? null;
  }

  async insertExchange(item: ExchangeRequest): Promise<void> {
    if (this.mongoDb) {
      await this.mongoDb.collection<ExchangeRequest>('exchanges').insertOne({ ...item });
      return;
    }
    this.localState!.exchanges.unshift(item);
    this.flushLocal();
  }

  async updateExchange(id: string, patch: Partial<ExchangeRequest>): Promise<ExchangeRequest | null> {
    if (this.mongoDb) {
      await this.mongoDb.collection<ExchangeRequest>('exchanges').updateOne({ id }, { $set: patch });
      return this.findExchangeById(id);
    }
    const idx = this.localState!.exchanges.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    this.localState!.exchanges[idx] = { ...this.localState!.exchanges[idx], ...patch };
    this.flushLocal();
    return this.localState!.exchanges[idx];
  }

  async getWishlistsByUser(userId: string): Promise<WishlistItem[]> {
    if (this.mongoDb) {
      return this.mongoDb
        .collection<WishlistItem>('wishlists')
        .find({ userId }, { projection: { _id: 0 } })
        .toArray();
    }
    return this.localState!.wishlists.filter((w) => w.userId === userId);
  }

  async toggleWishlist(userId: string, bookId: string): Promise<boolean> {
    if (this.mongoDb) {
      const existing = await this.mongoDb
        .collection<WishlistItem>('wishlists')
        .findOne({ userId, bookId }, { projection: { _id: 0 } });
      if (existing) {
        await this.mongoDb.collection<WishlistItem>('wishlists').deleteOne({ id: existing.id });
        return false;
      }
      await this.mongoDb.collection<WishlistItem>('wishlists').insertOne({
        id: `wish_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        userId,
        bookId,
        createdAt: new Date().toISOString(),
      });
      return true;
    }
    const idx = this.localState!.wishlists.findIndex(
      (w) => w.userId === userId && w.bookId === bookId
    );
    if (idx !== -1) {
      this.localState!.wishlists.splice(idx, 1);
      this.flushLocal();
      return false;
    }
    this.localState!.wishlists.push({
      id: `wish_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      bookId,
      createdAt: new Date().toISOString(),
    });
    this.flushLocal();
    return true;
  }

  async getNotificationsByUser(userId: string): Promise<NotificationItem[]> {
    if (this.mongoDb) {
      return this.mongoDb
        .collection<NotificationItem>('notifications')
        .find({ userId }, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .toArray();
    }
    return this.localState!.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async insertNotification(item: NotificationItem): Promise<void> {
    if (this.mongoDb) {
      await this.mongoDb.collection<NotificationItem>('notifications').insertOne({ ...item });
      return;
    }
    this.localState!.notifications.unshift(item);
    this.flushLocal();
  }

  async markNotificationRead(id: string, userId: string): Promise<boolean> {
    if (this.mongoDb) {
      const res = await this.mongoDb
        .collection<NotificationItem>('notifications')
        .updateOne({ id, userId }, { $set: { read: true } });
      return res.matchedCount > 0;
    }
    const item = this.localState!.notifications.find((n) => n.id === id && n.userId === userId);
    if (!item) return false;
    item.read = true;
    this.flushLocal();
    return true;
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (this.mongoDb) {
      await this.mongoDb
        .collection<NotificationItem>('notifications')
        .updateMany({ userId }, { $set: { read: true } });
      return;
    }
    for (const n of this.localState!.notifications) {
      if (n.userId === userId) n.read = true;
    }
    this.flushLocal();
  }

  async getEmailLogs(): Promise<EmailLog[]> {
    if (this.mongoDb) {
      return this.mongoDb
        .collection<EmailLog>('emailLogs')
        .find({}, { projection: { _id: 0 } })
        .sort({ sentAt: -1 })
        .limit(100)
        .toArray();
    }
    return [...this.localState!.emailLogs].sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  }

  async insertEmailLog(log: EmailLog): Promise<void> {
    if (this.mongoDb) {
      await this.mongoDb.collection<EmailLog>('emailLogs').insertOne({ ...log });
      return;
    }
    this.localState!.emailLogs.unshift(log);
    if (this.localState!.emailLogs.length > 200) {
      this.localState!.emailLogs = this.localState!.emailLogs.slice(0, 200);
    }
    this.flushLocal();
  }

  async getActivities(): Promise<ActivityItem[]> {
    if (this.mongoDb) {
      return this.mongoDb
        .collection<ActivityItem>('activities')
        .find({}, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .limit(30)
        .toArray();
    }
    return [...this.localState!.activities]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 30);
  }

  async insertActivity(item: ActivityItem): Promise<void> {
    if (this.mongoDb) {
      await this.mongoDb.collection<ActivityItem>('activities').insertOne({ ...item });
      return;
    }
    this.localState!.activities.unshift(item);
    if (this.localState!.activities.length > 50) {
      this.localState!.activities = this.localState!.activities.slice(0, 50);
    }
    this.flushLocal();
  }
}

export function sanitizeUser(user: StoredUser): PublicUser {
  const { passwordHash: _ph, salt: _s, ...pub } = user;
  return pub;
}

export function isValidRole(role: unknown): role is UserRole {
  return role === 'member' || role === 'admin';
}

export const db = new DataStore();

