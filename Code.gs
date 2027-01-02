/**
 * Job Prep — Google Apps Script Web App Backend (v8 Automated Suite)
 *
 * Spreadsheet Timezone: Asia/Kolkata (IST)
 *
 * Sheets auto-created & preserved:
 *  - Dashboard      : Live formula summary
 *  - StudyLog       : Daily study progress, focus minutes, notes & task JSON
 *  - MockScores     : Mock test scores, accuracy %, percentile, weak section & URL
 *  - CurrentAffairs : 20-col automated daily CA news, takeaways, quiz & read/bookmark status
 *  - Magazines      : Monthly free CA PDF library
 *  - CourseVideos   : No-login free course video library & optional YouTube playlist RSS sync
 *  - AppState       : Cross-device preferences, SRS cards, habits, exams, links & profile
 *  - SyncLogs       : Operation audit log for automated & manual sync events
 *
 * Setup (run once in Apps Script editor):
 *  1. Paste this script into Extensions -> Apps Script -> Code.gs and Save.
 *  2. Run `setupDailyTrigger()` once from the Run menu and authorize access.
 *     -> Sets timezone to Asia/Kolkata, creates all sheets, and installs a single
 *        idempotent daily 6:00 AM IST trigger for `autoFetchDailyCAToSheet()`.
 *  3. Deploy -> Manage deployments -> Edit -> Version: New version -> Deploy
 *     (Web App, Execute as: Me, Who has access: Anyone).
 *
 * Optional Security:
 *  Set SHARED_SECRET to lock all GET/POST calls to requests passing `?token=...` / `payload.token`.
 */

const SHARED_SECRET = '';
const APP_TIMEZONE = 'Asia/Kolkata';

const SHEET_NAME = 'StudyLog';
const MOCK_SHEET_NAME = 'MockScores';
const CA_SHEET_NAME = 'CurrentAffairs';
const MAG_SHEET_NAME = 'Magazines';
const VIDEO_SHEET_NAME = 'CourseVideos';
const APP_STATE_SHEET = 'AppState';
const SYNC_LOG_SHEET = 'SyncLogs';
const DASHBOARD_NAME = 'Dashboard';

const HEADERS = [
  'Date',
  'Day',
  'Completed Count',
  'Total Count',
  'Completion %',
  'Study Minutes',
  'Mock Focus',
  'Tasks Summary',
  'Daily Notes',
  'Tasks JSON',
  'Last Synced At'
];

const MOCK_HEADERS = [
  'Mock ID',
  'Date',
  'Exam',
  'Test Name',
  'Score',
  'Max Score',
  'Score %',
  'Accuracy %',
  'Percentile',
  'Weak Section',
  'Mock URL',
  'Synced At'
];

const CA_HEADERS = [
  'ID',
  'Published Date',
  'Fetch Date',
  'Headline',
  'Summary',
  'Detailed Explanation',
  'Category',
  'Source Name',
  'Source URL',
  'Important Facts',
  'Exam Relevance',
  'Key Takeaways',
  'Quiz Questions',
  'Quiz Answers',
  'Explanation',
  'Difficulty',
  'Is Important',
  'Is Bookmarked',
  'Read Status',
  'Last Updated'
];

const MAG_HEADERS = [
  'Mag ID',
  'Title',
  'Month / Year',
  'Exam',
  'Language',
  'Publisher',
  'PDF / Read URL',
  'Synced At'
];

const VIDEO_HEADERS = [
  'Video ID',
  'Title',
  'Exam',
  'Subject',
  'Topic',
  'Portal / Channel',
  'Language',
  'Duration (min)',
  'Video URL',
  'Embed ID',
  'Status',
  'Bookmarked',
  'Notes',
  'Synced At'
];

// Optional public YouTube playlists (zero API key, zero login required via Atom RSS).
// Example entry:
// { exam: 'SSC CGL', subject: 'Quant', language: 'Hindi', portal: 'YouTube', playlistId: 'PL...' }
const VIDEO_PLAYLIST_FEEDS = [];

const APP_STATE_HEADERS = ['Key', 'JSON Value', 'Updated At'];

const SYNC_LOG_HEADERS = [
  'Sync ID',
  'Operation',
  'Sheet Name',
  'Record ID',
  'Status',
  'Error Message',
  'Timestamp'
];

