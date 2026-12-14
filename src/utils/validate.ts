export function escapeHtml(s: string | null | undefined): string {
  if (!s) return '';
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Very lightweight allowlist sanitizer for rich content.
// Allows common tags/attrs; strips scripts, on* attrs, javascript: urls.
export function sanitizeHtml(input: string): string {
  if (!input) return '';
  const allowedTags = new Set([
    'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'a', 'img',
    'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'span', 'div'
  ]);
  const allowedAttrs = new Set(['href', 'src', 'alt', 'title', 'target', 'rel', 'class', 'style']);
  // Remove script/style blocks first
  let html = input.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '');
  // Remove event attributes
  html = html.replace(/\son\w+\s*=\s*"[^"]*"/gi, '');
  html = html.replace(/\son\w+\s*=\s*'[^']*'/gi, '');
  html = html.replace(/\son\w+\s*=\s*[^\s>]+/gi, '');
  // Remove javascript: URLs
  html = html.replace(/javascript\s*:/gi, '');
  // Sanitize tag by tag
  html = html.replace(/<(\/?)([a-zA-Z0-9]+)([^>]*)>/g, (m, closing, tag, attrs) => {
    const t = String(tag).toLowerCase();
    if (!allowedTags.has(t)) return '';
    if (closing) return `</${t}>`;
    let newAttrs = '';
    const attrRe = /([a-zA-Z_:][\w:.-]*)\s*=\s*"([^"]*)"/g;
    let match: RegExpExecArray | null;
    while ((match = attrRe.exec(attrs)) !== null) {
      const name = match[1].toLowerCase();
      if (!allowedAttrs.has(name)) continue;
      const val = match[2];
      if ((name === 'href' || name === 'src') && /^\s*(javascript|data):/i.test(val)) continue;
      newAttrs += ` ${name}="${val.replace(/"/g, '&quot;')}"`;
    }
    return `<${t}${newAttrs}>`;
  });
  return html;
}

export function parsePositiveInt(v: string | undefined, def: number, max = 1000): number {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 1) return def;
  return Math.min(Math.floor(n), max);
}

export function isEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

export function nowIso(): string {
  return new Date().toISOString().replace('T', ' ').replace(/\..+/, '');
}
