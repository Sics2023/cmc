/**
 * Two-tone headings: the closing words of a heading take the accent colour ("Services We <em>Offer</em>").
 * Only the colour changes; the words and their order stay exactly as written.
 * Headings that already carry markup are left alone.
 */
export function tone(html = ''): string {
  if (!html || /[<>]/.test(html)) return html;
  const words = html.trim().split(/\s+/);
  if (words.length < 2) return html;
  // prefer a natural break: after a comma, dash, colon or question mark in the second half
  let cut = -1;
  for (let i = Math.floor(words.length / 2); i < words.length - 1; i++) if (/[,—–:?!-]$/.test(words[i]) || /^[—–-]$/.test(words[i + 1])) { cut = i + 1; break; }
  if (cut < 0) cut = words.length - Math.max(1, Math.round(words.length * 0.34));
  return `${words.slice(0, cut).join(' ')} <span class="tone">${words.slice(cut).join(' ')}</span>`;
}