// Official Indian government / public-broadcaster RSS feeds (verifiable sources only)
const CA_RSS_FEEDS = [
  { source: 'PIB India', defaultCategory: 'Government Schemes', url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3' },
  { source: 'RBI Releases', defaultCategory: 'Economy & Banking', url: 'https://www.rbi.org.in/pressreleases_rss.xml' },
  { source: 'AIR National', defaultCategory: 'National News', url: 'https://newsonair.gov.in/National_rss.aspx' },
  { source: 'AIR Business', defaultCategory: 'Economy & Banking', url: 'https://newsonair.gov.in/Business_rss.aspx' },
  { source: 'AIR International', defaultCategory: 'International News', url: 'https://newsonair.gov.in/International_rss.aspx' },
  { source: 'AIR Sports', defaultCategory: 'Sports', url: 'https://newsonair.gov.in/Sports_rss.aspx' }
];

/* ============================== HELPERS ============================== */

function ensureTimezone_(ss) {
  try {
    if (ss.getSpreadsheetTimeZone() !== APP_TIMEZONE) {
      ss.setSpreadsheetTimeZone(APP_TIMEZONE);
    }
  } catch (err) { /* ignore permission limits */ }
}

function nowIST_(fmt) {
  return Utilities.formatDate(new Date(), APP_TIMEZONE, fmt || 'yyyy-MM-dd HH:mm:ss');
}

function todayIST_() {
  return Utilities.formatDate(new Date(), APP_TIMEZONE, 'yyyy-MM-dd');
}

function stripHtml_(str) {
  return String(str || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();
}

function normalizeUrl_(rawUrl) {
  const u = String(rawUrl || '').trim().toLowerCase();
  if (!u) return '';
  return u.split('#')[0].replace(/[?&](utm_[^=]+|ref|fbclid)=[^&]*/gi, '').replace(/\/+$/, '');
}

function hashKey_(text) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(text || ''));
  return bytes.map(function (b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('').slice(0, 14);
}

function makeStableArticleId_(url, headline, pubDate) {
  const normUrl = normalizeUrl_(url);
  if (normUrl) return 'ca_' + hashKey_(normUrl);
  return 'ca_' + hashKey_(String(headline || '').trim().toLowerCase() + '|' + String(pubDate || ''));
}

function categorizeHeadline_(title, summary, fallback) {
  const t = (String(title || '') + ' ' + String(summary || '')).toLowerCase();
  if (/\b(rbi|repo rate|gdp|inflation|sebi|nabard|bank|fiscal|budget|gst|forex|imf|world bank|rupee|economy|monetary|cpi|wpi)\b/.test(t)) return 'Economy & Banking';
  if (/\b(scheme|yojana|mission|abhiyan|pm-|pradhan mantri|portal|subsidy|cabinet approves|launch(?:es|ed)? .* scheme)\b/.test(t)) return 'Government Schemes';
  if (/\b(appoint(?:ed|ment)|takes charge|named as|chief justice|governor|chairman|director general|ceo|md of|president of)\b/.test(t)) return 'Appointments';
  if (/\b(award|honour|honor|prize|padma|nobel|bharat ratna|booker|oscar|medal|laureate|receives)\b/.test(t)) return 'Awards & Honours';
  if (/\b(defence|defense|drdo|isro defence|missile|navy|army|air force|exercise|ins |hal |rafale|submarine|border)\b/.test(t)) return 'Defence';
  if (/\b(isro|satellite|pslv|gslv|ai |quantum|space|nasa|rocket|tech|cyber|semiconductor|5g|supercomputer|genome)\b/.test(t)) return 'Science & Technology';
  if (/\b(climate|environment|cop\d+|tiger|wildlife|forest|carbon|solar|renewable|biodiversity|wetland|ramsar|green hydrogen)\b/.test(t)) return 'Environment';
  if (/\b(cricket|hockey|chess|olympic|badminton|tennis|football|asian games|world cup|championship|grand prix|athlete)\b/.test(t)) return 'Sports';
  if (/\b(index|report|ranking|ranked|survey|economic survey|global .* index|nfhs|census)\b/.test(t)) return 'Reports & Indexes';
  if (/\b(day is observed|national .* day|world .* day|international day|observed on|theme for)\b/.test(t)) return 'Important Days';
  if (/\b(un |united nations|g20|g7|brics|sco|asean|bilateral|summit|treaty|foreign minister|embassy|israel|ukraine|us |china|japan)\b/.test(t)) return 'International News';
  return fallback || 'National News';
}

function getExamRelevance_(category) {
  const map = {
    'Economy & Banking': 'Banking, SSC CGL, UPSC',
    'Government Schemes': 'UPSC, SSC, State PSC, Banking',
    'Appointments': 'SSC, Banking, Railways',
    'Awards & Honours': 'SSC, Railways, Banking',
    'Defence': 'UPSC, CDS/NDA, SSC, Railways',
    'Science & Technology': 'UPSC, SSC, Railways',
    'Environment': 'UPSC, State PSC, SSC',
    'Sports': 'SSC, Railways, Banking',
    'Reports & Indexes': 'UPSC, Banking, SSC',
    'Important Days': 'SSC, Railways, State Exams',
    'International News': 'UPSC, Banking, SSC',
    'National News': 'UPSC, SSC, Railways, State Exams'
  };
  return map[category] || 'UPSC, SSC, Banking, Railways';
}

/* ============================== SHEETS SETUP ============================== */

function ensureHeader_(sheet, headers, bgHex) {
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() < headers.length) {
    sheet.getRange(1, 1, 1, headers.length)
      .setValues([headers])
      .setFontWeight('bold')
      .setBackground(bgHex)
      .setFontColor('#f8fafc')
      .setHorizontalAlignment('left');
    sheet.setFrozenRows(1);
  }
}

function getOrCreateStudySheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SHEET_NAME);
  if (!s) s = ss.insertSheet(SHEET_NAME);
  ensureHeader_(s, HEADERS, '#1e293b');
  return s;
}

function getOrCreateMockSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(MOCK_SHEET_NAME);
  if (!s) s = ss.insertSheet(MOCK_SHEET_NAME);
  ensureHeader_(s, MOCK_HEADERS, '#312e81');
  return s;
}

function getOrCreateCASheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(CA_SHEET_NAME);
  if (!s) s = ss.insertSheet(CA_SHEET_NAME);
  ensureHeader_(s, CA_HEADERS, '#0369a1');
  return s;
}

function getOrCreateMagSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(MAG_SHEET_NAME);
  if (!s) s = ss.insertSheet(MAG_SHEET_NAME);
  ensureHeader_(s, MAG_HEADERS, '#0f766e');
  return s;
}

function getOrCreateVideoSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(VIDEO_SHEET_NAME);
  if (!s) s = ss.insertSheet(VIDEO_SHEET_NAME);
  ensureHeader_(s, VIDEO_HEADERS, '#1d4ed8');
  return s;
}

function getOrCreateAppStateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(APP_STATE_SHEET);
  if (!s) s = ss.insertSheet(APP_STATE_SHEET);
  ensureHeader_(s, APP_STATE_HEADERS, '#4c1d95');
  return s;
}

function getOrCreateSyncLogSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SYNC_LOG_SHEET);
  if (!s) s = ss.insertSheet(SYNC_LOG_SHEET);
  ensureHeader_(s, SYNC_LOG_HEADERS, '#334155');
  return s;
}

function getOrCreateDashboard_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let d = ss.getSheetByName(DASHBOARD_NAME);
  if (!d) d = ss.insertSheet(DASHBOARD_NAME);
  if (d.getLastRow() === 0) {
    d.getRange(1, 1, 8, 2).setValues([
      ['Job Prep — Live Dashboard (v8)', 'Value'],
      ['Days Logged (StudyLog)', '=MAX(0,COUNTA(StudyLog!A:A)-1)'],
      ['Total Study Minutes', '=SUM(StudyLog!F2:F)'],
      ['Mock Tests Logged', '=MAX(0,COUNTA(MockScores!A:A)-1)'],
      ['Current Affairs Logged', '=MAX(0,COUNTA(CurrentAffairs!A:A)-1)'],
      ['Magazines Saved', '=MAX(0,COUNTA(Magazines!A:A)-1)'],
      ['Course Videos Saved', '=MAX(0,COUNTA(CourseVideos!A:A)-1)'],
      ['Last Sync Event', '=IF(COUNTA(SyncLogs!G:G)>1,INDEX(SyncLogs!G:G,COUNTA(SyncLogs!G:G)),"None")']
    ]);
    d.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#0f172a').setFontColor('#f8fafc');
    d.setColumnWidth(1, 260);
    d.setColumnWidth(2, 220);
  }
  return d;
}

