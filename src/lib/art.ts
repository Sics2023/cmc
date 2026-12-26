/** The marble-run world: every subject has its own set, colour and foreground. */
export type ArtKey = 'google' | 'search' | 'branding' | 'funnel' | 'performance' | 'seo' | 'paid' | 'web' | 'social' | 'curious' | 'contact' | 'blog' | 'track';

export const ART: Record<ArtKey, { bg: string; fg: string; deep: string; light: string }> = {
  google: { bg: '#c9a227', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  search: { bg: '#eac64e', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  branding: { bg: '#c9a227', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  funnel: { bg: '#eac64e', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  performance: { bg: '#c9a227', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  seo: { bg: '#eac64e', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  paid: { bg: '#c9a227', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  web: { bg: '#eac64e', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  social: { bg: '#c9a227', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  curious: { bg: '#eac64e', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  contact: { bg: '#c9a227', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  blog: { bg: '#eac64e', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
  track: { bg: '#c9a227', fg: '#000000', deep: '#c9a227', light: 'var(--s4)' },
};
/** Which scenes are rendered in the sky-blue set. */
export const SKY: ArtKey[] = ['google', 'search', 'seo', 'web', 'contact'];

const RULES: [RegExp, ArtKey][] = [
  [/thank-you/, 'contact'],
  [/^contact/, 'contact'],
  [/^blog|^category|^tag/, 'blog'],
  [/^services-cmc/, 'track'],
  [/^about/, 'curious'],
  [/^(privacy|terms)/, 'curious'],
  [/^web-development/, 'web'],
  [/^branding/, 'branding'],
  [/^seo-services/, 'search'],
  [/^seo/, 'seo'],
  [/^(performance|real-estate)/, 'performance'],
  [/^social/, 'social'],
  [/^google-ads/, 'google'],
  [/^paid/, 'paid'],
  [/^dipeeka/, 'curious'],
];
export const artFor = (slug: string): ArtKey => RULES.find(([r]) => r.test(slug))?.[1] ?? 'funnel';

/** Supporting scenes for sections further down a page, related to that page's subject. */
const PAIRS: Record<ArtKey, ArtKey[]> = {
  google: ['paid', 'performance', 'funnel'], search: ['seo', 'performance', 'web'], branding: ['curious', 'web', 'social'],
  funnel: ['performance', 'search', 'track'], performance: ['funnel', 'google', 'track'], seo: ['search', 'performance', 'curious'],
  paid: ['google', 'funnel', 'performance'], web: ['performance', 'search', 'curious'], social: ['paid', 'branding', 'funnel'],
  curious: ['track', 'funnel', 'google'], contact: ['curious', 'track', 'funnel'], blog: ['curious', 'search', 'track'], track: ['funnel', 'search', 'curious'],
};
export const supportArt = (a: ArtKey, i: number): ArtKey => PAIRS[a][i % PAIRS[a].length];
export const artStyle = (a: ArtKey) => `--ac:${ART[a].bg};--ac-fg:${ART[a].fg};--ac-deep:${ART[a].deep};--ac-light:${ART[a].light}`;
export const strip = (h = '') => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/\s+/g, ' ').trim();
