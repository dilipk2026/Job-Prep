# Production Deployment, Hosting & Launch Guide

## Current Deployment Architecture (₹0 / $0 Free Tier)

```mermaid
flowchart LR
  User["Student Browser (Desktop / Android / iOS)"] -->|HTTPS| GHP["GitHub Pages CDN (Static PWA)"]
  GHP --> Shell["index.html + admin.html + exams/*.html + sw.js (v53)"]
  User -->|Local Offline| Store["localStorage (v8) + IndexedDB (jobPrepDocsDB)"]
  User -->|Optional Sync| GAS["Google Apps Script (Code.gs v8)"]
  GAS --> Sheets["Google Sheets (8 Tabs + 6 AM IST RSS)"]
  GAS -.->|Optional Server-Side Proxy| AI["HTTPS AI Provider (Script Properties)"]
```

- **Frontend Hosting:** **GitHub Pages** (`https://dilipk2026.github.io/Job-Prep/`) — free HTTPS, global CDN, zero build step, automated via `.github/workflows/deploy.yml`.
- **Optional Backend & Sync:** **Google Apps Script (`Code.gs` v8) + Google Sheets** — free personal quota, scheduled 6:00 AM IST Current Affairs RSS + optional YouTube playlist RSS.
- **Optional Multi-User Auth Upgrade:** **Supabase** (Postgres + Auth + RLS via `supabase/schema.sql`) when ready to add multi-user student accounts.

---

## Monthly Cost Estimate

| Component | Recommended Free Tier | Typical Paid Upgrade (Only If Needed) |
|---|---|---|
| Frontend Hosting | **GitHub Pages** — $0/mo (100 GB bandwidth/mo soft limit) | Cloudflare Pages / Vercel Pro (~$20/mo) |
| Backend & DB (Current) | **Google Sheets + Apps Script** — $0/mo | — |
| Multi-User DB/Auth (Optional) | **Supabase Free** — $0/mo (500 MB DB, pauses after 7d idle) | Supabase Pro (~$25/mo) |
| Custom Domain (Optional) | None needed (`github.io` HTTPS included) | `.in` / `.com` (~₹500–₹1,200/yr) |
| AI Proxy (Optional) | Disabled by default ($0/mo; local fallback) | Pay-per-token API key in `Code.gs` Properties |

---

## Exact Launch Steps (Merge & Deploy to GitHub Pages)

```bash
# 1. Push your feature branch to GitHub (remote name in this repo is "master")
git push master feature/aurora-3d-redesign

# 2. Merge into main (or open a Pull Request and merge on GitHub after CI passes)
git checkout main
git merge --no-ff feature/aurora-3d-redesign -m "release: v53 EdTech SaaS, Free Courses, CBT Mocks, PYQ, Planner, GK, Analytics, Mentor, PWA, CMS & SEO"
git push master main
```

3. Open **GitHub → Repository → Actions** and confirm **`Deploy Job Prep to GitHub Pages`** passes:
   - `manifest.json` & `assets/data/verified-courses.json` JSON validation
   - `node --check` on all `js/` and `integrations/` scripts
   - Duplicate HTML IDs, missing refs & `sw.js` asset verification
   - Stages `index.html`, `admin.html`, `exams/`, `manifest.json`, `sw.js`, `robots.txt`, `sitemap.xml`, `assets/`, `css/`, `js/`, `integrations/`
4. **Update Google Apps Script (`Code.gs` v8):**
   - Paste [Code.gs](../Code.gs) into **Extensions → Apps Script → Save**.
   - Run `setupDailyTrigger()` once.
   - **Deploy → Manage deployments → Edit → Version: New version → Deploy**.
5. **Post-Deploy Smoke Test:**
   - Homepage loads (`https://dilipk2026.github.io/Job-Prep/`) with HTTPS, Light/Dark toggle & dark navy sidebar
   - `My Exams`, `Free Courses`, `Mock Tests` (5-state CBT), `PYQ Bank`, `Study Planner` (180-Day Roadmap), `Current Affairs` + `GK Hub`, `Analytics`, `AI Study Mentor`, `Settings` → `Offline Hub` & `Owner CMS ↗`
   - All 4 SEO exam pages load: `/exams/ssc-cgl.html`, `/exams/railway-ntpc.html`, `/exams/ibps-po.html`, `/exams/up-govt-exams.html`
   - `robots.txt` blocks `/admin.html`; `sitemap.xml` lists all 5 public URLs
   - Test offline reload in DevTools (**Application → Service Workers → Offline**) & mobile install prompt

## Optional Custom Domain DNS (GitHub Pages)
1. Add your domain in **GitHub → Settings → Pages → Custom domain** (enables HTTPS via Let's Encrypt).
2. Add GitHub Pages **`A` records** (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) for the apex domain and a **`CNAME`** pointing `www` → `dilipk2026.github.io`.
3. Enable **Enforce HTTPS**.
4. Update canonical URLs in `index.html`, `exams/*.html`, `sitemap.xml`, and `robots.txt` to match your custom domain.

## Rollback Procedure
- On GitHub Pages: `git revert <commit-sha>` and push to `main` (CI re-validates before deploying).
- On Google Sheets: **File → Version history** to restore an earlier snapshot.
- In-browser user data: **Settings → Restore Pre-Upgrade Snapshot** (`examTracker_recovery_v7`).
