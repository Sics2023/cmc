/** Which fields everything has. [name, label, type, options]. Types are drawn in fields.js. */
import { words, short } from './util.js';
const img = ['img', 'Picture', 'img'];
const LINKS = { of: [['h', 'Text', 'line'], ['href', 'Opens', 'link']], start: { t: 'a', h: 'Contact us', href: '/contact/' }, name: (x) => words(x.h) };
const DOC = (n = 'b', l = 'Text') => [n, l, 'doc'];
const TITLE = ['title', 'Heading', 'line'], EYE = ['eyebrow', 'Small line above', 'line'];

/** the building blocks of a page section: k -> how it is shown in the dashboard */
export const BLOCKS = {
  head: { name: 'Heading', icon: 'pen', of: [EYE, TITLE, DOC('b', 'Text under the heading'), ['l', 'Heading size', 'select', { options: [[1, 'Main title of the page (H1)'], [2, 'Section heading (H2)'], [3, 'Smaller heading (H3)'], [4, 'Small heading (H4)']] }]], start: { k: 'head', title: 'New heading', l: 2, b: [] } },
  text: { name: 'Text', icon: 'page', of: [DOC()], start: { k: 'text', b: [{ t: 'p', h: 'Write your text here.' }] } },
  list: { name: 'List of points', icon: 'menu', of: [['items', 'Points', 'lines', { add: 'Add a point' }]], start: { k: 'list', items: ['First point', 'Second point', 'Third point'] } },
  btn: { name: 'Button', icon: 'cursor', of: [['h', 'Text on the button', 'line'], ['href', 'Opens', 'link']], start: { k: 'btn', h: 'Contact Us', href: '/contact/' } },
  img: { name: 'Picture', icon: 'image', of: [['imgs', 'Pictures', 'imgs']], start: { k: 'img', imgs: [] } },
  gallery: { name: 'Picture gallery', icon: 'grid', of: [['imgs', 'Pictures', 'imgs']], start: { k: 'gallery', imgs: [] } },
  logos: { name: 'Logos', icon: 'grid', of: [['imgs', 'Logos', 'imgs']], start: { k: 'logos', imgs: [] } },
  imgbox: { name: 'Picture with text', icon: 'image', of: [['imgs', 'Pictures', 'imgs'], DOC()], start: { k: 'imgbox', imgs: [], b: [] } },
  card: { name: 'Card', icon: 'page', of: [TITLE, DOC(), img], start: { k: 'card', title: 'Card title', b: [{ t: 'p', h: 'A short explanation.' }] } },
  rows: { name: 'Numbered rows', icon: 'menu', of: [['items', 'Rows', 'list', { of: [['t', 'Title', 'line'], DOC(), ['href', 'Opens (optional)', 'link']], start: { t: 'Title', href: '', b: [{ t: 'p', h: 'A short explanation.' }] }, name: (x) => words(x.t) }]], start: { k: 'rows', items: [1, 2, 3].map((n) => ({ t: `Step ${n}`, href: '', b: [{ t: 'p', h: 'A short explanation.' }] })) } },
  faq: { name: 'Questions & answers', icon: 'search', of: [['items', 'Questions', 'list', { of: [['q', 'Question', 'line'], ['a', 'Answer', 'doc']], start: { q: 'A question?', a: [{ t: 'p', h: 'The answer.' }] }, name: (x) => words(x.q) }]], start: { k: 'faq', items: [{ q: 'A question?', a: [{ t: 'p', h: 'The answer.' }] }] } },
  objections: { name: 'Doubts & answers', icon: 'search', of: [TITLE, ['items', 'Doubts', 'list', { of: [['q', 'Doubt', 'line'], ['a', 'Answer', 'doc']], start: { q: 'A doubt', a: [{ t: 'p', h: 'The answer.' }] }, name: (x) => words(x.q) }]] },
  table: { name: 'Table', icon: 'grid', of: [['', 'Table', 'table']], start: { k: 'table', head: ['Heading', 'Heading'], rows: [['Text', 'Text'], ['Text', 'Text']] } },
  quotes: { name: 'What clients say', icon: 'pen', of: [['items', 'Reviews', 'list', { of: [['text', 'Review', 'text'], ['name', 'Name', 'line'], ['co', 'Company (optional)', 'line']], start: { text: 'What the client says.', name: 'Name, company' }, name: (x) => words(x.name) }]], start: { k: 'quotes', items: [{ text: 'What the client says.', name: 'Name, company' }] } },
  cta: { name: 'Call to action', icon: 'cursor', of: [EYE, TITLE, DOC(), ['links', 'Buttons', 'list', LINKS]], start: { k: 'cta', title: 'Ready to grow?', b: [{ t: 'p', h: 'Tell us about your business.' }], links: [{ t: 'a', h: 'Contact Us', href: '/contact/' }] } },
  about: { name: 'About block', icon: 'page', of: [TITLE, DOC(), ['list', 'Points', 'lines'], ['links', 'Buttons', 'list', LINKS], ['imgs', 'Pictures', 'imgs']] },
  takeaways: { name: 'Key points', icon: 'check', of: [TITLE, DOC()], start: { k: 'takeaways', title: 'Key takeaways', b: [{ t: 'ul', items: ['First point', 'Second point'] }] } },
  slides: { name: 'Slides', icon: 'image', of: [TITLE, DOC('intro', 'Text before the slides'), ['items', 'Slides', 'list', { of: [img, DOC()], start: { img: { u: '/v2/curious.webp', w: 1600, h: 900, alt: '' }, b: [{ t: 'h', l: 3, h: 'Slide title' }, { t: 'p', h: 'Slide text.' }] }, name: (x) => words(x.b?.[0]?.h ?? 'Slide') }]] },
  cities: { name: 'City links', icon: 'globe', of: [['items', 'Cities', 'list', { of: [['h', 'Text', 'line'], ['href', 'Opens', 'link'], ['k', 'Kind', 'str']], start: { k: 'a', h: 'City', href: '/contact/' }, name: (x) => words(x.h) }]] },
  form: { name: 'Enquiry form', icon: 'menu', of: [['fields', 'Fields', 'list', { of: [['label', 'Name of the field', 'str'], ['ty', 'Kind', 'select', { options: [['text', 'Text'], ['email', 'Email'], ['tel', 'Phone'], ['number', 'Number'], ['textarea', 'Long text'], ['select', 'Choice']] }], ['req', 'Must be filled in', 'bool'], ['opts', 'Choices (the first one is the hint)', 'strs', { when: (x) => x.ty === 'select' }]], start: { ty: 'text', label: 'New field', req: false }, name: (x) => words(x.label) }], ['submit', 'Text on the button', 'line']], start: { k: 'form', fields: [{ ty: 'text', label: 'Your Name', req: true }, { ty: 'email', label: 'Your Email', req: true }, { ty: 'tel', label: 'Contact Number', req: true }, { ty: 'textarea', label: 'Tell Us About Your Project', req: true }], submit: 'Submit' } },
  info: { name: 'Contact details', icon: 'phone', of: [['items', 'Details', 'list', { of: [['t', 'Title', 'line'], DOC()], start: { t: 'Title', b: [{ t: 'p', h: 'Text' }] }, name: (x) => words(x.t) }]] },
  map: { name: 'Google map', icon: 'globe', of: [] },
  postgrid: { name: 'Blog posts', icon: 'pen', of: [['', '', 'note', { text: 'This list looks after itself: new posts appear at the top. Edit the posts under Blog posts.' }]] },
  trusted: { name: 'Trust figures', icon: 'check', of: [DOC(), ['imgs', 'Pictures', 'imgs']] },
  raw: { name: 'Landing page', icon: 'page', of: [['b', 'Everything on this page, from top to bottom', 'atoms']] },
};
/** ready-made sections for "Add a section" */
const H = (title, b = []) => ({ k: 'head', title, l: 2, b }), txt = (h) => ({ t: 'p', h }), s = (k) => structuredClone(BLOCKS[k].start);
export const PRESETS = [
  ['Text', 'A heading with text', () => [H('New heading'), s('text')]],
  ['Text with a picture', 'Text on one side, a picture on the other', () => [H('New heading'), { k: 'imgbox', imgs: [{ u: '/v2/curious.webp', w: 1600, h: 900, alt: '' }], b: [] }, s('text')]],
  ['Cards', 'Three or more cards next to each other', () => [H('New heading'), ...[1, 2, 3].map((n) => ({ k: 'card', title: `Card ${n}`, b: [txt('A short explanation.')] }))]],
  ['Points', 'A heading with a list of points', () => [H('New heading'), s('list')]],
  ['Steps', 'Numbered rows, one below the other', () => [H('How it works'), s('rows')]],
  ['Questions & answers', 'Google can show these in the results', () => [H('Frequently asked questions'), s('faq')]],
  ['Table', 'Compare things in rows and columns', () => [H('New heading'), s('table')]],
  ['What clients say', 'Reviews with names', () => [H('What clients say'), s('quotes')]],
  ['Pictures', 'A gallery', () => [H('New heading'), s('gallery')]],
  ['Call to action', 'A closing message with a button', () => [s('cta')]],
  ['Enquiry form', 'A form visitors can fill in', () => [H('Make an enquiry'), s('form')]],
];
export const blockTitle = (b) => words(b.title || b.h || b.b?.find((x) => x.h)?.h || b.items?.[0]?.t || (typeof b.items?.[0] === 'string' ? b.items[0] : b.items?.[0]?.q) || '');
export const sectionName = (sec) => {
  const b = sec.filter((x) => x.k !== 'off'), main = ['raw', 'form', 'faq', 'objections', 'table', 'quotes', 'slides', 'rows', 'cities', 'cta', 'about', 'takeaways', 'logos', 'gallery', 'postgrid', 'card', 'imgbox', 'img', 'list'].find((k) => b.some((x) => x.k === k)) ?? b[0]?.k;
  const n = main === 'card' ? 'Cards' : main === 'img' || main === 'imgbox' ? 'Text with a picture' : BLOCKS[main]?.name ?? 'Section';
  return { icon: BLOCKS[main]?.icon ?? 'page', name: n, title: short(b.map(blockTitle).find(Boolean) ?? '', 70) };
};

