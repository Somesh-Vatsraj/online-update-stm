import type { Category, Post } from '../types';
import { escapeHtml } from '../utils/validate';
import { cardHtml, renderLayout } from './layout';

export function renderHome(opts: {
  categories: Category[];
  settings: Record<string, string>;
  latestPosts: Post[];
  breakingPosts: Post[];
}) {
  const breaking = opts.breakingPosts.length
    ? `<div class="breaking-bar"><strong>Breaking:</strong> ${opts.breakingPosts
        .map((p) => `<a href="/post/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a>`)
        .join(' · ')}</div>`
    : '';
  const cards = opts.latestPosts.map(cardHtml).join('');
  const body = `
    ${breaking}
    <section class="section">
      <h2 class="section-title">Latest Updates</h2>
      <div class="grid">${cards || '<p>No posts yet.</p>'}</div>
    </section>
    <section class="section">
      <h2 class="section-title">Browse Categories</h2>
      <div class="cat-grid">
        ${opts.categories
          .map(
            (c) =>
              `<a class="cat-card" href="/category/${escapeHtml(c.slug)}"><strong>${escapeHtml(c.name)}</strong><span>View →</span></a>`
          )
          .join('')}
      </div>
    </section>
  `;
  return renderLayout({
    head: '',
    categories: opts.categories,
    settings: opts.settings,
    body,
    canonical: 'https://onlineupdatestm.com/'
  });
}
