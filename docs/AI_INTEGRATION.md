# AI Integration & Local Fallback

Job-Prep **never exposes API keys in frontend code** and **never simulates fake AI replies**.

## Modes

1. **Default — Local Rule-Based Mode (No API Key):**
   - Analyses your live `localStorage` data (SRS queue, mocks, errors, consistency, exams) with transparent, explainable rules.
   - Includes a local **Extractive Notes Summarizer** (top key sentences) and **Flashcard Draft Extractor** (`Term: Definition` lines → `+ Save All to SRS`).
2. **Optional — Secure Backend HTTPS AI Proxy:**
   - Configure an `https://` backend proxy URL under **Settings → Optional AI Backend Endpoint**.
   - On the server side, `Code.gs` includes an optional `payload.type === 'ai_assist'` handler reading `AI_API_KEY` and `AI_ENDPOINT_URL` from Apps Script **Script Properties**.
   - Response parser extracts `reply`, `text`, `output`, OpenAI `choices[0].message.content`, or Gemini `candidates[0].content.parts[0].text`.

## Safeguards

- **HTTPS enforced:** Client rejects non-`https://` endpoint URLs.
- **Timeout:** `12s` `AbortController` timeout prevents hung UI.
- **Rate limit:** Client-side `10 requests / minute` cap on remote AI calls.
- **Honest fallback:** If the endpoint is unconfigured, times out, errors, or returns empty text, the UI informs the user and falls back cleanly to local rule-based analysis.
- **Note on Apps Script CORS:** Standard browser `fetch()` `POST` reads require a CORS-enabled HTTPS proxy URL (Apps Script Web Apps often redirect `POST` responses in browsers unless routed through a CORS proxy).
