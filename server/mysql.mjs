// The MySQL database (on Hostinger: hPanel -> Databases; look inside with phpMyAdmin). The tables are made on the first start:
//   cmc_content     every page, post and setting, one row each, as JSON. `original_md5` is the fingerprint of the text the
//                   website was built with: a row counts as changed when its value is different, whoever changed it
//   cmc_history     what every save changed
//   cmc_media       uploaded pictures and files
//   cmc_enquiries   the enquiry forms
//   cmc_not_found   addresses visitors looked for and did not find
import { createHash } from 'node:crypto';
import { config, Problem } from './config.mjs';

const md5 = (t) => createHash('md5').update(t).digest('hex');
const TABLES = [
  `CREATE TABLE IF NOT EXISTS cmc_content (doc_key VARCHAR(190) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL PRIMARY KEY, kind VARCHAR(20) NOT NULL, title VARCHAR(255) NOT NULL DEFAULT '', value LONGTEXT NOT NULL, original_md5 CHAR(32) NULL, updated_by VARCHAR(190) NOT NULL DEFAULT '', updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), KEY kind (kind), KEY updated_at (updated_at))`,
  `CREATE TABLE IF NOT EXISTS cmc_history (id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, saved_at DATETIME NOT NULL, saved_by VARCHAR(190) NOT NULL DEFAULT '', message VARCHAR(255) NOT NULL DEFAULT '', changes LONGTEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS cmc_media (name VARCHAR(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL PRIMARY KEY, size INT UNSIGNED NOT NULL, added_at DATETIME NOT NULL, data LONGBLOB NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS cmc_enquiries (id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, received_at DATETIME NOT NULL, name VARCHAR(190) NOT NULL DEFAULT '', email VARCHAR(190) NOT NULL DEFAULT '', phone VARCHAR(60) NOT NULL DEFAULT '', page VARCHAR(255) NOT NULL DEFAULT '', fields TEXT NOT NULL, done TINYINT(1) NOT NULL DEFAULT 0, KEY received_at (received_at))`,
  `CREATE TABLE IF NOT EXISTS cmc_not_found (path VARCHAR(190) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL PRIMARY KEY, hits INT UNSIGNED NOT NULL DEFAULT 0, last_at DATETIME NOT NULL, came_from VARCHAR(255) NOT NULL DEFAULT '')`,
].map((t) => `${t} ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

const explain = (e) => {
  if (e instanceof Problem) return e; const c = e.code ?? '';
  console.error('[mysql]', c, e.message);
  if (/ACCESS_DENIED/.test(c)) return new Problem('MySQL did not accept the user name or password. Check DB_USER, DB_PASSWORD and DB_NAME on the hosting.', 503);
  if (/BAD_DB/.test(c)) return new Problem('There is no database with the name in DB_NAME.', 503);
  if (/ECONNREFUSED|ENOTFOUND|ETIMEDOUT|EHOSTUNREACH/.test(c)) return new Problem('The MySQL database could not be reached. On Hostinger DB_HOST is 127.0.0.1.', 503);
  if (/PACKET_TOO_LARGE/.test(c)) return new Problem('The file is too large for the database. Please use a smaller one.', 413);
  return new Problem('The database had a problem. Please try again in a minute.', 503);
};
let pool, setup;
async function db() {
  if (!pool) { const { default: mysql } = await import('mysql2/promise'); pool = mysql.createPool({ ...config.db, charset: 'utf8mb4', connectionLimit: 5, connectTimeout: 8000, timezone: 'Z', enableKeepAlive: true, maxIdle: 2, idleTimeout: 60000 }); }
  setup ??= (async () => { for (const t of TABLES) await pool.query(t); })();
  try { await setup; } catch (e) { setup = undefined; throw e; }
  return pool;
}
const q = async (sql, args = []) => { try { return (await (await db()).query(sql, args))[0]; } catch (e) { throw explain(e); } };

/* ---------- content ---------- */
const kindOf = (k) => (k.includes('/') ? k.split('/')[0] : 'setting');
const plain = (h) => String(h ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const titleOf = (k, v) => (k.includes('/') ? plain((k.startsWith('post/') ? v.title : v.metaTitle ?? v.title) ?? k) : { home: 'Home page', site: 'Menu, footer and pop-ups', tax: 'Categories and tags', seosite: 'SEO settings', business: 'Business details', redirects: 'Redirects', pics: 'Design pictures' }[k] ?? k).slice(0, 250);
const text = (v) => JSON.stringify(v, null, 1);
let first = null;
/** the texts the website was built with: new ones are added, and rows nobody changed follow a new version of the website */
export function seed(docs) {
  first = docs;
  return within(async (c) => {
    const [rows] = await c.query('SELECT doc_key, original_md5, MD5(value) now FROM cmc_content'); const have = new Map(rows.map((r) => [r.doc_key, r])); let n = 0;
    for (const [k, v] of Object.entries(docs)) {
      const t = text(v), h = md5(t), r = have.get(k); if (r?.original_md5 === h) continue; n++;
      if (!r) await c.query('INSERT INTO cmc_content (doc_key, kind, title, value, original_md5) VALUES (?,?,?,?,?)', [k, kindOf(k), titleOf(k, v), t, h]);
      else if (r.original_md5 && r.original_md5 === r.now) await c.query('UPDATE cmc_content SET value=?, title=?, original_md5=? WHERE doc_key=?', [t, titleOf(k, v), h, k]);
      else await c.query('UPDATE cmc_content SET original_md5=? WHERE doc_key=?', [h, k]);
    }
    return n;
  });
}
/** one at a time, all or nothing */
async function within(job) {
  let c; try {
    c = await (await db()).getConnection();
    const [[{ got }]] = await c.query("SELECT GET_LOCK('cmc_save', 15) got"); if (!got) throw new Problem('Someone else is saving. Please try again.', 503);
    try { await c.beginTransaction(); const r = await job(c); await c.commit(); return r; } catch (e) { await c.rollback().catch(() => {}); throw e; } finally { await c.query("SELECT RELEASE_LOCK('cmc_save')").catch(() => {}); }
  } catch (e) { throw explain(e); } finally { c?.release(); }
}
const tagNow = async (c) => { const [[r]] = await c.query('SELECT COUNT(*) n, CAST(MAX(updated_at) AS CHAR) m FROM cmc_content'); return `${r.n} ${r.m}`; };
async function changed(c) {
  const [rows] = await c.query('SELECT doc_key, value FROM cmc_content WHERE original_md5 IS NULL OR MD5(value) <> original_md5'); const docs = {};
  for (const r of rows) try { const v = JSON.parse(r.value); if (v && typeof v === 'object') docs[r.doc_key] = v; } catch { console.error(`[mysql] cmc_content "${r.doc_key}" is not valid JSON and is left out`); }
  return docs;
}
/** "same" = unchanged since `tag` */
export async function read(tag) { try { const c = await db(), t = await tagNow(c); return t === tag ? 'same' : { docs: await changed(c), tag: t }; } catch (e) { throw explain(e); } }
/** `job` gets what is saved now and gives back what changes: {key: document, or null for the original} */
export function change(job, message, who) {
  return within(async (c) => {
    const changes = job(await changed(c));
    for (const [k, v] of Object.entries(changes)) {
      const base = first?.[k];
      if (v) await c.query('INSERT INTO cmc_content (doc_key, kind, title, value, updated_by) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE title=VALUES(title), value=VALUES(value), updated_by=VALUES(updated_by)', [k, kindOf(k), titleOf(k, k.startsWith('seo/') ? { ...base, ...v } : v), text(v), who]);
      else if (base) await c.query('UPDATE cmc_content SET value=?, original_md5=?, title=?, updated_by=? WHERE doc_key=?', [text(base), md5(text(base)), titleOf(k, base), who, k]);
      else await c.query('DELETE FROM cmc_content WHERE doc_key=?', [k]);
    }
    await c.query('INSERT INTO cmc_history (saved_at, saved_by, message, changes) VALUES (UTC_TIMESTAMP(),?,?,?)', [who, message.slice(0, 250), JSON.stringify(changes)]);
    return { docs: await changed(c), tag: await tagNow(c) };
  });
}
export const history = async () => (await q('SELECT id, saved_at, saved_by, message FROM cmc_history ORDER BY id DESC LIMIT 100')).map((r) => ({ id: String(r.id), date: r.saved_at, by: r.saved_by, message: r.message }));
export async function version(id) {
  if (!/^\d+$/.test(id)) throw new Problem('There is no such version.', 404);
  const rows = await q('SELECT id, changes FROM cmc_history WHERE id <= ? ORDER BY id', [Number(id)]); if (String(rows.at(-1)?.id) !== id) throw new Problem('There is no such version.', 404);
  const docs = {}; for (const r of rows) for (const [k, v] of Object.entries(JSON.parse(r.changes))) if (v) docs[k] = v; else delete docs[k]; return docs;
}

/* ---------- pictures ---------- */
export const writeMedia = (name, data) => q('INSERT INTO cmc_media (name, size, added_at, data) VALUES (?,?,UTC_TIMESTAMP(),?) ON DUPLICATE KEY UPDATE size=VALUES(size), data=VALUES(data)', [name, data.length, data]);
export const readMedia = async (name) => (await q('SELECT data FROM cmc_media WHERE name=?', [name]))[0]?.data ?? null;
export const listMedia = async () => (await q('SELECT name, size FROM cmc_media ORDER BY added_at, name')).map((r) => ({ ...r }));
export const deleteMedia = async (files) => { if (files.length) await q('DELETE FROM cmc_media WHERE name IN (?)', [files.map((f) => f.name)]); };

/* ---------- enquiries, missing addresses ---------- */
export const addEnquiry = (e) => q('INSERT INTO cmc_enquiries (received_at, name, email, phone, page, fields) VALUES (UTC_TIMESTAMP(),?,?,?,?,?)', [e.name, e.email, e.phone, e.page, JSON.stringify(e.fields)]);
export const enquiries = async () => (await q('SELECT * FROM cmc_enquiries ORDER BY id DESC LIMIT 1000')).map((r) => ({ id: r.id, date: r.received_at, name: r.name, email: r.email, phone: r.phone, page: r.page, fields: JSON.parse(r.fields), done: !!r.done }));
export const markEnquiry = (id, done) => q('UPDATE cmc_enquiries SET done=? WHERE id=?', [done ? 1 : 0, Number(id)]);
export const removeEnquiry = (id) => q('DELETE FROM cmc_enquiries WHERE id=?', [Number(id)]);
export async function addMissing(list) {
  await q('INSERT INTO cmc_not_found (path, hits, last_at, came_from) VALUES ? ON DUPLICATE KEY UPDATE hits=hits+VALUES(hits), last_at=VALUES(last_at), came_from=IF(VALUES(came_from)=\'\', came_from, VALUES(came_from))', [list.map((x) => [x.path, x.hits, new Date(x.at), x.from])]);
  await q('DELETE FROM cmc_not_found WHERE last_at < UTC_TIMESTAMP() - INTERVAL 90 DAY');
}
export const missing = async () => (await q('SELECT path, hits, last_at, came_from FROM cmc_not_found ORDER BY hits DESC, last_at DESC LIMIT 500')).map((r) => ({ path: r.path, hits: r.hits, at: r.last_at, from: r.came_from }));
export const clearMissing = (path) => (path ? q('DELETE FROM cmc_not_found WHERE path=?', [path]) : q('DELETE FROM cmc_not_found'));

export async function health() {
  const [r] = await q("SELECT DATABASE() d, VERSION() v, (SELECT COUNT(*) FROM cmc_content) n, (SELECT COUNT(*) FROM cmc_media) m");
  return { message: `Connected to the MySQL database ${r.d}: ${r.n} pages, posts and settings, ${r.m} uploaded files.` };
}