function logSyncOperation(operation, sheetName, recordId, status, errorMsg) {
  try {
    const s = getOrCreateSyncLogSheet_();
    const id = 'syn_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    s.appendRow([id, String(operation || ''), String(sheetName || ''), String(recordId || ''), String(status || 'ok'), String(errorMsg || ''), nowIST_()]);
    // Trim SyncLogs softly when very large (> 500 rows)
    const last = s.getLastRow();
    if (last > 550) s.deleteRows(2, last - 500);
  } catch (err) { /* avoid cascading failures */ }
}

/* ============================== ROW MAPPERS ============================== */

function rowToObject_(r, displayDate) {
  return {
    date: displayDate || String(r[0] || ''),
    day: String(r[1] || ''),
    completedCount: Number(r[2]) || 0,
    totalCount: Number(r[3]) || 0,
    studyMinutes: Number(r[5]) || 0,
    mockExam: String(r[6] || ''),
    tasksSummary: String(r[7] || ''),
    notes: String(r[8] || ''),
    tasksJson: String(r[9] || '[]'),
    lastSyncedAt: String(r[10] || '')
  };
}

function mockRowToObject_(r, displayDate) {
  return {
    id: String(r[0] || ''),
    date: displayDate || String(r[1] || ''),
    exam: String(r[2] || ''),
    testName: String(r[3] || ''),
    score: Number(r[4]) || 0,
    maxScore: Math.max(1, Number(r[5]) || 200),
    accuracy: Number(r[7]) || 0,
    percentile: Number(r[8]) || 0,
    weakSection: String(r[9] || ''),
    mockUrl: String(r[10] || ''),
    syncedAt: String(r[11] || '')
  };
}

function caRowToObject_(r, displayDate) {
  // Support both legacy 10-col rows and new 20-col rows safely
  if (r.length < 15 || !String(r[7] || '').trim() && /^https?:\/\//i.test(String(r[6] || ''))) {
    return {
      id: String(r[0] || ''),
      date: displayDate || String(r[1] || ''),
      publishedDate: displayDate || String(r[1] || ''),
      fetchDate: displayDate || String(r[1] || ''),
      category: String(r[2] || 'National News'),
      language: String(r[3] || 'English'),
      headline: String(r[4] || ''),
      summary: String(r[5] || ''),
      keyFact: String(r[5] || ''),
      source: 'Saved Note',
      sourceUrl: String(r[6] || ''),
      importance: String(r[7] || 'Medium'),
      revised: String(r[8] || '').toLowerCase() === 'yes',
      read: false,
      bookmarked: false,
      lastUpdated: String(r[9] || '')
    };
  }
  return {
    id: String(r[0] || ''),
    date: displayDate || String(r[1] || ''),
    publishedDate: displayDate || String(r[1] || ''),
    fetchDate: String(r[2] || ''),
    headline: String(r[3] || ''),
    summary: String(r[4] || ''),
    keyFact: String(r[4] || ''),
    detailedExplanation: String(r[5] || ''),
    category: String(r[6] || 'National News'),
    source: String(r[7] || ''),
    sourceUrl: String(r[8] || ''),
    importantFacts: String(r[9] || ''),
    examRelevance: String(r[10] || ''),
    keyTakeaways: String(r[11] || ''),
    quizQuestions: String(r[12] || ''),
    quizAnswers: String(r[13] || ''),
    explanation: String(r[14] || ''),
    difficulty: String(r[15] || 'Medium'),
    importance: String(r[16] || '').toLowerCase() === 'yes' ? 'High' : 'Medium',
    bookmarked: String(r[17] || '').toLowerCase() === 'yes',
    read: String(r[18] || '').toLowerCase() === 'yes',
    revised: String(r[18] || '').toLowerCase() === 'yes',
    lastUpdated: String(r[19] || '')
  };
}

function magRowToObject_(r) {
  return {
    id: String(r[0] || ''),
    title: String(r[1] || ''),
    monthYear: String(r[2] || ''),
    exam: String(r[3] || ''),
    language: String(r[4] || 'English'),
    publisher: String(r[5] || ''),
    url: String(r[6] || ''),
    syncedAt: String(r[7] || '')
  };
}

function extractVideoEmbedId_(rawUrl) {
  const u = String(rawUrl || '').trim();
  if (!u) return '';
  const ytMatch = u.match(/(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (ytMatch) return ytMatch[1];
  const plMatch = u.match(/[?&]list=([A-Za-z0-9_-]{10,})/);
  if (plMatch && /youtube\.com|youtu\.be/i.test(u)) return 'pl:' + plMatch[1];
  const iaMatch = u.match(/archive\.org\/(?:details|embed)\/([A-Za-z0-9._-]+)/i);
  if (iaMatch) return 'ia:' + iaMatch[1];
  return '';
}

function videoRowToObject_(r) {
  return {
    id: String(r[0] || ''),
    title: String(r[1] || ''),
    exam: String(r[2] || 'All Exams'),
    subject: String(r[3] || 'General'),
    topic: String(r[4] || ''),
    portal: String(r[5] || 'YouTube'),
    language: String(r[6] || 'English'),
    durationMin: Math.max(0, Number(r[7]) || 0),
    url: String(r[8] || ''),
    embedId: String(r[9] || ''),
    status: String(r[10] || 'Not Started'),
    bookmarked: String(r[11] || '').toLowerCase() === 'yes',
    notes: String(r[12] || ''),
    syncedAt: String(r[13] || '')
  };
}

/* ============================== UPSERTS ============================== */

function deleteRowById_(sheet, idColIndex, targetId) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return false;
  const ids = sheet.getRange(2, idColIndex, lastRow - 1, 1).getDisplayValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]).trim() === String(targetId).trim()) {
      sheet.deleteRow(i + 2);
      return true;
    }
  }
  return false;
}

function upsertRow_(sheet, data) {
  const date = String(data.date || todayIST_()).trim();
  const day = String(data.day || '').trim();
  const done = Number(data.completedCount) || 0;
  const total = Number(data.totalCount) || 0;
  const pct = total > 0 ? done / total : 0;
  const studyMin = Number(data.studyMinutes) || 0;
  const mockExam = String(data.mockExam || '');
  const tasksSummary = String(data.tasksSummary || '');
  const notes = String(data.notes || '');
  const tasksJson = typeof data.tasksJson === 'string' ? data.tasksJson : JSON.stringify(data.tasksJson || []);
  const syncedAt = nowIST_();
  const vals = [date, day, done, total, pct, studyMin, mockExam, tasksSummary, notes, tasksJson, syncedAt];

  const last = sheet.getLastRow();
  if (last > 1) {
    const dates = sheet.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (let i = 0; i < dates.length; i++) {
      if (String(dates[i][0]).trim() === date) {
        sheet.getRange(i + 2, 1, 1, vals.length).setValues([vals]);
        return { action: 'updated', row: i + 2, date: date, syncedAt: syncedAt };
      }
    }
  }
  sheet.appendRow(vals);
  return { action: 'appended', row: sheet.getLastRow(), date: date, syncedAt: syncedAt };
}

