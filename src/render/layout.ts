import type { Category } from '../types';
import { escapeHtml } from '../utils/validate';
import { organizationJsonLd, siteMeta } from './seo';

export function renderLayout(opts: {
  head: string;
  categories: Category[];
  settings: Record<string, string>;
  body: string;
  activeNav?: string;
  canonical?: string;
  extraJsonLd?: string[];
}) {
  const siteName = opts.settings.site_name || 'Online Update STM';
  const siteTagline = opts.settings.site_tagline || 'Sarkari Result, Government Jobs & Education Updates';
  const logo = opts.settings.site_logo || '';
  const nav = opts.categories
    .map(
      (c) =>
        `<a href="/category/${escapeHtml(c.slug)}" class="nav-item ${
          opts.activeNav === c.slug ? 'active' : ''
        }">${escapeHtml(c.name)}</a>`
    )
    .join('');
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
${siteMeta({ title: opts.settings.site_name || 'Home', canonical: opts.canonical })}
${opts.head}
<script type="application/ld+json">${organizationJsonLd()}</script>
${(opts.extraJsonLd || []).map((j) => `<script type="application/ld+json">${j}</script>`).join('')}
<link rel="stylesheet" href="/assets/css/site.css" />
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 fill=%22%231e4fa0%22/><text x=%2250%22 y=%2265%22 font-size=%2255%22 fill=%22white%22 text-anchor=%22middle%22 font-family=%22Arial%22>O</text></svg>" />
</head>
<body>
<div class="topbar">
  <div class="container topbar-inner">
    <span>Welcome to ${escapeHtml(siteName)}</span>
    <span>${escapeHtml(siteTagline)}</span>
  </div>
</div>
<header class="site-header">
  <div class="container header-inner">
    <a href="/" class="logo">
      ${logo ? `<img src="${escapeHtml(logo)}" alt="${escapeHtml(siteName)}" />` : `<div class="logo-mark">O</div>`}
      <div class="logo-text">
        <h1>${escapeHtml(siteName)}</h1>
        <span>${escapeHtml(siteTagline)}</span>
      </div>
    </a>
    <form class="search" action="/search" method="GET" role="search">
      <input type="search" name="q" placeholder="Search jobs, results, admit card..." required />
      <button type="submit">Search</button>
    </form>
    <div class="social">
      ${opts.settings.facebook_url ? `<a href="${escapeHtml(opts.settings.facebook_url)}" target="_blank" rel="noopener">FB</a>` : ''}
      ${opts.settings.twitter_url ? `<a href="${escapeHtml(opts.settings.twitter_url)}" target="_blank" rel="noopener">X</a>` : ''}
      ${opts.settings.telegram_url ? `<a href="${escapeHtml(opts.settings.telegram_url)}" target="_blank" rel="noopener">TG</a>` : ''}
    </div>
  </div>
</header>
<nav class="main-nav">
  <div class="container nav-inner">
    <a href="/" class="nav-item">Home</a>
    ${nav}
  </div>
</nav>
<main class="container page-wrap">
  <div class="main-col">${opts.body}</div>
  <aside class="sidebar">
    <div class="side-box">
      <h3>About Online Update STM</h3>
      <p>${escapeHtml(opts.settings.site_description || 'Latest Government Jobs, Results, Admit Card, Answer Key, Admission, Scholarship, Syllabus & University Updates.')}</p>
    </div>
    <div class="side-box">
      <h3>Follow Us</h3>
      <div class="side-social">
        ${opts.settings.facebook_url ? `<a href="${escapeHtml(opts.settings.facebook_url)}" target="_blank" rel="noopener" class="soc fb">Facebook</a>` : ''}
        ${opts.settings.telegram_url ? `<a href="${escapeHtml(opts.settings.telegram_url)}" target="_blank" rel="noopener" class="soc tg">Telegram</a>` : ''}
        ${opts.settings.whatsapp_url ? `<a href="${escapeHtml(opts.settings.whatsapp_url)}" target="_blank" rel="noopener" class="soc wa">WhatsApp</a>` : ''}
        ${opts.settings.youtube_url ? `<a href="${escapeHtml(opts.settings.youtube_url)}" target="_blank" rel="noopener" class="soc yt">YouTube</a>` : ''}
      </div>
    </div>
    <div class="side-box">
      <h3>Important Links</h3>
      <ul class="side-links">
        <li><a href="/category/latest-jobs">Latest Jobs</a></li>
        <li><a href="/category/results">Results</a></li>
        <li><a href="/category/admit-card">Admit Card</a></li>
        <li><a href="/category/answer-key">Answer Key</a></li>
        <li><a href="/category/admission">Admission</a></li>
        <li><a href="/about">About Us</a></li>
        <li><a href="/contact">Contact Us</a></li>
        <li><a href="/privacy-policy">Privacy Policy</a></li>
        <li><a href="/disclaimer">Disclaimer</a></li>
      </ul>
    </div>
  </aside>
</main>
<footer class="site-footer">
  <div class="container footer-grid">
    <div>
      <h4>${escapeHtml(siteName)}</h4>
      <p>${escapeHtml(opts.settings.footer_text || '')}</p>
    </div>
    <div>
      <h4>Quick Links</h4>
      <ul>
        <li><a href="/category/latest-jobs">Latest Jobs</a></li>
        <li><a href="/category/results">Results</a></li>
        <li><a href="/category/admit-card">Admit Card</a></li>
        <li><a href="/category/answer-key">Answer Key</a></li>
      </ul>
    </div>
    <div>
      <h4>Information</h4>
      <ul>
        <li><a href="/about">About Us</a></li>
        <li><a href="/contact">Contact Us</a></li>
        <li><a href="/privacy-policy">Privacy Policy</a></li>
        <li><a href="/disclaimer">Disclaimer</a></li>
        <li><a href="/terms">Terms &amp; Conditions</a></li>
      </ul>
    </div>
    <div>
      <h4>Contact</h4>
      <p>${escapeHtml(opts.settings.contact_email || '')}</p>
    </div>
  </div>
  <div class="footer-bottom">
    <div class="container">
      &copy; ${year} ${escapeHtml(siteName)}. All Rights Reserved.
      <span style="float:right"><a href="/admin/" style="color:#cbd5f5">Admin</a></span>
    </div>
  </div>
</footer>
</body>
</html>`;
}

export function cardHtml(p: {
  slug: string;
  title: string;
  category_name?: string | null;
  published_at?: string | null;
  short_description?: string | null;
  featured_image?: string | null;
}) {
  const date = (p.published_at || '').slice(0, 10);
  return `
  <article class="card">
    ${p.featured_image ? `<a href="/post/${escapeHtml(p.slug)}" class="card-img"><img loading="lazy" src="${escapeHtml(p.featured_image)}" alt="${escapeHtml(p.title)}" /></a>` : ''}
    <div class="card-body">
      <div class="card-meta">
        <span class="badge">${escapeHtml(p.category_name || 'Update')}</span>
        <span class="date">${escapeHtml(date)}</span>
      </div>
      <h3><a href="/post/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a></h3>
      ${p.short_description ? `<p>${escapeHtml(p.short_description)}</p>` : ''}
      <a class="read-more" href="/post/${escapeHtml(p.slug)}">Read More →</a>
    </div>
  </article>`;
}
