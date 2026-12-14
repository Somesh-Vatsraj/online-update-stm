# Online Update STM – Dynamic Government Jobs & Education Portal

Fully dynamic Sarkari Result / Government Jobs / Education portal built on **Cloudflare Workers + D1 + ImageKit + Hono**.

## Features

- Server-rendered public pages (SEO friendly)
- Admin-only dashboard with session auth (PBKDF2 + HttpOnly cookie)
- Full post CRUD with all government-job fields
- Category CRUD, Important Links CRUD, Media library
- ImageKit direct uploads via Worker-signed auth
- Search, sitemap, robots.txt, JSON-LD structured data
- Scheduled posts via Cron Trigger
- Responsive blue/white design matching reference screenshots

## 1. Prerequisites

- Cloudflare account + `wrangler` (`npm i -g wrangler`)
- ImageKit account (get public key, private key, URL endpoint)
- Node 20+

## 2. Project Setup

```bash
git clone <repo> online-update-stm
cd online-update-stm
npm install