function upsertMockRow_(mockSheet, mock) {
  const id = String(mock.id || ('mock_' + Date.now())).trim();
  const date = String(mock.date || todayIST_()).trim();
  const exam = String(mock.exam || 'SSC CGL').trim();
  const testName = String(mock.testName || '').trim();
  const score = Number(mock.score) || 0;
  const maxScore = Math.max(1, Number(mock.maxScore) || 200);
  const scorePct = Number(((score / maxScore) * 100).toFixed(1));
  const acc = Number(mock.accuracy) || 0;
  const perc = Number(mock.percentile) || 0;
  const weak = String(mock.weakSection || '');
  const mockUrl = String(mock.mockUrl || '');
  const syncedAt = nowIST_();
  const vals = [id, date, exam, testName, score, maxScore, scorePct, acc, perc, weak, mockUrl, syncedAt];

  const last = mockSheet.getLastRow();
  if (last > 1) {
    const ids = mockSheet.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === id) {
        mockSheet.getRange(i + 2, 1, 1, vals.length).setValues([vals]);
        return { action: 'updated', row: i + 2, id: id };
      }
    }
  }
  mockSheet.appendRow(vals);
  return { action: 'appended', row: mockSheet.getLastRow(), id: id };
}

function saveCurrentAffairs(caSheet, item, preserveUserFlags) {
  const pubDate = String(item.publishedDate || item.date || todayIST_()).trim();
  const fetchDate = String(item.fetchDate || todayIST_()).trim();
  const headline = String(item.headline || '').trim();
  if (!headline) return { action: 'skipped', reason: 'empty headline' };

  const sourceUrl = String(item.sourceUrl || '').trim();
  const normUrl = normalizeUrl_(sourceUrl);
  const id = String(item.id || makeStableArticleId_(sourceUrl, headline, pubDate)).trim();
  const summary = String(item.summary || item.keyFact || '').trim();
  const detailed = String(item.detailedExplanation || summary).trim();
  const category = String(item.category || categorizeHeadline_(headline, summary, 'National News')).trim();
  const sourceName = String(item.source || item.sourceName || 'Manual Entry').trim();
  const impFacts = String(item.importantFacts || '').trim();
  const relevance = String(item.examRelevance || getExamRelevance_(category)).trim();
  const takeaways = String(item.keyTakeaways || '').trim();
  const qText = String(item.quizQuestions || '').trim();
  const qAns = String(item.quizAnswers || '').trim();
  const qExp = String(item.explanation || '').trim();
  const diff = String(item.difficulty || 'Medium').trim();
  const isImportant = (item.importance === 'High' || item.isImportant) ? 'Yes' : 'No';
  const isBookmarked = item.bookmarked ? 'Yes' : 'No';
  const readStatus = (item.read || item.revised) ? 'Yes' : 'No';
  const updatedAt = nowIST_();

  const last = caSheet.getLastRow();
  let existingRow = -1;
  let existingData = null;

  if (last > 1) {
    const rows = caSheet.getRange(2, 1, last - 1, CA_HEADERS.length).getValues();
    for (let i = 0; i < rows.length; i++) {
      const rId = String(rows[i][0] || '').trim();
      const rHeadline = String(rows[i][3] || '').trim().toLowerCase();
      const rUrl = normalizeUrl_(rows[i][8]);
      if (rId === id || (normUrl && rUrl === normUrl) || rHeadline === headline.toLowerCase()) {
        existingRow = i + 2;
        existingData = rows[i];
        break;
      }
    }
  }

  const finalBookmarked = (preserveUserFlags && existingData) ? String(existingData[17] || isBookmarked) : isBookmarked;
  const finalRead = (preserveUserFlags && existingData) ? String(existingData[18] || readStatus) : readStatus;

  const vals = [
    existingData ? String(existingData[0]) : id,
    pubDate,
    fetchDate,
    headline,
    summary,
    detailed,
    category,
    sourceName,
    sourceUrl,
    impFacts,
    relevance,
    takeaways,
    qText,
    qAns,
    qExp,
    diff,
    isImportant,
    finalBookmarked,
    finalRead,
    updatedAt
  ];

  if (existingRow !== -1) {
    if (preserveUserFlags) {
      // Do not overwrite existing user-edited entries during automated RSS refresh
      return { action: 'duplicate', row: existingRow, id: vals[0] };
    }
    caSheet.getRange(existingRow, 1, 1, vals.length).setValues([vals]);
    return { action: 'updated', row: existingRow, id: vals[0] };
  }
  caSheet.appendRow(vals);
  return { action: 'appended', row: caSheet.getLastRow(), id: vals[0] };
}

function upsertMagRow_(magSheet, mag) {
  const id = String(mag.id || ('mag_' + Date.now())).trim();
  const vals = [
    id,
    String(mag.title || '').trim(),
    String(mag.monthYear || '').trim(),
    String(mag.exam || 'UPSC / IAS').trim(),
    String(mag.language || 'English').trim(),
    String(mag.publisher || '').trim(),
    String(mag.url || '').trim(),
    nowIST_()
  ];
  const last = magSheet.getLastRow();
  if (last > 1) {
    const ids = magSheet.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === id) {
        magSheet.getRange(i + 2, 1, 1, vals.length).setValues([vals]);
        return { action: 'updated', row: i + 2, id: id };
      }
    }
  }
  magSheet.appendRow(vals);
  return { action: 'appended', row: magSheet.getLastRow(), id: id };
}

