import { escapeHtml } from '../utils/validate';

export function siteMeta(opts: {
  title: string;
  description?: string;
  canonical?: string;
  image?: string;
  type?: string;
}) {
  const title = opts.title ? `${opts.title} | Online Update STM` : 'Online Update STM';
  const desc = opts.description || 'Latest Sarkari Result, Government Jobs, Admit Card, Answer Key, Admission, Scholarship, Syllabus & University Updates.';
  return `
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}" />
  ${opts.canonical ? `<link rel="canonical" href="${escapeHtml(opts.canonical)}" />` : ''}
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(desc)}" />
  <meta property="og:type" content="${escapeHtml(opts.type || 'website')}" />
  ${opts.canonical ? `<meta property="og:url" content="${escapeHtml(opts.canonical)}" />` : ''}
  ${opts.image ? `<meta property="og:image" content="${escapeHtml(opts.image)}" />` : ''}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(desc)}" />
  `;
}

export function organizationJsonLd() {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Online Update STM',
    url: 'https://onlineupdatestm.com'
  });
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: it.url
    }))
  });
}

export function articleJsonLd(opts: {
  title: string;
  description?: string;
  image?: string;
  url: string;
  datePublished?: string;
  dateModified?: string;
}) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.title,
    description: opts.description,
    image: opts.image,
    url: opts.url,
    datePublished: opts.datePublished,
    dateModified: opts.dateModified,
    publisher: { '@type': 'Organization', name: 'Online Update STM' }
  });
}
