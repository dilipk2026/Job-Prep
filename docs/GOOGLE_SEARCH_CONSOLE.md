# Google Search Console & SEO Verification Guide

> **Note:** Domain verification and indexing have **not** been claimed as completed here because they require your Google account login.

## Setup Steps (After Pushing to `main`)
1. Open [Google Search Console](https://search.google.com/search-console) and add property **`https://dilipk2026.github.io/Job-Prep/`** (URL prefix method).
2. Verify ownership via **HTML tag** (`<meta name="google-site-verification" content="...">` placed in `index.html`) or uploaded HTML verification file.
3. Submit sitemap URL: **`https://dilipk2026.github.io/Job-Prep/sitemap.xml`** (`5` public URLs: homepage + `ssc-cgl`, `railway-ntpc`, `ibps-po`, `up-govt-exams`).
4. Confirm **`admin.html`** stays blocked from indexing via both `robots.txt` (`Disallow: /admin.html`) and `<meta name="robots" content="noindex, nofollow" />`.
5. Use **URL Inspection** to validate rendering and request indexing on the homepage and 4 exam landing pages.
6. Monitor **Core Web Vitals** (`LCP ≤ 2.5s`, `INP ≤ 200ms`, `CLS ≤ 0.1`), **Mobile Usability**, and **Search Queries** over time.

## Rich Results Validation
Test the live URL with [Google Rich Results Test](https://search.google.com/test/rich-results) to confirm valid `WebSite` + `WebApplication` JSON-LD (zero fabricated ratings or prices).