function upsertVideoRow_(videoSheet, video, preserveUserFlags) {
  const url = String(video.url || '').trim();
  const title = String(video.title || '').trim();
  if (!title || !url) return { action: 'skipped', reason: 'missing title or url' };
  const normUrl = normalizeUrl_(url);
  const embedId = String(video.embedId || extractVideoEmbedId_(url) || '').trim();
  const id = String(video.id || ('vid_' + hashKey_(normUrl || title))).trim();
  const statusVal = String(video.status || 'Not Started').trim();
  const bookmarkedVal = video.bookmarked ? 'Yes' : 'No';
  const notesVal = String(video.notes || '').trim();
  const syncedAt = nowIST_();

  const last = videoSheet.getLastRow();
  let existingRow = -1;
  let existingData = null;
  if (last > 1) {
    const rows = videoSheet.getRange(2, 1, last - 1, VIDEO_HEADERS.length).getValues();
    for (let i = 0; i < rows.length; i++) {
      const rId = String(rows[i][0] || '').trim();
      const rUrl = normalizeUrl_(rows[i][8]);
      if (rId === id || (normUrl && rUrl === normUrl)) {
        existingRow = i + 2;
        existingData = rows[i];
        break;
      }
    }
  }

  if (existingRow !== -1 && preserveUserFlags) {
    return { action: 'duplicate', row: existingRow, id: String(existingData[0]) };
  }

  const finalId = existingData ? String(existingData[0]) : id;
  const finalStatus = (preserveUserFlags && existingData) ? String(existingData[10] || statusVal) : statusVal;
  const finalBookmarked = (preserveUserFlags && existingData) ? String(existingData[11] || bookmarkedVal) : bookmarkedVal;
  const finalNotes = (preserveUserFlags && existingData) ? String(existingData[12] || notesVal) : notesVal;

  const vals = [
    finalId,
    title,
    String(video.exam || 'All Exams').trim(),
    String(video.subject || 'General').trim(),
    String(video.topic || '').trim(),
    String(video.portal || 'YouTube').trim(),
    String(video.language || 'English').trim(),
    Math.max(0, Math.round(Number(video.durationMin) || 0)),
    url,
    embedId,
    finalStatus,
    finalBookmarked,
    finalNotes,
    syncedAt
  ];

  if (existingRow !== -1) {
    videoSheet.getRange(existingRow, 1, 1, vals.length).setValues([vals]);
    return { action: 'updated', row: existingRow, id: finalId };
  }
  videoSheet.appendRow(vals);
  return { action: 'appended', row: videoSheet.getLastRow(), id: finalId };
}

function autoFetchVideoPlaylistsToSheet() {
  const videoSheet = getOrCreateVideoSheet_();
  let added = 0;
  let skipped = 0;
  const errors = [];

  for (let p = 0; p < VIDEO_PLAYLIST_FEEDS.length; p++) {
    const cfg = VIDEO_PLAYLIST_FEEDS[p];
    if (!cfg || !cfg.playlistId) continue;
    try {
      const feedUrl = 'https://www.youtube.com/feeds/videos.xml?playlist_id=' + encodeURIComponent(String(cfg.playlistId).trim());
      const resp = UrlFetchApp.fetch(feedUrl, { muteHttpExceptions: true, followRedirects: true });
      if (resp.getResponseCode() !== 200) {
        errors.push(cfg.playlistId + ': HTTP ' + resp.getResponseCode());
        continue;
      }
      const xml = XmlService.parse(resp.getContentText());
      const root = xml.getRootElement();
      const atomNs = XmlService.getNamespace('http://www.w3.org/2005/Atom');
      const ytNs = XmlService.getNamespace('http://www.youtube.com/xml/schemas/2015');
      const entries = root.getChildren('entry', atomNs);
      const take = Math.min(20, entries.length);
      for (let i = 0; i < take; i++) {
        const entry = entries[i];
        const vidId = String(entry.getChildText('videoId', ytNs) || '').trim();
        const title = stripHtml_(entry.getChildText('title', atomNs));
        if (!vidId || !title) continue;
        const res = upsertVideoRow_(videoSheet, {
          id: 'yt_' + vidId,
          title: title,
          exam: cfg.exam || 'All Exams',
          subject: cfg.subject || 'General',
          topic: cfg.topic || '',
          portal: cfg.portal || 'YouTube',
          language: cfg.language || 'English',
          durationMin: 0,
          url: 'https://www.youtube.com/watch?v=' + vidId,
          embedId: vidId,
          status: 'Not Started',
          bookmarked: false,
          notes: ''
        }, true);
        if (res.action === 'appended') added++;
        else skipped++;
      }
    } catch (err) {
      errors.push(cfg.playlistId + ': ' + err.message);
    }
  }
  if (VIDEO_PLAYLIST_FEEDS.length > 0) {
    const msg = 'Videos added ' + added + ', skipped ' + skipped + (errors.length ? '; errors: ' + errors.join(' | ') : '');
    logSyncOperation('autoFetchVideos', VIDEO_SHEET_NAME, 'batch_' + todayIST_(), errors.length && added === 0 ? 'warn' : 'ok', msg);
  }
  return { added: added, skipped: skipped, errors: errors };
}

function upsertAppStateKey_(sheet, key, valueObj) {
  const nowStr = nowIST_();
  const jsonStr = typeof valueObj === 'string' ? valueObj : JSON.stringify(valueObj);
  const last = sheet.getLastRow();
  if (last > 1) {
    const keys = sheet.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (let i = 0; i < keys.length; i++) {
      if (String(keys[i][0]).trim() === key) {
        sheet.getRange(i + 2, 1, 1, 3).setValues([[key, jsonStr, nowStr]]);
        return;
      }
    }
  }
  sheet.appendRow([key, jsonStr, nowStr]);
}

function readAllAppState_(sheet) {
  const result = {};
  const last = sheet.getLastRow();
  if (last <= 1) return result;
  const rows = sheet.getRange(2, 1, last - 1, 2).getValues();
  for (let i = 0; i < rows.length; i++) {
    const k = String(rows[i][0] || '').trim();
    if (!k) continue;
    try { result[k] = JSON.parse(String(rows[i][1] || 'null')); }
    catch (err) { result[k] = null; }
  }
  return result;
}

/* ============================== RSS AUTOMATION ============================== */

function fetchLiveCAFeed_(forceRefresh) {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'jobprep_ca_feed_v7';
  if (!forceRefresh) {
    const cached = cache.get(cacheKey);
    if (cached) {
      try { return JSON.parse(cached); } catch (err) { /* ignore */ }
    }
  }

  const seenKeys = {};
  const items = [];
  const errors = [];

  for (let f = 0; f < CA_RSS_FEEDS.length; f++) {
    const feed = CA_RSS_FEEDS[f];
    try {
      const resp = UrlFetchApp.fetch(feed.url, { muteHttpExceptions: true, followRedirects: true });
      if (resp.getResponseCode() !== 200) {
        errors.push(feed.source + ': HTTP ' + resp.getResponseCode());
        continue;
      }
      const xml = XmlService.parse(resp.getContentText());
      const channel = xml.getRootElement().getChild('channel');
      if (!channel) continue;
      const entries = channel.getChildren('item');
      const take = Math.min(10, entries.length);

      for (let i = 0; i < take; i++) {
        const entry = entries[i];
        const headline = stripHtml_(entry.getChildText('title'));
        const summary = stripHtml_(entry.getChildText('description')).slice(0, 320);
        const link = String(entry.getChildText('link') || '').trim();
        const pubRaw = String(entry.getChildText('pubDate') || '').trim();
        let pubDate = todayIST_();
        if (pubRaw) {
          const parsed = new Date(pubRaw);
          if (!isNaN(parsed.getTime())) pubDate = Utilities.formatDate(parsed, APP_TIMEZONE, 'yyyy-MM-dd');
        }
        if (!headline) continue;

        const id = makeStableArticleId_(link, headline, pubDate);
        if (seenKeys[id]) continue;
        seenKeys[id] = true;

        const category = categorizeHeadline_(headline, summary, feed.defaultCategory);
        items.push({
          id: id,
          date: pubDate,
          publishedDate: pubDate,
          fetchDate: todayIST_(),
          source: feed.source,
          category: category,
          headline: headline,
          summary: summary,
          keyFact: summary,
          examRelevance: getExamRelevance_(category),
          sourceUrl: link
        });
      }
    } catch (err) {
      errors.push(feed.source + ': ' + err.message);
    }
  }

  items.sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
  const out = { items: items, errors: errors, fetchedAt: new Date().toISOString() };
  try {
    const json = JSON.stringify(out);
    if (json.length < 95000) cache.put(cacheKey, json, 1800);
  } catch (err) { /* ignore cache limit */ }
  return out;
}

