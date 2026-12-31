# Security Policy & Audit Notes

## Verified Posture (`v27`)

- **No hardcoded credentials:** `0` embedded API keys (`AIza*`, `sk-*`, `ghp_*`) in frontend or backend files.
- **No unsafe code execution:** `0` uses of `eval()`, `new Function()`, `outerHTML`, or `document.write()`.
- **External links:** `0` `target="_blank"` links missing `rel="noopener"` (dynamic links use `rel="noopener noreferrer"` and `JobPrep.utils.safeUrl()`).
- **XSS mitigation:** User-supplied and RSS strings are escaped with `JobPrep.utils.escapeHtml()` before rendering.
- **Import hardening:** `stripDangerousKeys()` and backup key prefix validation block `__proto__`, `constructor`, and `prototype` pollution on JSON imports.
- **Optional backend secrets:** `SHARED_SECRET`, `AI_API_KEY`, and `AI_ENDPOINT_URL` live strictly inside Google Apps Script **Script Properties**.
- **AI endpoint safety:** Remote AI calls require `https://`, enforce a `12s` `AbortController` timeout, cap requests at `10/min`, and gracefully fall back to local analysis.
- **PWA cache isolation:** `?action=` API responses are excluded from `sw.js` caching.

## Public Endpoint Note

The Apps Script Web App `/exec` URL in `integrations/google-sheets.js` is intentionally public for GitHub Pages static access. Set `SHARED_SECRET` in `Code.gs` Script Properties and enter the token in **Settings → Google Sheets Sync** for write protection.
