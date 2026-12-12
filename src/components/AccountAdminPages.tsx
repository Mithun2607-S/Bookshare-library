import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Check,
  CheckCheck,
  Database,
  Gift,
  Loader2,
  Mail,
  Moon,
  RefreshCw,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { api, formatEmailFeedback, setAuthToken, type ToastType } from '../api/client';
import type {
  ActivityItem,
  Book,
  Borrowing,
  Donation,
  EmailLog,
  ExchangeRequest,
  MongoDiagnosticReport,
  NotificationItem,
  PublicUser,
} from '../types';

/* ---- 6. Community Page ---- */
export function CommunityView() {
  const [members, setMembers] = useState<PublicUser[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getCommunity()
      .then((res) => {
        setMembers(res.members);
        setActivities(res.activities);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#145442] dark:text-[#EDF4F0]">
          Community Directory
        </h1>
        <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
          Meet the students, teachers, libraries, and neighbors powering BookShare.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-[#5B6B63]">Loading community members...</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6 items-start">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {members.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#145442] text-[#F4CB72] font-serif text-lg font-bold">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-serif font-semibold text-base text-[#145442] dark:text-[#EDF4F0] truncate">
                        {m.name}
                      </h3>
                      <p className="text-xs text-[#28765B] dark:text-[#7ED3B2] truncate">
                        {m.organization}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B6318] dark:text-[#F4CB72] tabular-nums shrink-0">
                    <Award className="h-3.5 w-3.5" />
                    {m.rewardPoints}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#5B6B63] dark:text-[#A9BEB4] line-clamp-2">
                  {m.bio}
                </p>

                <div className="mt-4 pt-3 border-t border-[#F0EFE7] dark:border-[#20362D] grid grid-cols-3 text-center text-xs tabular-nums">
                  <div>
                    <p className="font-semibold text-[#145442] dark:text-[#EDF4F0]">
                      {m.booksDonated}
                    </p>
                    <p className="text-[#6B7A72] dark:text-[#8DA79A]">Donated</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#145442] dark:text-[#EDF4F0]">
                      {m.booksBorrowed}
                    </p>
                    <p className="text-[#6B7A72] dark:text-[#8DA79A]">Borrowed</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#145442] dark:text-[#EDF4F0]">
                      {m.booksExchanged}
                    </p>
                    <p className="text-[#6B7A72] dark:text-[#8DA79A]">Exchanged</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-6">
            <h2 className="font-serif text-xl font-bold text-[#145442] dark:text-[#EDF4F0] mb-4">
              Recent Member Activity
            </h2>
            <ul className="divide-y divide-[#F0EFE7] dark:divide-[#20362D]">
              {activities.slice(0, 10).map((act) => {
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
                  <li key={act.id} className="py-3 flex items-start gap-3">
                    <div className="h-8 w-8 rounded-lg bg-[#F4F2E8] dark:bg-[#1C3229] flex items-center justify-center text-[#145442] dark:text-[#F4CB72] shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{act.title}</p>
                      <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4]">{act.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---- 7. Notifications & Email Outbox ---- */
interface NotificationsViewProps {
  user: PublicUser | null;
  onRequireAuth: () => void;
  onUpdated: () => void;
}

export function NotificationsView({ user, onRequireAuth, onUpdated }: NotificationsViewProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<EmailLog | null>(null);
  const [loading, setLoading] = useState(false);

  const load = () => {
    if (!user) return;
    setLoading(true);
    api
      .getNotifications()
      .then((res) => {
        setNotifications(res.notifications);
        setEmailLogs(res.emailLogs);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead();
    load();
    onUpdated();
  };

  const handleMarkRead = async (id: string) => {
    await api.markNotificationRead(id);
    load();
    onUpdated();
  };

  if (!user) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-10 text-center max-w-lg mx-auto my-8">
        <Bell className="h-10 w-10 mx-auto text-[#145442] dark:text-[#F4CB72]" />
        <h2 className="mt-3 font-serif text-2xl font-bold text-[#145442] dark:text-[#EDF4F0]">
          Sign In to View Notifications & Emails
        </h2>
        <p className="mt-2 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
          Inspect borrowing confirmations, due date reminders, return confirmations, and exchange approvals.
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
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#145442] dark:text-[#EDF4F0]">
            Notifications & Email Log
          </h1>
          <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
            Real-time alerts and automated Nodemailer email dispatches for your account.
          </p>
        </div>

        {notifications.some((n) => !n.read) && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] text-xs font-semibold hover:bg-white dark:hover:bg-[#13221C] self-start"
          >
            <CheckCheck className="h-4 w-4 text-[#28765B]" />
            <span>Mark All Read</span>
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-[#5B6B63]">Loading notifications...</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* In-App Notifications */}
          <section className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-6">
            <h2 className="font-serif text-xl font-bold text-[#145442] dark:text-[#EDF4F0] mb-4">
              Inbox Alerts
            </h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#5B6B63] dark:text-[#A9BEB4]">No notifications yet.</p>
            ) : (
              <ul className="space-y-3">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className={`rounded-xl p-4 border transition-colors ${
                      n.read
                        ? 'bg-[#F8F7F2]/60 dark:bg-[#0D1814]/60 border-[#ECEAE0] dark:border-[#20362D]'
                        : 'bg-[#F4F2E8] dark:bg-[#192D25] border-[#D7D4C4] dark:border-[#2E4C40]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#145442] dark:text-[#EDF4F0]">
                          {n.title}
                        </p>
                        <p className="text-xs text-[#4D5C55] dark:text-[#CBE2D9] mt-1">
                          {n.message}
                        </p>
                        <p className="text-[11px] text-[#7B8881] mt-2 tabular-nums">
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(n.id)}
                          className="text-xs font-semibold text-[#28765B] dark:text-[#F4CB72] hover:underline shrink-0"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Email Outbox Viewer */}
          <section className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-6">
            <h2 className="font-serif text-xl font-bold text-[#145442] dark:text-[#EDF4F0] mb-1">
              Resend Email Dispatches
            </h2>
            <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4] mb-4">
              Every borrowing confirmation, book issue, due reminder, overdue alert, return, and approval email sent to you.
            </p>

            {emailLogs.length === 0 ? (
              <p className="text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
                No emails dispatched yet. Borrow or return a book to see automated emails here.
              </p>
            ) : (
              <ul className="space-y-3">
                {emailLogs.map((log) => {
                  const wasSentLive =
                    log.status === 'sent' &&
                    (log.deliveryMode === 'resend' || (log.deliveryMode as string) === 'smtp');
                  return (
                  <li
                    key={log.id}
                    className="rounded-xl border border-[#ECEAE0] dark:border-[#243B32] bg-[#F8F7F2] dark:bg-[#0D1814] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                          <span className="inline-flex items-center gap-1.5 text-[#28765B] dark:text-[#7ED3B2]">
                            <Mail className="h-3.5 w-3.5" />
                            <span>{log.eventType.replace(/_/g, ' ')}</span>
                          </span>
                          <span>·</span>
                          <span
                            className={
                              log.status === 'failed'
                                ? 'text-red-600 dark:text-red-400 font-semibold'
                                : wasSentLive
                                ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                                : 'text-amber-700 dark:text-amber-300'
                            }
                          >
                            {log.status === 'failed'
                              ? 'Delivery Failed'
                              : wasSentLive
                              ? 'Resend Sent'
                              : 'Server Outbox'}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#145442] dark:text-[#EDF4F0] mt-1 truncate">
                          {log.subject}
                        </p>
                        <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4] mt-0.5 tabular-nums">
                          To: {log.to || 'No recipient address'} · {new Date(log.sentAt).toLocaleString()}
                        </p>
                        {log.status === 'failed' && log.errorMessage && (
                          <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                            Error: {log.errorMessage}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedEmail(selectedEmail?.id === log.id ? null : log)
                        }
                        className="text-xs font-semibold text-[#145442] dark:text-[#F4CB72] hover:underline shrink-0"
                      >
                        {selectedEmail?.id === log.id ? 'Hide' : 'Inspect'}
                      </button>
                    </div>

                    {selectedEmail?.id === log.id && (
                      <pre className="mt-3 p-3 rounded-lg bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] text-xs whitespace-pre-wrap font-sans text-[#2C3531] dark:text-[#D5E3DC]">
                        {log.textBody}
                      </pre>
                    )}
                  </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

/* ---- 8. Profile & Settings ---- */
interface ProfileSettingsViewProps {
  mode: 'profile' | 'settings';
  user: PublicUser | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onRequireAuth: () => void;
  onUserUpdated: (user: PublicUser) => void;
  onToast: (msg: string, type?: ToastType) => void;
}

export function ProfileSettingsView({
  mode,
  user,
  darkMode,
  onToggleDarkMode,
  onRequireAuth,
  onUserUpdated,
  onToast,
}: ProfileSettingsViewProps) {
  const [name, setName] = useState(user?.name ?? '');
  const [organization, setOrganization] = useState(user?.organization ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [emailNotifications, setEmailNotifications] = useState(user?.emailNotifications ?? true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setOrganization(user.organization);
      setBio(user.bio);
      setEmailNotifications(user.emailNotifications);
    }
  }, [user]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    try {
      const res = await api.updateProfile({ name, organization, bio, emailNotifications });
      onUserUpdated(res.user);
      onToast('Profile preferences saved.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#145442] dark:text-[#EDF4F0]">
          {mode === 'profile' ? 'Reader Profile' : 'Platform Settings'}
        </h1>
        <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
          {mode === 'profile'
            ? 'Manage your community identity, organization affiliation, and reading stats.'
            : 'Customize appearance theme, email notification preferences, and account details.'}
        </p>
      </div>

      {/* Theme Card (always available) */}
      <section className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#145442] dark:text-[#EDF4F0]">
            Appearance Theme
          </h2>
          <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4] mt-0.5">
            Switch between warm off-white daylight mode and deep forest dark mode.
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F4F2E8] dark:bg-[#1C3229] text-sm font-semibold text-[#145442] dark:text-[#F4CB72] hover:opacity-90"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </section>

      {!user ? (
        <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-8 text-center">
          <p className="text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
            Sign in to customize your reader profile and email alerts.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="mt-4 px-5 py-2.5 rounded-xl bg-[#145442] text-white font-semibold text-sm hover:bg-[#28765B]"
          >
            Sign In / Create Account
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-6 space-y-5"
        >
          <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#F8F7F2] dark:bg-[#0D1814] p-4 text-center tabular-nums">
            <div>
              <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4]">Reward Points</p>
              <p className="font-serif text-2xl font-bold text-[#145442] dark:text-[#F4CB72]">
                {user.rewardPoints}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4]">Books Donated</p>
              <p className="font-serif text-2xl font-bold text-[#145442] dark:text-[#EDF4F0]">
                {user.booksDonated}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4]">Books Borrowed</p>
              <p className="font-serif text-2xl font-bold text-[#145442] dark:text-[#EDF4F0]">
                {user.booksBorrowed}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={user.id === 'admin_console'}
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">School / Organization</label>
              <input
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                disabled={user.id === 'admin_console'}
                className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Reader Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              disabled={user.id === 'admin_console'}
              className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none disabled:opacity-60"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="h-4 w-4 rounded accent-[#145442]"
            />
            <span>Receive automated borrowing, due-date, return, and approval emails</span>
          </label>

          {user.id !== 'admin_console' && (
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#145442] text-white font-semibold text-sm hover:bg-[#28765B] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save Changes</span>
            </button>
          )}
        </form>
      )}
    </div>
  );
}

/* ---- 9. Admin Console ---- */
interface AdminConsoleViewProps {
  user: PublicUser | null;
  onAdminAuthenticated: (user: PublicUser) => void;
  onDataChanged: () => Promise<void>;
  onToast: (msg: string, type?: ToastType) => void;
}

export function AdminConsoleView({
  user,
  onAdminAuthenticated,
  onDataChanged,
  onToast,
}: AdminConsoleViewProps) {
  const [statusInfo, setStatusInfo] = useState<{
    hasEnvPasscode: boolean;
    claimed: boolean;
    configured: boolean;
    storageMode: 'mongodb' | 'local';
    storageNotice: string;
    mongo: MongoDiagnosticReport;
    emailConfigured: boolean;
    adminEmailConfigured: boolean;
  } | null>(null);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<'donations' | 'books' | 'borrowings' | 'users' | 'emails'>(
    'donations'
  );
  const [overview, setOverview] = useState<{
    users: PublicUser[];
    books: Book[];
    borrowings: Borrowing[];
    donations: Donation[];
    exchanges: ExchangeRequest[];
    emailLogs: EmailLog[];
    readingGoalTarget: number;
    mongo: MongoDiagnosticReport;
  } | null>(null);
  const [mongoReport, setMongoReport] = useState<MongoDiagnosticReport | null>(null);
  const [testingMongo, setTestingMongo] = useState(false);
  const [goalInput, setGoalInput] = useState('18');

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    api
      .getAdminStatus()
      .then((res) => {
        setStatusInfo(res);
        setMongoReport(res.mongo);
      })
      .catch(() => {});
  }, []);

  const loadOverview = () => {
    if (!isAdmin) return;
    api
      .getAdminOverview()
      .then((res) => {
        setOverview(res);
        setMongoReport(res.mongo);
        setGoalInput(String(res.readingGoalTarget));
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadOverview();
  }, [isAdmin]);

  const handleTestMongo = async () => {
    setTestingMongo(true);
    try {
      const res = await api.testMongoConnection();
      setMongoReport(res.mongo);
      setStatusInfo((prev) =>
        prev
          ? {
              ...prev,
              storageMode: res.mongo.storageMode,
              storageNotice: res.mongo.storageNotice,
              mongo: res.mongo,
            }
          : prev
      );
      if (res.mongo.connected) {
        onToast(`MongoDB Atlas connected (${res.mongo.uriCheck.databaseName})!`);
        await onDataChanged();
        loadOverview();
      } else {
        onToast('MongoDB connection test failed — see diagnostics in Admin Console.', 'error');
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to test MongoDB connection.', 'error');
    } finally {
      setTestingMongo(false);
    }
  };

  const handleClaimOrLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res =
        statusInfo && !statusInfo.configured
          ? await api.claimAdmin(passcode)
          : await api.loginAdmin(passcode);
      setAuthToken(res.token);
      onAdminAuthenticated(res.user);
      setPasscode('');
      onToast('Administrator session unlocked.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!isAdmin) {
    const needsClaim = statusInfo ? !statusInfo.configured : false;
    return (
      <div className="max-w-md mx-auto my-8 rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] overflow-hidden shadow-lg">
        <div className="px-6 py-5 bg-[#145442] text-white">
          <div className="flex items-center gap-2 text-[#F4CB72] text-xs font-semibold uppercase tracking-wider">
            <ShieldCheck className="h-4 w-4" />
            <span>Library Administration</span>
          </div>
          <h1 className="mt-1 font-serif text-2xl font-bold">
            {needsClaim ? 'Claim Admin Console' : 'Admin Sign In'}
          </h1>
          <p className="mt-1 text-xs text-[#CBE2D9]">
            {needsClaim
              ? 'Set the initial administrator passcode to manage books, donations, borrowings, and users.'
              : 'Enter the server administrator passcode to unlock management controls.'}
          </p>
        </div>

        <form onSubmit={handleClaimOrLogin} className="p-6 space-y-4">
          {authError && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {authError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              {needsClaim ? 'Choose Admin Passcode (min 8 chars)' : 'Administrator Passcode'}
            </label>
            <input
              type="password"
              required
              minLength={needsClaim ? 8 : 1}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode"
              className="w-full rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3.5 py-2.5 text-sm focus:border-[#145442] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={authLoading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#145442] text-white font-semibold text-sm hover:bg-[#28765B] disabled:opacity-60"
          >
            {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{needsClaim ? 'Claim & Unlock Admin Console' : 'Unlock Admin Console'}</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#145442] dark:text-[#EDF4F0]">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-[#5B6B63] dark:text-[#A9BEB4]">
            Review donations, manage books, monitor borrowings, and oversee community members.
          </p>
        </div>

        {statusInfo && (
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#4D5C55] dark:text-[#CBE2D9]">
            <span>
              Storage:{' '}
              <strong>
                {(mongoReport?.connected ?? statusInfo.storageMode === 'mongodb')
                  ? 'MongoDB Atlas'
                  : 'Local Persistent DB'}
              </strong>
            </span>
            <span>·</span>
            <span>
              Email: <strong>{statusInfo.emailConfigured ? 'Resend API' : 'Server Outbox'}</strong>
            </span>
            <span>·</span>
            <span>
              Admin Email:{' '}
              <strong
                className={
                  statusInfo.adminEmailConfigured ? '' : 'text-amber-700 dark:text-amber-300'
                }
              >
                {statusInfo.adminEmailConfigured ? 'Configured' : 'Not set (ADMIN_EMAIL)'}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* MongoDB Atlas Status & Migration Panel */}
      {mongoReport && (
        <section className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  mongoReport.connected
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                }`}
              >
                <Database className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-lg font-bold text-[#145442] dark:text-[#EDF4F0]">
                    {mongoReport.connected
                      ? 'MongoDB Atlas Connected'
                      : 'Local Persistent DB Active (MongoDB Disconnected)'}
                  </h2>
                  {mongoReport.pingMs !== null && mongoReport.connected && (
                    <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                      {mongoReport.pingMs}ms ping
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4] mt-0.5">
                  {mongoReport.uriCheck.uriConfigured
                    ? `URI Scheme: ${mongoReport.uriCheck.scheme} · Host: ${mongoReport.uriCheck.maskedHost || 'unparsed'} · Target DB: ${mongoReport.uriCheck.databaseName}`
                    : 'MONGODB_URI is not configured in environment secrets.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTestMongo}
              disabled={testingMongo}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#145442] text-white text-xs font-semibold hover:bg-[#28765B] disabled:opacity-60 whitespace-nowrap self-start sm:self-center"
            >
              {testingMongo ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>Test Connection &amp; Sync Records</span>
            </button>
          </div>

          {!mongoReport.connected && (mongoReport.storageNotice || mongoReport.lastError) && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">
                  {mongoReport.storageNotice || 'Unable to connect to MongoDB Atlas'}
                </p>
                {mongoReport.lastError && (
                  <p className="font-mono text-[11px] opacity-85 break-all">
                    Backend error: {mongoReport.lastError}
                  </p>
                )}
                {mongoReport.uriCheck.issues.length > 0 && (
                  <p>URI check: {mongoReport.uriCheck.issues.join(' ')}</p>
                )}
              </div>
            </div>
          )}

          {mongoReport.connected && mongoReport.migrationSummary && (
            <div className="text-xs text-[#4D5C55] dark:text-[#CBE2D9] bg-[#F8F7F2] dark:bg-[#0D1814] rounded-xl px-4 py-2.5 border border-[#ECEAE0] dark:border-[#243B32] tabular-nums">
              Synced local records to Atlas (existing records preserved) — New upserts: Users{' '}
              {mongoReport.migrationSummary.users}, Books {mongoReport.migrationSummary.books},
              Donations {mongoReport.migrationSummary.donations}, Borrowings{' '}
              {mongoReport.migrationSummary.borrowings}.
            </div>
          )}
        </section>
      )}

      {/* Reading Goal Updater */}
      <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="text-sm">
          <span className="font-semibold text-[#145442] dark:text-[#EDF4F0]">
            Community Reading Goal Target:
          </span>{' '}
          <span className="text-[#5B6B63] dark:text-[#A9BEB4]">
            Used to calculate the Dashboard Reading Impact bar.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={5}
            max={10000}
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            className="w-24 rounded-xl border border-[#DDDCD2] dark:border-[#2A443A] bg-[#F8F7F2] dark:bg-[#0D1814] px-3 py-1.5 text-sm tabular-nums"
          />
          <button
            type="button"
            onClick={async () => {
              await api.updateReadingGoal(Number(goalInput) || 18);
              onToast('Reading goal updated.');
              await onDataChanged();
              loadOverview();
            }}
            className="px-3.5 py-1.5 rounded-xl bg-[#145442] text-white text-xs font-semibold hover:bg-[#28765B]"
          >
            Update Goal
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            ['donations', `Donations (${overview?.donations.length ?? 0})`],
            ['books', `Books (${overview?.books.length ?? 0})`],
            ['borrowings', `Borrowings (${overview?.borrowings.length ?? 0})`],
            ['users', `Users (${overview?.users.length ?? 0})`],
            ['emails', `Email Outbox (${overview?.emailLogs.length ?? 0})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              tab === id
                ? 'bg-[#145442] text-white dark:bg-[#F4CB72] dark:text-[#145442]'
                : 'bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] text-[#4D5C55] dark:text-[#CBE2D9]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {!overview ? (
        <p className="text-sm text-[#5B6B63]">Loading administration records...</p>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] p-5 overflow-x-auto">
          {tab === 'donations' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECEAE0] dark:border-[#243B32] text-xs text-[#5B6B63] dark:text-[#A9BEB4]">
                  <th className="py-2.5 pr-4">Book</th>
                  <th className="py-2.5 pr-4">Donor</th>
                  <th className="py-2.5 pr-4">Category · Condition</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFE7] dark:divide-[#20362D]">
                {overview.donations.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#145442] dark:text-[#EDF4F0]">{d.title}</p>
                      <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4]">{d.author}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs">{d.donorName}</td>
                    <td className="py-3 pr-4 text-xs">
                      {d.category} · {d.condition}
                    </td>
                    <td className="py-3 pr-4 text-xs font-semibold capitalize">{d.status}</td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      {d.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const res = await api.reviewDonation(d.id, 'approved');
                                const feedback = formatEmailFeedback(
                                  `Approved "${d.title}".`,
                                  res.emailDelivery
                                );
                                onToast(feedback.message, feedback.type);
                                await onDataChanged();
                                loadOverview();
                              } catch (err) {
                                onToast(
                                  err instanceof Error ? err.message : 'Unable to approve donation.',
                                  'error'
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#145442] text-white text-xs font-semibold hover:bg-[#28765B]"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.reviewDonation(d.id, 'rejected');
                              onToast(`Rejected "${d.title}".`);
                              await onDataChanged();
                              loadOverview();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-red-300 text-red-600 text-xs font-semibold"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'books' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECEAE0] dark:border-[#243B32] text-xs text-[#5B6B63] dark:text-[#A9BEB4]">
                  <th className="py-2.5 pr-4">Title & Author</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">Availability</th>
                  <th className="py-2.5 pr-4">Borrows</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFE7] dark:divide-[#20362D]">
                {overview.books.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold">{b.title}</p>
                      <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4]">{b.author}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs">{b.category}</td>
                    <td className="py-3 pr-4 text-xs capitalize font-medium">
                      {b.availability.replace('_', ' ')}
                    </td>
                    <td className="py-3 pr-4 text-xs tabular-nums">{b.borrowCount}</td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      {b.availability !== 'pending_approval' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const next = b.availability === 'available' ? 'reserved' : 'available';
                            await api.updateAdminBook(b.id, { availability: next });
                            onToast(`Updated "${b.title}" to ${next}.`);
                            await onDataChanged();
                            loadOverview();
                          }}
                          className="px-2.5 py-1 rounded-lg border border-[#DDDCD2] dark:border-[#2A443A] text-xs font-medium hover:border-[#145442]"
                        >
                          Toggle Status
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteAdminBook(b.id);
                          onToast(`Removed "${b.title}".`);
                          await onDataChanged();
                          loadOverview();
                        }}
                        aria-label={`Delete ${b.title}`}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'borrowings' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECEAE0] dark:border-[#243B32] text-xs text-[#5B6B63] dark:text-[#A9BEB4]">
                  <th className="py-2.5 pr-4">Book</th>
                  <th className="py-2.5 pr-4">Borrower</th>
                  <th className="py-2.5 pr-4">Due Date</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFE7] dark:divide-[#20362D]">
                {overview.borrowings.map((bor) => (
                  <tr key={bor.id}>
                    <td className="py-3 pr-4 font-medium">{bor.bookTitle}</td>
                    <td className="py-3 pr-4 text-xs">
                      {bor.userName} ({bor.userEmail})
                    </td>
                    <td className="py-3 pr-4 text-xs tabular-nums">
                      {new Date(bor.dueDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-4 text-xs font-semibold capitalize">{bor.status}</td>
                    <td className="py-3 text-right">
                      {bor.status !== 'returned' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api.returnBook(bor.id);
                            onToast(`Marked "${bor.bookTitle}" as returned.`);
                            await onDataChanged();
                            loadOverview();
                          }}
                          className="px-3 py-1 rounded-lg bg-[#145442] text-white text-xs font-semibold"
                        >
                          Mark Returned
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'users' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECEAE0] dark:border-[#243B32] text-xs text-[#5B6B63] dark:text-[#A9BEB4]">
                  <th className="py-2.5 pr-4">Member</th>
                  <th className="py-2.5 pr-4">Organization</th>
                  <th className="py-2.5 pr-4">Points</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFE7] dark:divide-[#20362D]">
                {overview.users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold">{u.name}</p>
                      <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4]">{u.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs">{u.organization}</td>
                    <td className="py-3 pr-4 text-xs tabular-nums">{u.rewardPoints}</td>
                    <td className="py-3 pr-4 text-xs font-semibold capitalize">{u.role}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          const nextRole = u.role === 'admin' ? 'member' : 'admin';
                          await api.updateAdminUserRole(u.id, nextRole);
                          onToast(`Updated ${u.name} to ${nextRole}.`);
                          loadOverview();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-[#DDDCD2] dark:border-[#2A443A] text-xs font-medium"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>{u.role === 'admin' ? 'Set Member' : 'Make Admin'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'emails' && (
            <div className="space-y-3">
              {overview.emailLogs.length === 0 ? (
                <p className="text-sm text-[#5B6B63]">No emails logged yet.</p>
              ) : (
                overview.emailLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl bg-[#F8F7F2] dark:bg-[#0D1814] border border-[#ECEAE0] dark:border-[#243B32] p-4"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#28765B] dark:text-[#7ED3B2]">
                      <span>{log.eventType}</span>
                      <span className="tabular-nums">{new Date(log.sentAt).toLocaleString()}</span>
                    </div>
                    <p className="font-semibold text-sm mt-1">{log.subject}</p>
                    <p className="text-xs text-[#5B6B63] dark:text-[#A9BEB4]">
                      To: {log.recipientName} &lt;{log.to || 'No address'}&gt; ·{' '}
                      <span
                        className={
                          log.status === 'failed'
                            ? 'text-red-600 dark:text-red-400 font-semibold'
                            : log.status === 'sent'
                            ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                            : 'text-amber-700 dark:text-amber-300'
                        }
                      >
                        {log.deliveryMode} ({log.status})
                      </span>
                    </p>
                    {log.status === 'failed' && log.errorMessage && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                        Error: {log.errorMessage}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