/**
 * Scheduled Daily Automation — Runs automatically every day at 6:00 AM IST.
 * Deduplicates articles, preserves existing user read/bookmark states, and logs to SyncLogs.
 */
function autoFetchDailyCAToSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureTimezone_(ss);
  const caSheet = getOrCreateCASheet_();
  getOrCreateDashboard_();

  const feed = fetchLiveCAFeed_(true);
  let added = 0;
  let skipped = 0;
  const take = Math.min(25, feed.items.length);

  for (let i = 0; i < take; i++) {
    const res = saveCurrentAffairs(caSheet, feed.items[i], true);
    if (res.action === 'appended') added++;
    else skipped++;
  }

  const msg = 'Added ' + added + ', skipped ' + skipped + ' dupes' + (feed.errors.length ? '; errors: ' + feed.errors.join(' | ') : '');
  logSyncOperation('autoFetchDailyCA', CA_SHEET_NAME, 'batch_' + todayIST_(), feed.errors.length && added === 0 ? 'warn' : 'ok', msg);
  const videoRes = VIDEO_PLAYLIST_FEEDS.length ? autoFetchVideoPlaylistsToSheet() : { added: 0, skipped: 0, errors: [] };
  return { added: added, skipped: skipped, errors: feed.errors, fetchedAt: feed.fetchedAt, videos: videoRes };
}

/**
 * Run ONCE in Apps Script Editor to set Asia/Kolkata timezone, initialize all tabs,
 * and configure a single non-duplicate 6:00 AM IST daily trigger.
 */
function setupDailyTrigger() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureTimezone_(ss);
  getOrCreateStudySheet_();
  getOrCreateMockSheet_();
  getOrCreateCASheet_();
  getOrCreateMagSheet_();
  getOrCreateVideoSheet_();
  getOrCreateAppStateSheet_();
  getOrCreateSyncLogSheet_();
  getOrCreateDashboard_();

  // Remove any existing triggers for autoFetchDailyCAToSheet to prevent duplicates
  const existing = ScriptApp.getProjectTriggers();
  for (let i = 0; i < existing.length; i++) {
    if (existing[i].getHandlerFunction() === 'autoFetchDailyCAToSheet') {
      ScriptApp.deleteTrigger(existing[i]);
    }
  }

  ScriptApp.newTrigger('autoFetchDailyCAToSheet')
    .timeBased()
    .everyDays(1)
    .atHour(6)
    .inTimezone(APP_TIMEZONE)
    .create();

  logSyncOperation('setupDailyTrigger', 'Triggers', '6AM_IST', 'ok', 'Daily 6:00 AM IST trigger configured');
  return 'Configured daily 6:00 AM IST trigger for autoFetchDailyCAToSheet().';
}

/* ============================== READ HELPERS ============================== */

function getCurrentAffairs(caSheet) {
  const items = [];
  const last = caSheet.getLastRow();
  if (last > 1) {
    const dDates = caSheet.getRange(2, 2, last - 1, 1).getDisplayValues();
    const vals = caSheet.getRange(2, 1, last - 1, CA_HEADERS.length).getValues();
    for (let i = 0; i < vals.length; i++) {
      items.push(caRowToObject_(vals[i], String(dDates[i][0]).trim()));
    }
    items.sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
  }
  return items;
}

function getAllApplicationData(ss) {
  const studySheet = getOrCreateStudySheet_();
  const mockSheet = getOrCreateMockSheet_();
  const caSheet = getOrCreateCASheet_();
  const magSheet = getOrCreateMagSheet_();
  const videoSheet = getOrCreateVideoSheet_();
  const appStateSheet = getOrCreateAppStateSheet_();

  const mocks = [];
  const mLast = mockSheet.getLastRow();
  if (mLast > 1) {
    const dDates = mockSheet.getRange(2, 2, mLast - 1, 1).getDisplayValues();
    const vals = mockSheet.getRange(2, 1, mLast - 1, MOCK_HEADERS.length).getValues();
    for (let i = 0; i < vals.length; i++) mocks.push(mockRowToObject_(vals[i], String(dDates[i][0]).trim()));
  }

  const mags = [];
  const mgLast = magSheet.getLastRow();
  if (mgLast > 1) {
    const vals = magSheet.getRange(2, 1, mgLast - 1, MAG_HEADERS.length).getValues();
    for (let i = 0; i < vals.length; i++) mags.push(magRowToObject_(vals[i]));
  }

  const videos = [];
  const vLast = videoSheet.getLastRow();
  if (vLast > 1) {
    const vals = videoSheet.getRange(2, 1, vLast - 1, VIDEO_HEADERS.length).getValues();
    for (let i = 0; i < vals.length; i++) videos.push(videoRowToObject_(vals[i]));
  }

  const today = todayIST_();
  let todayStudy = null;
  const sLast = studySheet.getLastRow();
  if (sLast > 1) {
    const dates = studySheet.getRange(2, 1, sLast - 1, 1).getDisplayValues();
    const vals = studySheet.getRange(2, 1, sLast - 1, HEADERS.length).getValues();
    for (let i = 0; i < dates.length; i++) {
      if (String(dates[i][0]).trim() === today) { todayStudy = rowToObject_(vals[i], today); break; }
    }
  }

  return {
    status: 'ok',
    version: 8,
    timezone: APP_TIMEZONE,
    spreadsheetName: ss.getName(),
    todayStudy: todayStudy,
    mocks: mocks,
    ca: getCurrentAffairs(caSheet),
    mags: mags,
    videos: videos,
    appstate: readAllAppState_(appStateSheet),
    serverTime: new Date().toISOString()
  };
}

