/** The marble-run world: every subject has its own set, colour and foreground. */
export type ArtKey = 'google' | 'search' | 'branding' | 'funnel' | 'performance' | 'seo' | 'paid' | 'web' | 'social' | 'curious' | 'contact' | 'blog' | 'track';

export const ART: Record<ArtKey, { bg: string; fg: string; deep: string; light: string }> = {
  google: { bg: '#0369a1', fg: '#ffffff', deep: '#075985', light: '#d6ecfd' },
  search: { bg: '#0369a1', fg: '#ffffff', deep: '#075985', light: '#d6ecfd' },
  branding: { bg: '#db2777', fg: '#ffffff', deep: '#be185d', light: '#f9cce0' },
  funnel: { bg: '#db2777', fg: '#ffffff', deep: '#be185d', light: '#fad0e2' },
  performance: { bg: '#7c3aed', fg: '#ffffff', deep: '#6d28d9', light: '#e4d3ff' },
  seo: { bg: '#0369a1', fg: '#ffffff', deep: '#075985', light: '#d6ecfd' },
  paid: { bg: '#db2777', fg: '#ffffff', deep: '#be185d', light: '#fbd5e6' },
  web: { bg: '#7c3aed', fg: '#ffffff', deep: '#6d28d9', light: '#d6ecfd' },
  social: { bg: '#be185d', fg: '#ffffff', deep: '#9d174d', light: '#f9cbdf' },
  curious: { bg: '#7c3aed', fg: '#ffffff', deep: '#6d28d9', light: '#f4cfe2' },
  contact: { bg: '#0369a1', fg: '#ffffff', deep: '#075985', light: '#d6ecfd' },
  blog: { bg: '#a21caf', fg: '#ffffff', deep: '#86198f', light: '#fbd5e6' },
  track: { bg: '#7c3aed', fg: '#ffffff', deep: '#6d28d9', light: '#f4cfe2' },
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
