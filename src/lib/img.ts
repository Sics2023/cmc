import { existsSync } from 'node:fs';
import { join } from 'node:path';
const seen = new Map<string, boolean>();
/** pictures uploaded in the dashboard (/uploads/) are always saved together with a phone-sized copy */
const UP = /^\/uploads\/.+\.(webp|jpg|png)$/;
const roots = () => [(globalThis as any).__cmc?.root ?? process.cwd()].flatMap((r) => [join(r, 'public'), join(r, 'dist')]);
const has = (s: string) => { if (!seen.has(s)) seen.set(s, roots().some((r) => existsSync(join(r, s)))); return seen.get(s)!; };
export const smallOf = (u: string) => { const s = u.replace(/\.(webp|jpg|png)$/, '-s.$1'); return UP.test(u) || has(s) ? s : u; };
/** srcset with the phone-sized copy made by tools/small.mjs (or by the dashboard), when there is one */
export const small = (u: string, w: number) => {
  if (UP.test(u)) return w > 720 ? `${smallOf(u)} 720w, ${u} ${w}w` : undefined;
  if (!/^\/(media|v2\/[cs])\/.+\.webp$/.test(u)) return undefined;
  const s = smallOf(u);
  return s !== u ? `${encodeURI(s)} ${u.startsWith('/media') ? 720 : u.startsWith('/v2/s') ? 640 : 480}w, ${encodeURI(u)} ${w}w` : undefined;
};
