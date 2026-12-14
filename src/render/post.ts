import type { Category, ImportantLink, Post } from '../types';
import { escapeHtml } from '../utils/validate';
import { renderLayout } from './layout';
import { articleJsonLd, breadcrumbJsonLd } from './seo';

export function renderPost(opts: {
  categories: Category[];
  settings: Record<string, string>;
  post: Post;
  links: ImportantLink[];
  related: Post[];
}) {
  const p = opts.post;
  const date = (p.published_at || p.created_at || '').slice(0, 10);
  const updated = (p.updated_at || '').slice(0, 10);
  const sections: string[] = [];

  if (p.important_dates) sections.push(`<h2>Important Dates</h2><div class="rich">${p.important_dates}</div>`);
  if (p.application_start_date || p.last_date) {
    sections.push(`<h2>Application Dates</h2><table class="info-table">
      <tr><th>Application Begin</th><td>${escapeHtml(p.application_start_date || '-')}</td></tr>
      <tr><th>Last Date</th><td>${escapeHtml(p.last_date || '-')}</td></tr>
    </table>`);
  }
  if (p.fee_details) sections.push(`<h2>Application Fee</h2><div class="rich">${p.fee_details}</div>`);
  if (p.age_limit) sections.push(`<h2>Age Limit</h2><div class="rich">${p.age_limit}</div>`);
  if (p.total_vacancies) sections.push(`<h2>Total Vacancies</h2><div class="rich">${p.total_vacancies}</div>`);
  if (p.qualification) sections.push(`<h2>Eligibility</h2><div class="rich">${p.qualification}</div>`);
  if (p.selection_process) sections.push(`<h2>Selection Process</h2><div class="rich">${p.selection_process}</div>`);
  if (p.salary_details) sections.push(`<h2>Salary Details</h2><div class="rich">${p.salary_details}</div>`);
  if (p.full_content) sections.push(`<h2>How to Apply / Details</h2><div class="rich">${p.full_content}</div>`);

  const links = opts.links.length
    ? `<h2>Important Links</h2><table class="links-table">
        ${opts.links
          .map(
            (l) =>
              `<tr><td>${escapeHtml(l.title)}</td><td><a class="btn" href="${escapeHtml(l.url)}" ${
                l.open_new_tab ? 'target="_blank" rel="noopener"' : ''
              }>Click Here</a></td></tr>`
          )
          .join('')}
      </table>`
    : '';

  const related = opts.related.length
    ? `<h2>Related Posts</h2><ul class="related-list">${opts.related
        .map((r) => `<li><a href="/post/${escapeHtml(r.slug)}">${escapeHtml(r.title)}</a></li>`)
        .join('')}</ul>`
    : '';

  const body = `
    <nav class="breadcrumbs"><a href="/">Home</a> / <a href="/category/${escapeHtml(p.category_slug || '')}">${escapeHtml(p.category_name || '')}</a> / <span>${escapeHtml(p.title)}</span></nav>
    <article class="post">
      <h1 class="post-title">${escapeHtml(p.title)}</h1>
      <div class="post-meta">Published: ${escapeHtml(date)} ${updated && updated !== date ? `· Updated: ${escapeHtml(updated)}` : ''}</div>
      ${p.featured_image ? `<img class="post-hero" src="${escapeHtml(p.featured_image)}" alt="${escapeHtml(p.title)}" />` : ''}
      ${p.short_description ? `<p class="post-desc">${escapeHtml(p.short_description)}</p>` : ''}
      ${sections.join('')}
      ${links}
      ${related}
    </article>
  `;

  return renderLayout({
    head: '',
    categories: opts.categories,
    settings: opts.settings,
    body,
    activeNav: p.category_slug || undefined,
    canonical: `https://onlineupdatestm.com/post/${p.slug}`,
    extraJsonLd: [
      breadcrumbJsonLd([
        { name: 'Home', url: 'https://onlineupdatestm.com/' },
        { name: p.category_name || 'Category', url: `https://onlineupdatestm.com/category/${p.category_slug || ''}` },
        { name: p.title, url: `https://onlineupdatestm.com/post/${p.slug}` }
      ]),
      articleJsonLd({
        title: p.title,
        description: p.short_description || '',
        image: p.featured_image || undefined,
        url: `https://onlineupdatestm.com/post/${p.slug}`,
        datePublished: p.published_at || undefined,
        dateModified: p.updated_at || undefined
      })
    ]
  });
}
