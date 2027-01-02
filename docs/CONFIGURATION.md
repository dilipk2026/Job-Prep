# Configuration Guide

Job-Prep works out of the box with **zero configuration** using browser `localStorage`.

## In-App Settings (`Settings` View)

| Setting | Storage Key | Default |
| :--- | :--- | :--- |
| Theme (`aurora`, `midnight`, `amoled`, `light`) | `examTracker_theme_v1` | `aurora` |
| Accent (`violet`, `cyan`, `blue`, `emerald`) | `examTracker_personalization_v13` | `violet` |
| Desktop Layout (`floating`, `expanded`, `compact`) | `examTracker_personalization_v13` | `floating` |
| Animation Level (`full`, `balanced`, `reduced`, `disabled`) | `examTracker_personalization_v13` | `full` |
| Gamification (`on` / `off`) | `examTracker_personalization_v13` | `true` |
| Auto Day/Night Theme | `examTracker_autoTheme_v10` | `0` |
| Optional Sync `SHARED_SECRET` Token | `examTracker_syncToken_v12` | empty |
| Optional AI Backend HTTPS URL | `examTracker_aiConfig_v13` | empty |

## Backend Configuration (`Code.gs` Script Properties)

Set secrets strictly inside **Google Apps Script → Project Settings → Script Properties** (never in frontend files):

- `SHARED_SECRET` *(optional)* — Token checked on Apps Script requests.
- `AI_API_KEY` *(optional)* — Secret key for `action: "ai_assist"`.
- `AI_ENDPOINT_URL` *(optional)* — Upstream HTTPS AI endpoint URL.

## Client Endpoint

The public Apps Script `/exec` URL lives in `integrations/google-sheets.js` (`SHEET_CONFIG.scriptUrl`). Update it after creating a new Web App deployment.
