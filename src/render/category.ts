import type { Category, Post } from '../types';
import { escapeHtml } from '../utils/validate';
import { cardHtml, renderLayout } from './layout';

export function renderCategory(opts: {
  categories: Category[];
  settings: Record<string, string>;
  category: { id: number; name: string; slug: string; description?: string | null };
  posts: Post[];
  page: number;
  totalPages: number;
}) {
  const cards = opts.posts.map(cardHtml).join('');
  const prev = opts.page > 1
    ? `<a class="page-link" href="/category/${escapeHtml(opts.category.slug)}?page=${opts.page - 1}">← Prev</a>`
    : '';
  const next = opts.page < opts.totalPages
    ? `<a class="page-link" href="/category/${escapeHtml(opts.category.slug)}?page=${opts.page + 1}">Next →</a>`
    : '';
  const body = `
    <nav class="breadcrumbs"><a href="/">Home</a> / <span>${escapeHtml(opts.category.name)}</span></nav>
    <h1 class="page-title">${escapeHtml(opts.category.name)}</h1>
    ${opts.category.description ? `<p class="page-desc">${escapeHtml(opts.category.description)}</p>` : ''}
    <div class="grid">${cards || '<p>No posts in this category yet.</p>'}</div>
    <div class="pagination">${prev} <span>Page ${opts.page} of ${opts.totalPages}</span> ${next}</div>
  `;
  return renderLayout({
    head: '',
    categories: opts.categories,
    settings: opts.settings,
    body,
    activeNav: opts.category.slug,
    canonical: `https://onlineupdatestm.com/category/${opts.category.slug}`
  });
}
