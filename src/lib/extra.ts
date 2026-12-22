/**
 * Hero descriptions written for the redesign, NOT taken from cmcpros.in.
 * Added at the site owner's request (Dec 2026) where a hero had only a heading and looked empty.
 * Everything else on the site keeps cmcpros.in's wording.
 */
export const HERO_NOTE: Record<string, string> = {
  contact: 'Tell us where your business is today and where you want it to go. Share a few details and our team will come back to you with ideas built around your goals.',
  blog: 'Practical ideas on SEO, paid ads, social media, branding and web development from the Curiousmind Consulting team, written for businesses that want marketing they can measure.',
};
export const archiveNote = (kind: 'category' | 'tag' | 'month', name: string) =>
  kind === 'month' ? `Everything we published in ${name}: guides, insights and practical marketing ideas from the Curiousmind Consulting team.`
  : `Articles from the Curiousmind Consulting blog on ${name.replace(/&amp;/g, '&')}, with practical ideas you can put to work for your business.`;
