/**
 * What the dashboard has saved, on top of the content built into the code.
 * Each saved document replaces one thing: "home", "site", "tax", "page/<slug>", "post/<slug>", "seo/<path>", …
 * Everything worked out from content is registered with derive(), so it is worked out again when the documents change.
 * Without saved documents (the static build) nothing here changes anything.
 */
export type Docs = Record<string, any>;
let docs: Docs = {};
const jobs: (() => void)[] = [];
export const doc = (key: string) => docs[key];
export const keys = (start: string) => Object.keys(docs).filter((k) => k.startsWith(start));
export function derive(job: () => void) { jobs.push(job); job(); }
export function use(next: Docs) {
  if (next === docs) return;
  const before = docs; docs = next;
  try { jobs.forEach((j) => j()); } catch (e) { docs = before; jobs.forEach((j) => j()); throw e; }
}
/** saved fields over the built-in ones; fields added to the design later keep their built-in value */
export const over = <T extends object>(base: T, saved: any): T => (saved ? { ...base, ...saved } : base);
