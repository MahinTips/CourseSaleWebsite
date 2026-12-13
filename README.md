# Multi-Tenant WebCMS SaaS (Online Course Sales & Coaching Center)

Built with **Firebase (Spark Plan)** + **GitHub** + **Cloudflare (Pages + Worker + Custom Domains)** + **Cloudinary (Image Compression + JSON Data Backup)**.

## Key Features
- **2 Specialized Presets**:
  1. `course` — অনলাইন কোর্স সেল (Zoom / Google Meet Live & Recorded Course Sales)
  2. `coaching` — কোচিং সেন্টার (Coaching Center & Live Admission Care)
- **Strict Portal Access Control**:
  - Super Admin Login: `domain/mahinerp`
  - Client Admin Login: `domain/weberp`
  - Other login paths (`/login`, `/admin`, `/signin`, `/wp-admin`, etc.) show **403 Access Denied**.
- **Hybrid Firebase Architecture**:
  - Run clients on your **Shared Primary Firebase (Spark)** OR assign a client's **Dedicated Firebase Project** from Super Admin Panel (with Connection Test + 1-Click Clone/Migration).
- **100+ Custom Pages & Per-Page Super SEO**:
  - Scalable lightweight `page_index` + unlimited custom pages.
  - Every page has its own **Browser Title**, **Custom Favicon**, **Meta Description**, **Keywords**, **Canonical URL**, **OpenGraph**, **Robots**, and **Schema.org JSON-LD**.
- **Online Form Builder & Submissions**:
  - Custom dynamic forms with Cloudinary photo upload, tracking ID receipt printing, status tracking, and Excel (`.xlsx`) export.
- **Cloudinary Image & Data Backup**:
  - Auto WebP browser compression before upload + 1-click JSON data backup to Cloudinary Raw Storage.

## Quick Setup
1. Copy `.env.example` to `.env.local` and fill in your Primary Firebase Spark config + `VITE_SUPER_ADMIN_EMAIL`.
2. Deploy `firestore.rules` to your Firebase project(s).
3. Run locally:
   ```bash
   npm install
   npm run dev
   ```
4. Push to **GitHub** and connect to **Cloudflare Pages** (Build command: `npm run build`, Output directory: `dist`).
5. Add client custom domains in Cloudflare Pages (or route via `cloudflare-worker/worker.js`) and map them in Super Admin (`/mahinerp`).
