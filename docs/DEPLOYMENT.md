# Deployment Guide (GitHub Pages)

Live URL (once pushed to `main` with Pages enabled):
`https://dilipk2026.github.io/Job-Prep/`

## Automated Workflow (`.github/workflows/deploy.yml`)

Every push to `main` (or manual `workflow_dispatch`):

1. Validates `manifest.json` with Node 20.
2. Runs `node --check` on every `.js` file in `js/` and `integrations/`.
3. Checks `index.html` for duplicate IDs and missing `./` local references.
4. Checks `sw.js` to confirm all cached `./` assets exist.
5. Copies production files (`index.html`, `manifest.json`, `sw.js`, `robots.txt`, `.nojekyll`, `readme-gui.html`, `README.md`, `assets/`, `css/`, `js/`, `integrations/`) into `_site/` — excluding `legacy/`.
6. Deploys `_site/` to GitHub Pages via `actions/deploy-pages@v4`.

## First-Time Repository Setup

1. Go to **GitHub → Settings → Pages → Source** and choose **GitHub Actions**.
2. Merge your reviewed branch (e.g., `feature/aurora-3d-redesign`) into `main` and push:
   ```bash
   git checkout main
   git merge feature/aurora-3d-redesign
   git push origin main
   ```
3. Monitor the **Actions** tab until both `validate-and-build` and `deploy` succeed.
4. After deployment, hard-refresh (`Ctrl+Shift+R`) or click the in-app **Reload** toast to activate `job-prep-v27`.
