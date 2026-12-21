import pages from '../data/pages.json';
import posts from '../data/posts.json';
import tax from '../data/taxonomy.json';
export type Img = { u: string; w: number; h: number; alt?: string };
export const PAGES = pages as any[];
export const POSTS = posts as any[];
export const CATS = tax.cats as { slug: string; name: string; path: string }[];
export const TAGS = tax.tags as { slug: string; name: string }[];
export const page = (slug: string) => PAGES.find((p) => p.slug === slug);
export const months = [...new Set(POSTS.map((p) => p.iso.slice(0, 7)).filter(Boolean))] as string[];
export const monthName = (m: string) => new Date(m + '-15').toLocaleString('en-US', { month: 'long', year: 'numeric' });

export const SITE = {
  name: 'Curiousmind Consulting',
  whatsapp: 'https://wa.link/c6zus2',
  email: 'dipeeka@cmcpros.in',
  nav: [
    { t: 'Home', h: '/' },
    { t: 'About Us', h: '/about-best-digital-marketing-agency-in-assam/' },
    { t: 'Services | CMC', h: '/services-cmc/', sub: true },
    { t: 'Blog', h: '/blog/' },
    { t: 'Contact', h: '/contact/' },
    { t: 'Podcast', h: 'https://podcast.cmcpros.in/' },
  ],
  services: [
    { t: 'Web Development Agency', h: '/web-development-agency/', a: 'web' },
    { t: 'Branding Agency', h: '/branding-agency/', a: 'branding' },
    { t: 'SEO Agency', h: '/seo-agency/', a: 'seo' },
    { t: 'Performance Marketing Agency', h: '/performance-marketing-agency/', a: 'performance' },
    { t: 'Social Media Marketing Agency', h: '/social-media-marketing-agency/', a: 'social' },
  ],
  footer: {
    company: [
      ['About Agency', '/about-best-digital-marketing-agency-in-assam/'], ['Blog', '/blog/'], ['Contact', '/contact/'],
      ['Podcast', 'https://podcast.cmcpros.in/'], ['Privacy Policy', '/privacy-policy/'], ['Terms & Conditions', '/terms-and-conditions/'],
    ],
    services: [
      ['Digital Marketing Agency', '/digital-marketing-agency/'], ['Web Development Agency', '/web-development-agency/'],
      ['Performance Marketing Agency', '/performance-marketing-agency/'], ['Paid Ads Agency', '/paid-ads-agency/'],
      ['SEO Agency', '/seo-agency/'], ['Social Media Marketing Agency', '/social-media-marketing-agency/'],
    ],
    social: [
      ['Facebook', 'https://www.facebook.com/cmcpros'], ['Instagram', 'https://www.instagram.com/cmcpros/'],
      ['Youtube', 'https://www.youtube.com/@cmcpros'], ['Linkedin', 'https://www.linkedin.com/company/cmcpros/'],
    ],
  },
} as const;
