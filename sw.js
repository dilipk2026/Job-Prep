const CACHE_NAME = "job-prep-v92";
const ASSETS = [
  "./",
  "./index.html",
  "./offline.html",
  "./admin.html",
  "./manifest.json",
  "./css/reset.css",
  "./css/variables.css",
  "./css/global.css",
  "./css/glassmorphism.css",
  "./css/layout.css",
  "./css/components.css",
  "./css/animations.css",
  "./css/responsive.css",
  "./css/aurora-3d.css",
  "./css/sections/aurora-extras.css",
  "./css/sections/dashboard.css",
  "./css/sections/timetable.css",
  "./css/sections/tasks.css",
  "./css/sections/focus.css",
  "./css/sections/mock-tests.css",
  "./css/sections/current-affairs.css",
  "./css/sections/revision.css",
  "./css/sections/analytics.css",
  "./css/sections/resources.css",
  "./css/sections/intelligence.css",
  "./css/sections/pyq.css",
  "./css/sections/polish.css",
  "./css/edtech-theme.css",
  "./css/print.css",
  "./js/utils/helpers.js",
  "./js/i18n.js",
  "./js/utils/date-utils.js",
  "./js/utils/chart-utils.js",
  "./js/utils/idb-store.js",
  "./js/storage.js",
  "./js/components.js",
  "./integrations/google-sheets.js",
  "./integrations/supabase-client.js",
  "./js/sync.js",
  "./js/notifications.js",
  "./js/navigation.js",
  "./js/modules/timetable.js",
  "./js/modules/tasks.js",
  "./js/modules/focus-timer.js",
  "./js/modules/mock-tests.js",
  "./js/modules/current-affairs.js",
  "./js/modules/revision.js",
  "./js/modules/flashcards.js",
  "./js/modules/weak-areas.js",
  "./js/modules/analytics.js",
  "./js/modules/resources.js",
  "./js/modules/course-videos.js",
  "./js/modules/my-exams.js",
  "./js/modules/exam-calendar.js",
  "./js/modules/roadmap-180.js",
  "./js/modules/gk-hub.js",
  "./js/modules/pwa-offline.js",
  "./js/modules/govt-jobs.js",
  "./js/modules/scholarships.js",
  "./js/modules/dashboard.js",
  "./js/modules/consistency-engine.js",
  "./js/modules/performance-analysis.js",
  "./js/modules/concept-mastery.js",
  "./js/modules/revision-intelligence.js",
  "./js/modules/readiness-engine.js",
  "./js/modules/recommendation-engine.js",
  "./js/modules/study-planner.js",
  "./js/modules/exam-command-center.js",
  "./js/modules/smart-insights.js",
  "./js/modules/achievements.js",
  "./js/modules/student-success.js",
  "./js/modules/speed-math.js",
  "./js/modules/error-log.js",
  "./js/modules/cbt-quiz.js",
  "./js/modules/command-palette.js",
  "./js/modules/study-vault.js",
  "./js/modules/formula-bank.js",
  "./js/modules/study-extras.js",
  "./js/modules/study-mentor.js",
  "./js/modules/voice-tutor.js",
  "./js/modules/community.js",
  "./js/modules/interview-studio.js",
  "./js/modules/notification-center.js",
  "./js/modules/practice-arena.js",
  "./js/modules/practice-generator.js",
  "./js/modules/dashboard-customizer.js",
  "./js/modules/mock-engine.js",
  "./js/modules/pyq-bank.js",
  "./js/modules/wrong-notebook.js",
  "./js/modules/smart-goals.js",
  "./js/modules/notes-workspace.js",
  "./js/modules/pdf-library.js",
  "./js/modules/analytics-reports.js",
  "./js/modules/report-card.js",
  "./js/modules/helpdesk.js",
  "./js/app.js",
  "./js/admin.js",
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/data/verified-courses.json",
  "./assets/data/starter-practice-pack.json",
  "./assets/readme-hero.svg",
  "./readme-gui.html",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.search && /(?:action|token|secret|auth)=/i.test(url.search)) return;

  const isFreshAsset =
    req.mode === "navigate" ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".css");

  if (isFreshAsset) {
    // Network-first for app shell/scripts/styles so updates (like new sections) show immediately
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((cached) => cached || (req.mode === "navigate" ? caches.match("./index.html").then((idx) => idx || caches.match("./offline.html")) : undefined))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