/* ---------- home page ---------- */
const start = (u, w, h) => ({ u, w, h, alt: '' });
export const HOME_PARTS = {
  hero: { name: 'Hero slider', icon: 'image', of: [['title', 'Main title (H1)', 'text'], ['slides', 'Slides', 'list', { of: [['t', 'Text of the slide', 'line'], ['img', 'Person (cut out, no background)', 'img', { tip: 'A PNG or WebP with a transparent background looks best.' }], ['a', 'Floating icon 1', 'img', { optional: true }], ['b', 'Floating icon 2', 'img', { optional: true }]], start: { t: 'New slide', img: start('/v2/c/ecb66f5384.webp', 617, 883), a: start('/v2/i/star-sky-c.webp', 360, 360), b: start('/v2/i/chart-violet-c.webp', 360, 360) }, name: (x) => words(x.t), pic: (x) => x.img?.u, min: 1, max: 8, add: 'Add a slide' }]] },
  badges: { name: 'Partner badges', icon: 'check', of: [['', 'Badges', 'imgs']] },
  trust: { name: 'Trust figures', icon: 'check', of: [['small', 'Small line', 'line'], ['big', 'Big figure', 'line'], ['rating', 'Rating', 'line'], ['traffic', 'Traffic title', 'line'], ['number', 'Traffic figure', 'line'], ['label', 'Traffic line', 'line'], ['photo', 'Person in the middle', 'img'], ['faces', 'Small round pictures', 'imgs']] },
  burn: { name: 'Burn your competition', icon: 'pen', of: [['eyebrow', 'Small line above', 'line'], ['title', 'Heading', 'text'], ['text', 'Text', 'text'], ['points', 'Points', 'lines', { add: 'Add a point' }], ['img1', 'Large picture', 'img'], ['img2', 'Small picture', 'img'], ['badge', 'Figure on the badge', 'str'], ['badgeText', 'Word on the badge', 'str']] },
  exp: { name: 'Our expertise', icon: 'grid', of: [['title', 'Heading', 'line'], ['items', 'Cards', 'list', { of: [['title', 'Title', 'line'], ['text', 'Text', 'text'], ['href', 'Opens', 'link'], img], start: { title: 'New service', text: 'A short explanation.', href: '/services-cmc/', img: start('/v2/s/a29da56619.webp', 1200, 800) }, name: (x) => words(x.title), pic: (x) => x.img?.u, min: 2, add: 'Add a card' }]] },
  wins: { name: 'Our achievements', icon: 'check', of: [['title', 'Heading', 'line'], ['text', 'Paragraphs', 'lines', { add: 'Add a paragraph' }], ['imgs', 'Pictures (they change one by one)', 'imgs']] },
  cases: { name: 'Case studies', icon: 'page', of: [['title', 'Heading', 'line'], ['items', 'Case studies', 'list', { of: [['name', 'Client', 'line'], ['text', 'Result', 'text'], img], start: { name: 'New client', text: 'What was achieved.', img: start('/v2/s/53828222b7.webp', 1200, 800) }, name: (x) => words(x.name), pic: (x) => x.img?.u, min: 1, add: 'Add a case study' }]] },
  quotes: { name: 'What clients say', icon: 'pen', of: [['title', 'Heading', 'line'], ...BLOCKS.quotes.of] },
  logos: { name: 'Client logos', icon: 'grid', of: [['title', 'Heading', 'line'], ['imgs', 'Logos', 'imgs']] },
  news: { name: 'Latest blog posts', icon: 'pen', of: [['title', 'Heading', 'line'], ['slugs', 'Which posts', 'posts', { max: 3 }]] },
};

