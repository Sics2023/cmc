// Settings of the dashboard's server. All of them are environment variables (Hostinger: Environment variables; here: .env).
import { createHmac, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const v = (k) => (process.env[k] ?? '').trim();
export const config = {
  get clientId() { return v('GOOGLE_CLIENT_ID'); },
  /** Google accounts that may sign in, separated by commas */
  get emails() { return v('ADMIN_EMAILS').toLowerCase().split(/[\s,;]+/).filter(Boolean); },
  /** the MySQL database; "localhost" becomes 127.0.0.1, because Node reads localhost as an address MySQL does not listen on */
  get db() { return { host: v('DB_HOST').replace(/^localhost$/i, '') || '127.0.0.1', port: Number(v('DB_PORT')) || 3306, database: v('DB_NAME'), user: v('DB_USER'), password: process.env.DB_PASSWORD ?? '' }; },
  /** the mailbox that sends a note for every enquiry (optional) */
  get mail() { return { host: v('SMTP_HOST') || 'smtp.hostinger.com', port: Number(v('SMTP_PORT')) || 465, user: v('SMTP_USER'), pass: process.env.SMTP_PASSWORD ?? '' }; },
};
/** set by the dev server only (tools/dev-admin.mjs) */
export const dev = { on: false };
const hasDb = () => !!(config.db.database && config.db.user);
export const storeKind = () => (v('CMS_STORE') === 'local' ? 'local' : hasDb() ? 'mysql' : dev.on ? 'local' : 'none');

let made;
/** signs the sign-in cookies. Without ADMIN_SECRET it is worked out from the database password, so there is one thing less to set up */
export const secret = () => {
  if (v('ADMIN_SECRET')) return v('ADMIN_SECRET');
  if (storeKind() === 'mysql' && config.db.password) return createHmac('sha256', config.db.password).update(`cmc-admin-session ${config.db.database}`).digest('hex');
  if (storeKind() === 'local') {
    const f = join(ROOT, '.cms', 'secret');
    if (!existsSync(f)) { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, randomBytes(32).toString('hex')); }
    return readFileSync(f, 'utf8');
  }
  return (made ??= randomBytes(32).toString('hex'));
};
/** an error whose message is meant for the person using the dashboard */
export class Problem extends Error { constructor(message, status = 400, more) { super(message); this.status = status; this.more = more; } }
