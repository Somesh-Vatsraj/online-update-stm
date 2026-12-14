import type { Category, Post } from '../types';
import { escapeHtml } from '../utils/validate';
import { cardHtml, renderLayout } from './layout';

export function renderSearch(opts: {
  categories: Category[];
  settings: Record<string, string>;
  q: string;
  posts: Post[];
  page: number;
  totalPages: number;
  total: number;
}) {
  const cards = opts.posts.map(cardHtml).join('');
  const prev = opts.page > 1
    ? `<a class="page-link" href="/search?q=${encodeURIComponent(opts.q)}&page=${opts.page - 1}">← Prev</a>`
    : '';
  const next = opts.page < opts.totalPages
    ? `<a class="page-link" href="/search?q=${encodeURIComponent(opts.q)}&page=${opts.page + 1}">Next →</a>`
    : '';
  const body = `
    <h1 class="page-title">Search results for “${escapeHtml(opts.q)}”</h1>
    <p class="page-desc">${opts.total} result(s) found.</p>
    <div class="grid">${cards || '<p>No posts matched your search.</p>'}</div>
    <div class="pagination">${prev} <span>Page ${opts.page} of ${opts.totalPages}</span> ${next}</div>
  `;
  return renderLayout({
    head: '',
    categories: opts.categories,
    settings: opts.settings,
    body,
    canonical: `https://onlineupdatestm.com/search?q=${encodeURIComponent(opts.q)}`
  });
}