/* ---------- menu, footer, pop-ups ---------- */
const MENU = { of: [['t', 'Text', 'str'], ['h', 'Opens', 'link'], ['sub', 'Opens the list of services', 'bool']], start: { t: 'New link', h: '/' }, name: (x) => x.t, add: 'Add a link' };
export const SITE_PARTS = [
  ['menu', 'Top menu', 'menu', [['nav', 'Links in the menu', 'list', MENU], ['services', 'Services list', 'list', { of: [['t', 'Text', 'str'], ['h', 'Opens', 'link'], ['a', 'Icon', 'select', { options: [['web', 'Code'], ['branding', 'Light bulb'], ['seo', 'Magnifier'], ['performance', 'Rising line'], ['social', 'Heart'], ['paid', 'Megaphone'], ['funnel', 'Layers']] }]], start: { t: 'New service', h: '/services-cmc/', a: 'web' }, name: (x) => x.t, add: 'Add a service' }]]],
  ['contact', 'Phone, WhatsApp & email', 'phone', [['footer.phone', 'Phone numbers, as shown in the footer', 'str'], ['footer.phoneLink', 'Number that is dialled', 'str', { tip: 'Starts with tel: and has no spaces, like tel:+919678398869' }], ['whatsapp', 'WhatsApp link', 'str'], ['talk', 'Text on the floating WhatsApp button', 'str'], ['formEmails', 'Enquiries go to', 'strs', { add: 'Add an email address' }], ['', '', 'note', { text: 'The Contact page and the details for Google have their own text:', links: [['Contact page', 'page/contact'], ['Details for Google', 'seo/business']] }]]],
  ['footer', 'Footer', 'page', [['footer.title', 'Heading', 'text'], ['footer.address', 'Address', 'text'], ['footer.socialTitle', 'Title: social links', 'str'], ['footer.social', 'Social links', 'pairs'], ['footer.companyTitle', 'Title: company links', 'str'], ['footer.company', 'Company links', 'pairs'], ['footer.servicesTitle', 'Title: service links', 'str'], ['footer.services', 'Service links', 'pairs'], ['footer.copyright', 'Copyright line', 'str']]],
  ['popup', 'Enquiry pop-up', 'cursor', [['popup.title', 'Title', 'line'], ['popup.text', 'Text', 'text'], ['popup.button', 'Text on the button', 'str']]],
  ['wait', '“Wait!” pop-up', 'clock', [['wait.title', 'Title', 'line'], ['wait.text', 'Text', 'text'], ['wait.button', 'Text on the button', 'str'], ['', '', 'note', { text: 'It opens when someone on a computer moves to close the page.' }]]],
  ['other', 'Blog archives & missing pages', 'search', [['archive.category', 'Line on category and tag pages', 'area', { tip: '{name} becomes the name of the category or tag' }], ['archive.month', 'Line on month pages', 'area', { tip: '{name} becomes the month' }], ['lost.title', 'Page not found: title', 'line'], ['lost.text', 'Page not found: text', 'line']]],
];
export const BUSINESS = [
  ['telephone', 'Phone', 'str'], ['email', 'Email addresses', 'strs', { add: 'Add an email address' }], ['priceRange', 'Price range', 'str'],
  ['address.streetAddress', 'Street', 'str'], ['address.addressLocality', 'City', 'str'], ['address.addressRegion', 'State', 'str'], ['address.postalCode', 'PIN code', 'str'], ['address.addressCountry', 'Country code', 'str'],
  ['geo.latitude', 'Latitude', 'num'], ['geo.longitude', 'Longitude', 'num'],
  ['openingHoursSpecification', 'Opening hours', 'list', { of: [['dayOfWeek', 'Days', 'days'], ['opens', 'Opens', 'time'], ['closes', 'Closes', 'time']], start: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Sunday'], opens: '10:00', closes: '14:00' }, name: (x) => `${x.dayOfWeek.map((d) => d.slice(0, 3)).join(', ')} · ${x.opens}–${x.closes}`, add: 'Add other hours' }],
  ['areaServed', 'Areas you serve', 'list', { of: [['name', 'Name', 'str'], ['@type', 'Kind', 'select', { options: [['City', 'City'], ['State', 'State'], ['Country', 'Country']] }]], start: { '@type': 'City', name: 'New city' }, name: (x) => x.name, add: 'Add an area' }],
  ['services', 'Services', 'strs', { add: 'Add a service' }], ['sameAs', 'Your profiles (social media, Google Maps, directories)', 'strs', { add: 'Add a profile link' }],
];
