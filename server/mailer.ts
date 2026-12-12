import crypto from 'crypto';
import nodemailer from 'nodemailer';
import type { EmailDeliveryResult, EmailLog } from '../src/types.js';

export const DEFAULT_BOOK_COVER_PATH =
  '/src/assets/images/bookshare_cover_placeholder_1797058972763.jpg';

export function resolveBookCoverEmailUrl(
  coverUrl: string | undefined,
  bookId: string,
  publicBaseUrl: string
): string {
  const base = publicBaseUrl.replace(/\/+$/, '');
  const trimmed = (coverUrl || '').trim();

  if (trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('http://')) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  if (trimmed.startsWith('data:image/')) {
    return `${base}/api/books/${encodeURIComponent(bookId)}/cover`;
  }
  if (trimmed.startsWith('/')) {
    return `${base}${trimmed}`;
  }
  return `${base}${DEFAULT_BOOK_COVER_PATH}`;
}

export interface EmailDispatchPayload {
  to: string;
  recipientName: string;
  subject: string;
  eventType: EmailLog['eventType'];
  textBody: string;
  htmlBody: string;
}

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

function getSmtpConfig() {
  const user = process.env.SMTP_USER?.trim() || '';
  const pass = process.env.SMTP_PASS?.trim() || '';
  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT?.trim() || (host === 'smtp.gmail.com' ? '465' : '587'));
  const configuredFrom = process.env.SMTP_FROM?.trim() || '';
  const from =
    configuredFrom && !configuredFrom.toLowerCase().includes('.local')
      ? configuredFrom
      : user
      ? `BookShare Community Library <${user}>`
      : '';

  return { host, port, secure: port === 465, user, pass, from };
}

function isDeliverableEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return false;
  if (normalized.endsWith('.local') || normalized.endsWith('.localhost')) return false;
  return true;
}

function sanitizeSmtpError(err: unknown): string {
  const msg = err instanceof Error ? err.message : 'SMTP delivery failed';
  return msg
    .replace(/(pass|password|auth|token)=[^\s&]+/gi, '$1=***')
    .slice(0, 220);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailLayout(title: string, bodyHtml: string): string {
  return `
  <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#F8F7F2;padding:32px 16px;color:#1C2A24;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:16px;border:1px solid #E5E7E1;overflow:hidden;">
      <div style="background:#145442;padding:24px 28px;color:#FFFFFF;">
        <div style="font-size:13px;letter-spacing:0.06em;color:#F4CB72;font-weight:600;">BOOKSHARE COMMUNITY LIBRARY</div>
        <h1 style="margin:6px 0 0;font-size:22px;font-weight:700;color:#FFFFFF;">${escapeHtml(title)}</h1>
      </div>
      <div style="padding:28px;font-size:15px;line-height:1.65;color:#2C3531;">
        ${bodyHtml}
      </div>
      <div style="padding:18px 28px;background:#F3F2EC;font-size:12px;color:#5B6761;border-top:1px solid #E5E7E1;">
        Share a book, spread knowledge · BookShare Community Platform
      </div>
    </div>
  </div>`;
}

export function toEmailDeliveryResult(log: EmailLog): EmailDeliveryResult {
  return {
    status: log.status,
    deliveryMode: log.deliveryMode,
    to: log.to,
    errorMessage: log.errorMessage,
  };
}

export async function dispatchEmail(
  payload: EmailDispatchPayload,
  saveLog: (log: EmailLog) => Promise<void>
): Promise<EmailLog> {
  const recipient = payload.to.trim();
  const smtpReady = isSmtpConfigured();
  let deliveryMode: EmailLog['deliveryMode'] = smtpReady ? 'smtp' : 'preview_outbox';
  let status: EmailLog['status'] = smtpReady ? 'failed' : 'logged';
  let errorMessage: string | undefined;

  if (!isDeliverableEmail(recipient)) {
    status = 'failed';
    errorMessage =
      'No valid recipient email address is available. Configure ADMIN_EMAIL or use a valid member email address.';
  } else if (smtpReady) {
    try {
      const cfg = getSmtpConfig();
      const transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        auth: {
          user: cfg.user,
          pass: cfg.pass,
        },
      });

      const info = await transporter.sendMail({
        from: cfg.from,
        to: recipient,
        subject: payload.subject,
        text: payload.textBody,
        html: payload.htmlBody,
      });

      const rejected = Array.isArray(info.rejected) ? info.rejected : [];
      const accepted = Array.isArray(info.accepted) ? info.accepted : null;
      if (rejected.length > 0 || (accepted !== null && accepted.length === 0)) {
        status = 'failed';
        errorMessage = 'Email provider rejected or did not accept the recipient address.';
      } else {
        deliveryMode = 'smtp';
        status = 'sent';
      }
    } catch (err) {
      const cleaned = sanitizeSmtpError(err);
      console.error('Nodemailer SMTP delivery error:', cleaned);
      deliveryMode = 'smtp';
      status = 'failed';
      errorMessage = cleaned;
    }
  }

  const log: EmailLog = {
    id: `email_${crypto.randomUUID()}`,
    to: recipient,
    recipientName: payload.recipientName,
    subject: payload.subject,
    eventType: payload.eventType,
    textBody: payload.textBody,
    htmlBody: payload.htmlBody,
    deliveryMode,
    status,
    ...(errorMessage ? { errorMessage } : {}),
    sentAt: new Date().toISOString(),
  };

  await saveLog(log);
  return log;
}

