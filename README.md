# BookShare – Community Book Sharing Platform

BookShare is a full-stack community library management platform built with React, TypeScript, Tailwind CSS, Express.js, MongoDB (with automatic local persistent JSON fallback), and the Resend email API.

## Folder Structure

```text
├── server.ts                   # Express API server + Vite SSR/dev middleware
├── server/
│   ├── auth.ts                 # scrypt password hashing & HMAC Bearer session tokens
│   ├── db.ts                   # MongoDB + local persistent JSON datastore & seed data
│   └── mailer.ts               # Resend email service & HTML email templates
├── src/
│   ├── api/client.ts           # Typed frontend API client
│   ├── assets/images/          # Generated library & book cover artwork
│   ├── components/
│   │   ├── AccountAdminPages.tsx  # Community, Notifications/Outbox, Profile/Settings, Admin Console
│   │   ├── BookCard.tsx           # Book catalog card component
│   │   ├── BookCover.tsx          # Cover renderer with typographic clothbound fallback
│   │   ├── CatalogPages.tsx       # Discover, Donate, Exchange, My Borrowings, Wishlist
│   │   ├── DashboardView.tsx      # Hero banner, stats, quick actions, popular books, activity, impact
│   │   ├── Modals.tsx             # Auth, Book Details, Borrow, and Exchange dialogs
│   │   └── Sidebar.tsx            # Dark forest green vertical navigation sidebar
│   ├── types.ts                # Shared TypeScript interfaces
│   ├── App.tsx                 # Main application shell & state orchestration
│   ├── index.css               # Tailwind CSS v4 theme tokens & dark mode variant
│   └── main.tsx                # React root mount
├── .env.example                # Environment variable template
└── package.json
```

## Local Installation & Running

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables (optional — the app runs immediately with local persistence and an inspectable server email outbox even before external credentials are added):
   ```bash
   cp .env.example .env
   ```
   - Set `MONGODB_URI` to connect to MongoDB.
   - Set `ADMIN_EMAIL` to your administrator email address (avoid `.local` domains).
   - Set `RESEND_API_KEY` (and optionally `RESEND_FROM` for a verified domain sender) to dispatch live emails via the Resend email API.
   - Set `ADMIN_PASSCODE` or claim your Admin passcode on first visit to the **Admin Console** page.

3. Run in development mode (port 3000):
   ```bash
   npm run dev
   ```

4. Build and run for production:
   ```bash
   npm run build
   npm start
   ```
