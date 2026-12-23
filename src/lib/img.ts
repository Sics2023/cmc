import { existsSync } from 'node:fs';
import { join } from 'node:path';
const seen = new Map<string, boolean>();
/** srcset with the phone-sized copy made by tools/small.mjs, when there is one */
export const small = (u: string, w: number) => {
  if (!/^\/(media|v2\/c)\/.+\.webp$/.test(u)) return undefined;
  const s = u.replace(/\.webp$/, '-s.webp'); if (!seen.has(s)) seen.set(s, existsSync(join(process.cwd(), 'public', s)));
  return seen.get(s) ? `${encodeURI(s)} ${u.startsWith('/media') ? 720 : 480}w, ${encodeURI(u)} ${w}w` : undefined;
};
