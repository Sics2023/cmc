/** The marble-run world: every subject has its own set, colour and foreground. */
export type ArtKey = 'google' | 'search' | 'branding' | 'funnel' | 'performance' | 'seo' | 'paid' | 'web' | 'social' | 'curious' | 'contact' | 'blog' | 'track';

export const ART: Record<ArtKey, { bg: string; fg: string; deep: string }> = {
  google: { bg: '#1c32ed', fg: '#ffffff', deep: '#1022b4' },
  search: { bg: '#055b42', fg: '#ffffff', deep: '#033f2e' },
  branding: { bg: '#f67fa5', fg: '#15131f', deep: '#ea6a94' },
  funnel: { bg: '#f6513b', fg: '#15131f', deep: '#dd3a24' },
  performance: { bg: '#a893f6', fg: '#15131f', deep: '#8d74ec' },
  seo: { bg: '#053528', fg: '#ffffff', deep: '#02241b' },
  paid: { bg: '#f6a43a', fg: '#15131f', deep: '#e88f1c' },
  web: { bg: '#410ed8', fg: '#ffffff', deep: '#2f079f' },
  social: { bg: '#f65582', fg: '#15131f', deep: '#e63d6d' },
  curious: { bg: '#0b081a', fg: '#ffffff', deep: '#050310' },
  contact: { bg: '#172ee9', fg: '#ffffff', deep: '#0d1fb0' },
  blog: { bg: '#f6a53c', fg: '#15131f', deep: '#e88f1c' },
  track: { bg: '#0f0c21', fg: '#ffffff', deep: '#050310' },
};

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
/** Free-licence (CC0) photos of people at work, matched to each subject. Credits: public/people/CREDITS.txt */
const PEOPLE: Record<ArtKey, string[]> = {
  google: ['numbers', 'plan', 'team'], search: ['focus', 'desk', 'screen'], branding: ['brainstorm', 'plan', 'studio'],
  funnel: ['team', 'notes', 'plan'], performance: ['numbers', 'plan', 'notes'], seo: ['focus', 'desk', 'screen'],
  paid: ['numbers', 'phone', 'team'], web: ['screen', 'pair', 'focus'], social: ['phone', 'laptop', 'brainstorm'],
  curious: ['studio', 'team', 'notes'], contact: ['laptop', 'phone', 'team'], blog: ['desk', 'focus', 'laptop'], track: ['team', 'studio', 'notes'],
};
export const peopleFor = (a: ArtKey) => PEOPLE[a];
const HERO: Record<ArtKey, string[]> = {
  web: ['duo', 'consult', 'screen', 'office', 'pair'], branding: ['brandlady', 'ideas', 'brainstorm', 'plan'],
  seo: ['growth', 'focus', 'review', 'desk'], search: ['growth', 'review', 'focus'],
  performance: ['consult', 'numbers', 'review', 'growth'], social: ['phone', 'happy', 'cafe', 'laptop'],
  paid: ['market', 'numbers', 'deal', 'consult'], google: ['market', 'deal', 'numbers'],
  funnel: ['strategy', 'ideas', 'team', 'market'], curious: ['office', 'team', 'strategy', 'happy'],
  contact: ['laptop', 'deal', 'phone'], track: ['strategy', 'notes', 'ideas'], blog: ['desk', 'focus', 'cafe'],
};
export const heroPhoto = (a: ArtKey, slug: string) => { const l = HERO[a]; const h = [...slug].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7); return `/people/h-${l[h % l.length]}.webp`; };
export const artStyle = (a: ArtKey) => `--ac:${ART[a].bg};--ac-fg:${ART[a].fg};--ac-deep:${ART[a].deep}`;
export const strip = (h = '') => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/\s+/g, ' ').trim();