/* ============================== HTTP HANDLERS ============================== */

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(raw);
    if (SHARED_SECRET && String(payload.token || '') !== SHARED_SECRET) {
      return respond_({ status: 'error', message: 'Unauthorized token' }, null);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureTimezone_(ss);
    const studySheet = getOrCreateStudySheet_();
    const mockSheet = getOrCreateMockSheet_();
    const caSheet = getOrCreateCASheet_();
    const magSheet = getOrCreateMagSheet_();
    const videoSheet = getOrCreateVideoSheet_();
    const appStateSheet = getOrCreateAppStateSheet_();
    getOrCreateDashboard_();

    if (payload.type === 'video' && payload.video) {
      const r = upsertVideoRow_(videoSheet, payload.video, false);
      logSyncOperation('video_' + r.action, VIDEO_SHEET_NAME, r.id || '', 'ok', '');
      return respond_({ status: 'ok', type: 'video', action: r.action, id: r.id }, null);
    }
    if (payload.type === 'video_batch' && Array.isArray(payload.videos)) {
      let c = 0;
      for (let i = 0; i < payload.videos.length; i++) {
        if (payload.videos[i] && payload.videos[i].title && payload.videos[i].url) {
          upsertVideoRow_(videoSheet, payload.videos[i], false);
          c++;
        }
      }
      logSyncOperation('video_batch', VIDEO_SHEET_NAME, String(c), 'ok', '');
      return respond_({ status: 'ok', type: 'video_batch', count: c }, null);
    }
    if (payload.type === 'video_delete' && payload.id) {
      const rm = deleteRowById_(videoSheet, 1, payload.id);
      logSyncOperation('video_delete', VIDEO_SHEET_NAME, payload.id, 'ok', '');
      return respond_({ status: 'ok', type: 'video_delete', removed: rm }, null);
    }
    if (payload.type === 'mag' && payload.mag) {
      const r = upsertMagRow_(magSheet, payload.mag);
      logSyncOperation('mag_' + r.action, MAG_SHEET_NAME, r.id, 'ok', '');
      return respond_({ status: 'ok', type: 'mag', action: r.action, id: r.id }, null);
    }
    if (payload.type === 'mag_delete' && payload.id) {
      const rm = deleteRowById_(magSheet, 1, payload.id);
      logSyncOperation('mag_delete', MAG_SHEET_NAME, payload.id, 'ok', '');
      return respond_({ status: 'ok', type: 'mag_delete', removed: rm }, null);
    }
    if (payload.type === 'appstate' && payload.data && typeof payload.data === 'object') {
      const keys = Object.keys(payload.data);
      for (let i = 0; i < keys.length; i++) upsertAppStateKey_(appStateSheet, keys[i], payload.data[keys[i]]);
      logSyncOperation('appstate', APP_STATE_SHEET, keys.join(','), 'ok', '');
      return respond_({ status: 'ok', type: 'appstate', keys: keys }, null);
    }
    if (payload.type === 'ca' && payload.item) {
      const r = saveCurrentAffairs(caSheet, payload.item, false);
      logSyncOperation('ca_' + r.action, CA_SHEET_NAME, r.id, 'ok', '');
      return respond_({ status: 'ok', type: 'ca', action: r.action, id: r.id }, null);
    }
    if (payload.type === 'ca_batch' && Array.isArray(payload.items)) {
      let c = 0;
      for (let i = 0; i < payload.items.length; i++) {
        if (payload.items[i] && payload.items[i].headline) { saveCurrentAffairs(caSheet, payload.items[i], false); c++; }
      }
      logSyncOperation('ca_batch', CA_SHEET_NAME, String(c), 'ok', '');
      return respond_({ status: 'ok', type: 'ca_batch', count: c }, null);
    }
    if (payload.type === 'ca_delete' && payload.id) {
      const rm = deleteRowById_(caSheet, 1, payload.id);
      logSyncOperation('ca_delete', CA_SHEET_NAME, payload.id, 'ok', '');
      return respond_({ status: 'ok', type: 'ca_delete', removed: rm }, null);
    }
    if (payload.type === 'mock' && payload.mock) {
      const r = upsertMockRow_(mockSheet, payload.mock);
      logSyncOperation('mock_' + r.action, MOCK_SHEET_NAME, r.id, 'ok', '');
      return respond_({ status: 'ok', type: 'mock', action: r.action, id: r.id }, null);
    }
    if (payload.type === 'mocks_batch' && Array.isArray(payload.mocks)) {
      let c = 0;
      for (let i = 0; i < payload.mocks.length; i++) {
        if (payload.mocks[i] && payload.mocks[i].date) { upsertMockRow_(mockSheet, payload.mocks[i]); c++; }
      }
      logSyncOperation('mocks_batch', MOCK_SHEET_NAME, String(c), 'ok', '');
      return respond_({ status: 'ok', type: 'mocks_batch', count: c }, null);
    }
    if (payload.type === 'mock_delete' && payload.id) {
      const rm = deleteRowById_(mockSheet, 1, payload.id);
      logSyncOperation('mock_delete', MOCK_SHEET_NAME, payload.id, 'ok', '');
      return respond_({ status: 'ok', type: 'mock_delete', removed: rm }, null);
    }
    if (payload.type === 'ai_assist' && payload.prompt) {
      const apiKey = PropertiesService.getScriptProperties().getProperty('AI_API_KEY') || '';
      const endpoint = PropertiesService.getScriptProperties().getProperty('AI_ENDPOINT_URL') || '';
      if (!apiKey || !endpoint) {
        return respond_({ status: 'unavailable', reply: '', message: 'Set AI_API_KEY and AI_ENDPOINT_URL in Apps Script Project Settings -> Script Properties.' }, null);
      }
      const aiRes = UrlFetchApp.fetch(endpoint, {
        method: 'post',
        contentType: 'application/json',
        headers: { Authorization: 'Bearer ' + apiKey },
        payload: JSON.stringify({ prompt: String(payload.prompt).slice(0, 1200) }),
        muteHttpExceptions: true
      });
      const rawText = aiRes.getContentText().slice(0, 8000);
      let replyText = '';
      try {
        const parsed = JSON.parse(rawText);
        if (parsed && typeof parsed.reply === 'string') replyText = parsed.reply;
        else if (parsed && typeof parsed.text === 'string') replyText = parsed.text;
        else if (parsed && typeof parsed.output === 'string') replyText = parsed.output;
        else if (parsed && parsed.choices && parsed.choices[0] && parsed.choices[0].message) replyText = String(parsed.choices[0].message.content || '');
        else if (parsed && parsed.candidates && parsed.candidates[0] && parsed.candidates[0].content && parsed.candidates[0].content.parts && parsed.candidates[0].content.parts[0]) replyText = String(parsed.candidates[0].content.parts[0].text || '');
      } catch (parseErr) {
        replyText = aiRes.getResponseCode() < 300 ? rawText.slice(0, 2000) : '';
      }
      return respond_({ status: aiRes.getResponseCode() < 300 && replyText ? 'ok' : 'error', reply: replyText.slice(0, 4000) }, null);
    }
    if (Array.isArray(payload.entries)) {
      let c = 0;
      for (let i = 0; i < payload.entries.length; i++) {
        if (payload.entries[i] && payload.entries[i].date) { upsertRow_(studySheet, payload.entries[i]); c++; }
      }
      logSyncOperation('study_batch', SHEET_NAME, String(c), 'ok', '');
      return respond_({ status: 'ok', mode: 'batch', count: c }, null);
    }

    const res = upsertRow_(studySheet, payload);
    logSyncOperation('study_' + res.action, SHEET_NAME, res.date, 'ok', '');
    return respond_({ status: 'ok', action: res.action, date: res.date, syncedAt: res.syncedAt }, null);
  } catch (err) {
    logSyncOperation('doPost', 'Error', '', 'error', err.message);
    return respond_({ status: 'error', message: err.message }, null);
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const action = String(params.action || 'ping').toLowerCase();
  const callback = String(params.callback || '').trim();

  try {
    if (SHARED_SECRET && String(params.token || '') !== SHARED_SECRET) {
      return respond_({ status: 'error', message: 'Unauthorized token' }, callback);
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureTimezone_(ss);
    const studySheet = getOrCreateStudySheet_();
    const mockSheet = getOrCreateMockSheet_();
    const caSheet = getOrCreateCASheet_();
    const magSheet = getOrCreateMagSheet_();
    const videoSheet = getOrCreateVideoSheet_();
    const appStateSheet = getOrCreateAppStateSheet_();
    getOrCreateDashboard_();

    if (action === 'all') {
      return respond_(getAllApplicationData(ss), callback);
    }
    if (action === 'refresh_ca') {
      const res = autoFetchDailyCAToSheet();
      return respond_({ status: 'ok', ...res, items: getCurrentAffairs(caSheet) }, callback);
    }
    if (action === 'videos') {
      const videos = [];
      const vl = videoSheet.getLastRow();
      if (vl > 1) {
        const vals = videoSheet.getRange(2, 1, vl - 1, VIDEO_HEADERS.length).getValues();
        for (let i = 0; i < vals.length; i++) videos.push(videoRowToObject_(vals[i]));
      }
      return respond_({ status: 'ok', totalVideosLogged: videos.length, videos: videos }, callback);
    }
    if (action === 'refresh_videos') {
      const vr = autoFetchVideoPlaylistsToSheet();
      const videos = [];
      const vl = videoSheet.getLastRow();
      if (vl > 1) {
        const vals = videoSheet.getRange(2, 1, vl - 1, VIDEO_HEADERS.length).getValues();
        for (let i = 0; i < vals.length; i++) videos.push(videoRowToObject_(vals[i]));
      }
      return respond_({ status: 'ok', ...vr, videos: videos }, callback);
    }
    if (action === 'mags') {
      const mags = [];
      const ml = magSheet.getLastRow();
      if (ml > 1) {
        const vals = magSheet.getRange(2, 1, ml - 1, MAG_HEADERS.length).getValues();
        for (let i = 0; i < vals.length; i++) mags.push(magRowToObject_(vals[i]));
      }
      return respond_({ status: 'ok', mags: mags }, callback);
    }
    if (action === 'ca_feed') {
      const feed = fetchLiveCAFeed_(String(params.refresh || '') === '1');
      return respond_({ status: 'ok', items: feed.items, errors: feed.errors, fetchedAt: feed.fetchedAt }, callback);
    }
    if (action === 'ca') {
      const items = getCurrentAffairs(caSheet);
      return respond_({ status: 'ok', totalCALogged: items.length, items: items, spreadsheetName: ss.getName() }, callback);
    }
    if (action === 'appstate') {
      return respond_({ status: 'ok', data: readAllAppState_(appStateSheet), spreadsheetName: ss.getName() }, callback);
    }
    if (action === 'mocks') {
      const mocks = [];
      const ml = mockSheet.getLastRow();
      if (ml > 1) {
        const dDates = mockSheet.getRange(2, 2, ml - 1, 1).getDisplayValues();
        const vals = mockSheet.getRange(2, 1, ml - 1, MOCK_HEADERS.length).getValues();
        for (let i = 0; i < vals.length; i++) mocks.push(mockRowToObject_(vals[i], String(dDates[i][0]).trim()));
        mocks.sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
      }
      return respond_({ status: 'ok', totalMocksLogged: mocks.length, mocks: mocks, spreadsheetName: ss.getName() }, callback);
    }
    if (action === 'get' && params.date) {
      const target = String(params.date).trim();
      const sl = studySheet.getLastRow();
      if (sl > 1) {
        const dDates = studySheet.getRange(2, 1, sl - 1, 1).getDisplayValues();
        const vals = studySheet.getRange(2, 1, sl - 1, HEADERS.length).getValues();
        for (let i = 0; i < dDates.length; i++) {
          if (String(dDates[i][0]).trim() === target) {
            return respond_({ status: 'ok', found: true, data: rowToObject_(vals[i], target) }, callback);
          }
        }
      }
      return respond_({ status: 'ok', found: false, data: null }, callback);
    }

    return respond_({
      status: 'ok',
      version: 8,
      timezone: APP_TIMEZONE,
      message: 'Job Prep v8 Web App (StudyLog + MockScores + CurrentAffairs + Magazines + CourseVideos + AppState + SyncLogs + Live RSS) is connected.',
      spreadsheetName: ss.getName(),
      totalDaysLogged: Math.max(0, studySheet.getLastRow() - 1),
      totalMocksLogged: Math.max(0, mockSheet.getLastRow() - 1),
      totalCALogged: Math.max(0, caSheet.getLastRow() - 1),
      totalVideosLogged: Math.max(0, videoSheet.getLastRow() - 1),
      serverTime: new Date().toISOString()
    }, callback);
  } catch (err) {
    return respond_({ status: 'error', message: err.message }, callback);
  }
}

function respond_(payload, callback) {
  const json = JSON.stringify(payload);
  if (callback && /^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + json + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