export function buildWelcomeRegistrationEmail(params: {
  userName: string;
  email: string;
  organization: string;
}): { subject: string; textBody: string; htmlBody: string } {
  const subject = 'Welcome to BookShare – Registration Confirmed';
  const textBody = [
    `Hello ${params.userName},`,
    ``,
    `Welcome to the BookShare Community Library (${params.organization})!`,
    `Your account (${params.email}) is active and credited with +50 starter reward points.`,
    ``,
    `You can now borrow books, donate titles, propose exchanges, and manage your wishlist.`,
    ``,
    `Happy reading!`,
    `BookShare Community Library`,
  ].join('\n');

  const htmlBody = buildEmailLayout(
    'Welcome to BookShare',
    `<p>Hello <strong>${escapeHtml(params.userName)}</strong>,</p>
     <p>Your BookShare community account for <strong>${escapeHtml(params.organization)}</strong> is confirmed.</p>
     <p>We credited <strong>+50 starter reward points</strong> to your profile so you can immediately borrow, donate, and exchange books with fellow readers.</p>`
  );

  return { subject, textBody, htmlBody };
}

export function buildBorrowConfirmationEmail(params: {
  userName: string;
  bookTitle: string;
  author: string;
  category: string;
  coverImageUrl: string;
  issueDate: string;
  dueDate: string;
  returnInstructions: string;
}): { subject: string; textBody: string; htmlBody: string } {
  const issueFormatted = new Date(params.issueDate).toLocaleDateString('en-US', {
    dateStyle: 'medium',
  });
  const dueFormatted = new Date(params.dueDate).toLocaleDateString('en-US', {
    dateStyle: 'medium',
  });

  const subject = `Borrowing Confirmed: "${params.bookTitle}"`;
  const textBody = [
    `Hello ${params.userName},`,
    ``,
    `Your borrowing request on BookShare has been confirmed.`,
    ``,
    `Borrowing Status: Confirmed`,
    `Borrower: ${params.userName}`,
    `Book Title: ${params.bookTitle}`,
    `Author: ${params.author}`,
    `Category: ${params.category}`,
    `Cover Image: ${params.coverImageUrl}`,
    `Borrowing / Issue Date: ${issueFormatted}`,
    `Due Date: ${dueFormatted}`,
    `Expected Return Date: On or before ${dueFormatted}`,
    ``,
    `Friendly Reminder: Please remember to return "${params.bookTitle}" before ${dueFormatted} so another reader in the community can enjoy it next.`,
    `Return Instructions: ${params.returnInstructions}`,
    ``,
    `Happy reading!`,
    `BookShare Community Library`,
  ].join('\n');

  const altText = `Cover image of ${params.bookTitle} by ${params.author}`;

  const htmlBody = `
  <!doctype html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${escapeHtml(subject)}</title>
    </head>
    <body style="margin:0;padding:0;background-color:#F8F7F2;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1C2A24;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8F7F2;width:100%;margin:0;padding:24px 12px;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;margin:0 auto;background-color:#FFFFFF;border-radius:16px;border:1px solid #E5E3D8;overflow:hidden;">
              <!-- Header -->
              <tr>
                <td style="background-color:#145442;padding:26px 28px;color:#FFFFFF;">
                  <div style="font-size:11px;letter-spacing:0.1em;color:#F4CB72;font-weight:700;text-transform:uppercase;">
                    BookShare Community Library
                  </div>
                  <h1 style="margin:8px 0 4px 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;font-weight:700;color:#FFFFFF;">
                    Borrowing Confirmed
                  </h1>
                  <p style="margin:0;font-size:13px;line-height:1.5;color:#CBE2D9;">
                    Your community book loan is active and ready for reading.
                  </p>
                </td>
              </tr>

              <!-- Body -->
              <tr>
                <td style="padding:26px 24px 24px 24px;">
                  <!-- Book Cover Showcase -->
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8F7F2;border:1px solid #ECEAE0;border-radius:14px;margin-bottom:22px;">
                    <tr>
                      <td align="center" style="padding:24px 18px 22px 18px;">
                        <span style="display:inline-block;padding:5px 14px;border-radius:999px;background-color:#E6F4EE;border:1px solid #B7E1CD;color:#145442;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
                          Status: Confirmed
                        </span>

                        <div style="margin:18px auto 16px auto;text-align:center;">
                          <img
                            src="${escapeHtml(params.coverImageUrl)}"
                            alt="${escapeHtml(altText)}"
                            width="176"
                            style="display:block;width:100%;max-width:176px;height:auto;margin:0 auto;border-radius:10px;border:1px solid #DDDCD2;box-shadow:0 8px 20px rgba(20,84,66,0.14);"
                          />
                        </div>

                        <div style="margin:0 0 8px 0;">
                          <span style="display:inline-block;padding:4px 12px;border-radius:6px;background-color:#FDF6E2;border:1px solid #F4CB72;color:#7A540E;font-size:12px;font-weight:700;">
                            ${escapeHtml(params.category)}
                          </span>
                        </div>

                        <h2 style="margin:6px 0 4px 0;font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:1.3;font-weight:700;color:#145442;">
                          ${escapeHtml(params.bookTitle)}
                        </h2>
                        <p style="margin:0;font-size:14px;line-height:1.5;color:#4D5C55;">
                          by ${escapeHtml(params.author)}
                        </p>
                      </td>
                    </tr>
                  </table>

                  <!-- Greeting -->
                  <p style="margin:0 0 12px 0;font-size:15px;line-height:1.65;color:#2C3531;">
                    Hello <strong>${escapeHtml(params.userName)}</strong>,
                  </p>
                  <p style="margin:0 0 18px 0;font-size:15px;line-height:1.65;color:#2C3531;">
                    Great news! Your borrowing request has been confirmed. Below is a summary of your loan schedule and return details:
                  </p>

                  <!-- Loan Details Table -->
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background-color:#F8F7F2;border:1px solid #ECEAE0;border-radius:12px;overflow:hidden;margin-bottom:20px;">
                    <tr>
                      <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#5B6B63;border-bottom:1px solid #ECEAE0;width:44%;">
                        Borrower Name
                      </td>
                      <td style="padding:11px 16px;font-size:14px;font-weight:600;color:#1C2A24;border-bottom:1px solid #ECEAE0;">
                        ${escapeHtml(params.userName)}
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#5B6B63;border-bottom:1px solid #ECEAE0;">
                        Book Title
                      </td>
                      <td style="padding:11px 16px;font-size:14px;font-weight:600;color:#145442;border-bottom:1px solid #ECEAE0;">
                        ${escapeHtml(params.bookTitle)}
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#5B6B63;border-bottom:1px solid #ECEAE0;">
                        Author
                      </td>
                      <td style="padding:11px 16px;font-size:14px;color:#1C2A24;border-bottom:1px solid #ECEAE0;">
                        ${escapeHtml(params.author)}
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#5B6B63;border-bottom:1px solid #ECEAE0;">
                        Category
                      </td>
                      <td style="padding:11px 16px;font-size:14px;color:#1C2A24;border-bottom:1px solid #ECEAE0;">
                        ${escapeHtml(params.category)}
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#5B6B63;border-bottom:1px solid #ECEAE0;">
                        Borrowing Status
                      </td>
                      <td style="padding:11px 16px;font-size:14px;font-weight:700;color:#145442;border-bottom:1px solid #ECEAE0;">
                        Confirmed
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#5B6B63;border-bottom:1px solid #ECEAE0;">
                        Issue Date
                      </td>
                      <td style="padding:11px 16px;font-size:14px;color:#1C2A24;border-bottom:1px solid #ECEAE0;">
                        ${escapeHtml(issueFormatted)}
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#5B6B63;border-bottom:1px solid #ECEAE0;">
                        Due Date
                      </td>
                      <td style="padding:11px 16px;font-size:14px;font-weight:700;color:#145442;border-bottom:1px solid #ECEAE0;">
                        ${escapeHtml(dueFormatted)}
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#5B6B63;">
                        Expected Return Date
                      </td>
                      <td style="padding:11px 16px;font-size:14px;font-weight:700;color:#B45309;">
                        On or before ${escapeHtml(dueFormatted)}
                      </td>
                    </tr>
                  </table>

                  <!-- Friendly Return Reminder -->
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#FDF8E8;border-left:4px solid #F4CB72;border-radius:10px;">
                    <tr>
                      <td style="padding:16px 18px;">
                        <p style="margin:0 0 6px 0;font-size:14px;font-weight:700;color:#145442;">
                          Friendly Return Reminder
                        </p>
                        <p style="margin:0 0 8px 0;font-size:13px;line-height:1.6;color:#3B4B44;">
                          Please return <strong>${escapeHtml(params.bookTitle)}</strong> before <strong>${escapeHtml(dueFormatted)}</strong> so fellow readers in your community can enjoy the story next.
                        </p>
                        <p style="margin:0;font-size:12px;line-height:1.55;color:#5B6B63;">
                          <strong>Return Instructions:</strong> ${escapeHtml(params.returnInstructions)}
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding:18px 24px;background-color:#F3F2EC;border-top:1px solid #E5E3D8;text-align:center;">
                  <p style="margin:0;font-size:12px;line-height:1.5;color:#5B6761;">
                    Share a book, spread knowledge · BookShare Community Platform
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;

  return { subject, textBody, htmlBody };
}

export function buildBookIssuedEmail(params: {
  userName: string;
  bookTitle: string;
  author: string;
  dueDate: string;
}): { subject: string; textBody: string; htmlBody: string } {
  const dueFormatted = new Date(params.dueDate).toLocaleDateString('en-US', { dateStyle: 'medium' });
  const subject = `Book Issued: "${params.bookTitle}"`;
  const textBody = `Hello ${params.userName},\n\n"${params.bookTitle}" by ${params.author} has been officially issued to your account. Due back by ${dueFormatted}.`;
  const htmlBody = buildEmailLayout(
    'Book Issued to Your Shelf',
    `<p>Hello <strong>${escapeHtml(params.userName)}</strong>,</p>
     <p><strong>${escapeHtml(params.bookTitle)}</strong> by ${escapeHtml(params.author)} has been issued to your BookShare account.</p>
     <p>Please return it on or before <strong>${escapeHtml(dueFormatted)}</strong> so another community member can enjoy it next.</p>`
  );
  return { subject, textBody, htmlBody };
}

export function buildDueApproachingEmail(params: {
  userName: string;
  bookTitle: string;
  dueDate: string;
}): { subject: string; textBody: string; htmlBody: string } {
  const dueFormatted = new Date(params.dueDate).toLocaleDateString('en-US', { dateStyle: 'medium' });
  const subject = `Due Date Reminder: "${params.bookTitle}" due ${dueFormatted}`;
  const textBody = `Hello ${params.userName},\n\nFriendly reminder that "${params.bookTitle}" is due back on ${dueFormatted}. Visit "My Borrowings" in BookShare to log your return.`;
  const htmlBody = buildEmailLayout(
    'Due Date Approaching',
    `<p>Hello <strong>${escapeHtml(params.userName)}</strong>,</p>
     <p>This is a friendly reminder that <strong>${escapeHtml(params.bookTitle)}</strong> is due for return on <strong>${escapeHtml(dueFormatted)}</strong>.</p>
     <p>Open <strong>My Borrowings</strong> in BookShare when you drop it off at your local shelf point.</p>`
  );
  return { subject, textBody, htmlBody };
}

export function buildOverdueEmail(params: {
  userName: string;
  bookTitle: string;
  dueDate: string;
}): { subject: string; textBody: string; htmlBody: string } {
  const dueFormatted = new Date(params.dueDate).toLocaleDateString('en-US', { dateStyle: 'medium' });
  const subject = `Overdue Notice: Please return "${params.bookTitle}"`;
  const textBody = `Hello ${params.userName},\n\n"${params.bookTitle}" was due on ${dueFormatted} and is now marked overdue. Please return the book as soon as possible.`;
  const htmlBody = buildEmailLayout(
    'Overdue Book Notice',
    `<p>Hello <strong>${escapeHtml(params.userName)}</strong>,</p>
     <p><strong>${escapeHtml(params.bookTitle)}</strong> passed its due date of <strong>${escapeHtml(dueFormatted)}</strong>.</p>
     <p>Please return the copy promptly through <strong>My Borrowings</strong> so waiting readers in the community can access it.</p>`
  );
  return { subject, textBody, htmlBody };
}

export function buildBookReturnedEmail(params: {
  userName: string;
  bookTitle: string;
  pointsEarned: number;
}): { subject: string; textBody: string; htmlBody: string } {
  const subject = `Return Confirmed: "${params.bookTitle}"`;
  const textBody = `Hello ${params.userName},\n\nThank you for returning "${params.bookTitle}". You earned +${params.pointsEarned} Community Reward Points!`;
  const htmlBody = buildEmailLayout(
    'Book Return Confirmed',
    `<p>Hello <strong>${escapeHtml(params.userName)}</strong>,</p>
     <p>Thank you for returning <strong>${escapeHtml(params.bookTitle)}</strong> in great care!</p>
     <p>We have credited <strong>+${params.pointsEarned} reward points</strong> to your BookShare profile.</p>`
  );
  return { subject, textBody, htmlBody };
}

export function buildRequestApprovedEmail(params: {
  userName: string;
  requestType: 'donation' | 'exchange';
  bookTitle: string;
  detail: string;
}): { subject: string; textBody: string; htmlBody: string } {
  const label = params.requestType === 'donation' ? 'Book Donation Approved' : 'Book Exchange Approved';
  const subject = `${label}: "${params.bookTitle}"`;
  const textBody = `Hello ${params.userName},\n\nGreat news! Your ${params.requestType} request for "${params.bookTitle}" has been approved.\n${params.detail}`;
  const htmlBody = buildEmailLayout(
    label,
    `<p>Hello <strong>${escapeHtml(params.userName)}</strong>,</p>
     <p>Your ${escapeHtml(params.requestType)} for <strong>${escapeHtml(params.bookTitle)}</strong> has been approved.</p>
     <p>${escapeHtml(params.detail)}</p>`
  );
  return { subject, textBody, htmlBody };
}
