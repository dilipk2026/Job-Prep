(() => {
  "use strict";

  /* -------------------------------------------------------------------------- */
  /*  Google Sheets Connection Config (Hidden from Website UI)                  */
  /*  Paste your deployed Apps Script /exec URL and Google Sheet URL below.     */
  /*  When set here, the website connects automatically without showing any URL */
  /*  input field on the page.                                                  */
  /* -------------------------------------------------------------------------- */
  const SHEET_CONFIG = {
    scriptUrl: "https://script.google.com/macros/s/AKfycbyRBVz5p2yoQFb45L4tQ8TfpJGtRZQZ7myW0I7y-nD7E7AjBMtlhqdryUdzEOtS-kub/exec",
    // Direct Google Sheet link intentionally omitted to restrict website access
  };

  /* -------------------------------------------------------------------------- */
  /*  Constants & Storage Keys                                                  */
  /* -------------------------------------------------------------------------- */
  const DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  const MOCK_ROTATION = ["SSC CGL", "Banking", "Railways"];

  const STORAGE_KEYS = {
    tasksPrefix: "examTracker_tasks_v1_",
    notesPrefix: "examTracker_notes_v2_",
    focusPrefix: "examTracker_focus_v2_",
    theme: "examTracker_theme_v1",
    alarm: "examTracker_alarm_v1",
    alarmLastKey: "examTracker_alarmLastKey_v1",
    taskReminderLastPrefix: "examTracker_remLast_",
    soundPrefs: "examTracker_sound_v2",
    timerPrefs: "examTracker_timerPrefs_v2",
    autoSync: "examTracker_autoSync_v2",
    sheetMeta: "examTracker_sheetMeta_v2",
    lastSync: "examTracker_lastSync_v1",
    syncQueue: "examTracker_syncQueue_v2",
    syncLog: "examTracker_syncLog_v2",
    mockOffset: "examTracker_mockOffset_v1",
    recurringHabits: "examTracker_habits_v3",
  };

  const THEME_META_COLORS = {
    midnight: "#0b0f17",
    light: "#f4f6fb",
    ocean: "#06131a",
    sunset: "#140f0c",
  };

  const RING_RADIUS = 96;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
  const DEFAULT_TITLE = "Unified Exam Study Tracker — SSC CGL, Banking & Railways";
  const AUTO_SYNC_DEBOUNCE_MS = 1500;

  const CORE_SUBJECTS = {
    Monday: {
      title: "Arithmetic Quant",
      topics: "Percentage, Ratio, Profit & Loss, SI/CI, Time & Work",
      short: "Arithmetic Quant",
    },
    Tuesday: {
      title: "Analytical Reasoning",
      topics: "Syllogisms, Inequalities, Blood Relations, Coding-Decoding",
      short: "Analytical Reasoning",
    },
    Wednesday: {
      title: "English Language",
      topics: "Reading Comprehension, Cloze Test, Error Spotting",
      short: "English Language",
    },
    Thursday: {
      title: "Data Interpretation & Advanced Math",
      topics: "30m Banking DI + 30m SSC Geometry/Trig/Algebra",
      short: "DI & Advanced Math",
    },
    Friday: {
      title: "Puzzles & Seating Arrangement",
      topics: "Banking-level floor, box, linear, circular puzzles",
      short: "Puzzles & Seating",
    },
    Saturday: {
      title: "General Science & Static GK",
      topics: "NCERT Science + Polity, History, Static GK",
      short: "Science & Static GK",
    },
  };

  const APPS_SCRIPT_CODE = `/**
 * Unified Exam Study Tracker — Google Apps Script Web App (v5 Complete Cloud Suite)
 *
 * Tabs auto-created & formatted:
 *  - Dashboard:      Live formula summary (Study, Mocks, Current Affairs)
 *  - StudyLog:       Daily progress, focus minutes, notes & task state JSON
 *  - MockScores:     Mock scores, accuracy %, percentile, weak section & Mock URL
 *  - CurrentAffairs: Daily life current affairs log (headline, key fact, category, priority, source)
 *  - AppState:       Cross-device cloud sync for SRS cards, Habits, Exam dates, Quick Links & Mock Links
 *
 * Endpoints:
 *  - doPost(e): Supports study upsert, batch study, mock upsert/batch/delete,
 *               ca upsert/batch/delete, and appstate save.
 *  - doGet(e):  ?action=ping | get | recent | mocks | ca | appstate | ca_feed (live RSS!)
 *               Supports CORS JSON and optional safe JSONP callback fallback.
 *
 * Optional morning automation:
 *  Add a time-driven trigger for autoFetchDailyCAToSheet() in Apps Script Triggers
 *  to auto-log fresh PIB/AIR/RBI headlines every morning!
 */

const SHEET_NAME = 'StudyLog';
const MOCK_SHEET_NAME = 'MockScores';
const CA_SHEET_NAME = 'CurrentAffairs';
const MAG_SHEET_NAME = 'Magazines';
const APP_STATE_SHEET = 'AppState';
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
  'CA ID',
  'Date',
  'Category',
  'Language',
  'Headline',
  'Key Fact / Exam Note',
  'Source URL',
  'Importance',
  'Revised',
  'Synced At'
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

const APP_STATE_HEADERS = ['Key', 'JSON Value', 'Updated At'];

const CA_RSS_FEEDS = [
  { source: 'PIB India', category: 'Govt Schemes', url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3' },
  { source: 'RBI Releases', category: 'Banking & Economy', url: 'https://www.rbi.org.in/pressreleases_rss.xml' },
  { source: 'AIR National', category: 'National News', url: 'https://newsonair.gov.in/National_rss.aspx' }
];

function getOrCreateStudySheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() < HEADERS.length) {
    const r = sheet.getRange(1, 1, 1, HEADERS.length);
    r.setValues([HEADERS]).setFontWeight('bold').setBackground('#1e293b').setFontColor('#f8fafc').setHorizontalAlignment('left');
    sheet.setFrozenRows(1);
    const w = [110, 100, 120, 100, 110, 115, 130, 340, 260, 180, 185];
    for (let i = 0; i < w.length; i++) sheet.setColumnWidth(i + 1, w[i]);
    sheet.getRange('E2:E1000').setNumberFormat('0%');
  }
  return sheet;
}

function getOrCreateMockSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(MOCK_SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(MOCK_SHEET_NAME);
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() < MOCK_HEADERS.length) {
    const r = sheet.getRange(1, 1, 1, MOCK_HEADERS.length);
    r.setValues([MOCK_HEADERS]).setFontWeight('bold').setBackground('#312e81').setFontColor('#f8fafc').setHorizontalAlignment('left');
    sheet.setFrozenRows(1);
    const w = [140, 105, 110, 190, 80, 90, 90, 95, 95, 175, 220, 180];
    for (let i = 0; i < w.length; i++) sheet.setColumnWidth(i + 1, w[i]);
    sheet.getRange('G2:I1000').setNumberFormat('0.0"%"');
  }
  return sheet;
}

function getOrCreateCASheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CA_SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(CA_SHEET_NAME);
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() < CA_HEADERS.length) {
    const r = sheet.getRange(1, 1, 1, CA_HEADERS.length);
    r.setValues([CA_HEADERS]).setFontWeight('bold').setBackground('#0369a1').setFontColor('#f8fafc').setHorizontalAlignment('left');
    sheet.setFrozenRows(1);
    const w = [140, 105, 145, 95, 290, 320, 200, 95, 85, 180];
    for (let i = 0; i < w.length; i++) sheet.setColumnWidth(i + 1, w[i]);
  }
  return sheet;
}

function getOrCreateMagSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(MAG_SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(MAG_SHEET_NAME);
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() < MAG_HEADERS.length) {
    const r = sheet.getRange(1, 1, 1, MAG_HEADERS.length);
    r.setValues([MAG_HEADERS]).setFontWeight('bold').setBackground('#0f766e').setFontColor('#f8fafc').setHorizontalAlignment('left');
    sheet.setFrozenRows(1);
    const w = [140, 250, 130, 120, 100, 150, 260, 180];
    for (let i = 0; i < w.length; i++) sheet.setColumnWidth(i + 1, w[i]);
  }
  return sheet;
}

function getOrCreateAppStateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(APP_STATE_SHEET);
  if (!sheet) sheet = ss.insertSheet(APP_STATE_SHEET);
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() < APP_STATE_HEADERS.length) {
    const r = sheet.getRange(1, 1, 1, APP_STATE_HEADERS.length);
    r.setValues([APP_STATE_HEADERS]).setFontWeight('bold').setBackground('#4c1d95').setFontColor('#f8fafc').setHorizontalAlignment('left');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 160);
    sheet.setColumnWidth(2, 520);
    sheet.setColumnWidth(3, 185);
  }
  return sheet;
}

function getOrCreateDashboard_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let dash = ss.getSheetByName(DASHBOARD_NAME);
  if (!dash) dash = ss.insertSheet(DASHBOARD_NAME, 0);
  if (dash.getLastRow() < 26) {
    dash.clear();
    const rows = [
      ['Unified Exam Study Tracker — Live Dashboard', ''],
      ['Exams', 'SSC CGL • Banking • Railways'],
      ['', ''],
      ['Study Metric', 'Value'],
      ['Total Days Logged', '=COUNTA(' + SHEET_NAME + '!A2:A)'],
      ['Total Tasks Completed', '=SUM(' + SHEET_NAME + '!C2:C)'],
      ['Total Tasks Planned', '=SUM(' + SHEET_NAME + '!D2:D)'],
      ['Overall Completion %', '=IF(B7=0,0,B6/B7)'],
      ['Average Daily Completion %', '=IF(B5=0,0,AVERAGE(' + SHEET_NAME + '!E2:E))'],
      ['Total Focus Minutes', '=SUM(' + SHEET_NAME + '!F2:F)'],
      ['Total Focus Hours', '=ROUND(B10/60,1)'],
      ['Best Daily Focus (min)', '=IF(B5=0,0,MAX(' + SHEET_NAME + '!F2:F))'],
      ['Last Synced Study Entry', '=IF(B5=0,"—",MAX(' + SHEET_NAME + '!A2:A))'],
      ['', ''],
      ['Mock Test Metric', 'Value'],
      ['Total Mocks Logged', '=COUNTA(' + MOCK_SHEET_NAME + '!A2:A)'],
      ['Average Mock Score %', '=IF(B16=0,0,AVERAGE(' + MOCK_SHEET_NAME + '!G2:G))'],
      ['Best Mock Score %', '=IF(B16=0,0,MAX(' + MOCK_SHEET_NAME + '!G2:G))'],
      ['Average Accuracy %', '=IF(B16=0,0,AVERAGE(' + MOCK_SHEET_NAME + '!H2:H))'],
      ['Average Percentile', '=IF(B16=0,0,AVERAGE(' + MOCK_SHEET_NAME + '!I2:I))'],
      ['', ''],
      ['Current Affairs Metric', 'Value'],
      ['Total CA Saved', '=COUNTA(' + CA_SHEET_NAME + '!A2:A)'],
      ['High-Priority CA', '=COUNTIF(' + CA_SHEET_NAME + '!G2:G,"High")'],
      ['CA Revised', '=COUNTIF(' + CA_SHEET_NAME + '!H2:H,"Yes")'],
      ['CA Revised %', '=IF(B23=0,0,B25/B23)']
    ];
    dash.getRange(1, 1, rows.length, 2).setValues(rows);
    dash.getRange('A1:B1').merge().setFontSize(14).setFontWeight('bold').setBackground('#312e81').setFontColor('#f8fafc');
    dash.getRange('A2:B2').merge().setFontColor('#475569').setFontStyle('italic');
    dash.getRange('A4:B4').setFontWeight('bold').setBackground('#1e293b').setFontColor('#f8fafc');
    dash.getRange('A15:B15').setFontWeight('bold').setBackground('#0f766e').setFontColor('#f8fafc');
    dash.getRange('A22:B22').setFontWeight('bold').setBackground('#0369a1').setFontColor('#f8fafc');
    dash.getRange('B8:B9').setNumberFormat('0.0%');
    dash.getRange('B13').setNumberFormat('yyyy-mm-dd');
    dash.getRange('B17:B20').setNumberFormat('0.0"%"');
    dash.getRange('B26').setNumberFormat('0.0%');
    dash.setColumnWidth(1, 260);
    dash.setColumnWidth(2, 170);
  }
  return dash;
}

function rowToObject_(rowValues, displayDate) {
  let tasks = null;
  const rawJson = String(rowValues[9] || '').trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (Array.isArray(parsed)) tasks = parsed;
    } catch (err) { tasks = null; }
  }
  return {
    date: displayDate || String(rowValues[0] || '').trim(),
    day: String(rowValues[1] || '').trim(),
    completedCount: Number(rowValues[2]) || 0,
    totalCount: Number(rowValues[3]) || 0,
    completionPct: totalPctNumber_(rowValues[2], rowValues[3]),
    studyMinutes: Number(rowValues[5]) || 0,
    mockExam: String(rowValues[6] || '').trim(),
    tasksSummary: String(rowValues[7] || ''),
    notes: String(rowValues[8] || ''),
    tasks: tasks,
    lastSyncedAt: String(rowValues[10] || '')
  };
}

function mockRowToObject_(rowValues, displayDate) {
  return {
    id: String(rowValues[0] || '').trim(),
    date: displayDate || String(rowValues[1] || '').trim(),
    exam: String(rowValues[2] || '').trim(),
    testName: String(rowValues[3] || '').trim(),
    score: Number(rowValues[4]) || 0,
    maxScore: Number(rowValues[5]) || 100,
    scorePct: Number(rowValues[6]) || 0,
    accuracy: Number(rowValues[7]) || 0,
    percentile: Number(rowValues[8]) || 0,
    weakSection: String(rowValues[9] || '').trim(),
    mockUrl: String(rowValues[10] || '').trim(),
    syncedAt: String(rowValues[11] || '')
  };
}

function caRowToObject_(rowValues, displayDate) {
  return {
    id: String(rowValues[0] || '').trim(),
    date: displayDate || String(rowValues[1] || '').trim(),
    category: String(rowValues[2] || '').trim(),
    language: String(rowValues[3] || 'English').trim(),
    headline: String(rowValues[4] || '').trim(),
    keyFact: String(rowValues[5] || '').trim(),
    sourceUrl: String(rowValues[6] || '').trim(),
    importance: String(rowValues[7] || 'Medium').trim(),
    revised: String(rowValues[8] || '').toLowerCase() === 'yes',
    syncedAt: String(rowValues[9] || '')
  };
}

function magRowToObject_(rowValues) {
  return {
    id: String(rowValues[0] || '').trim(),
    title: String(rowValues[1] || '').trim(),
    monthYear: String(rowValues[2] || '').trim(),
    exam: String(rowValues[3] || 'UPSC / IAS').trim(),
    language: String(rowValues[4] || 'English').trim(),
    publisher: String(rowValues[5] || '').trim(),
    url: String(rowValues[6] || '').trim(),
    syncedAt: String(rowValues[7] || '')
  };
}

function totalPctNumber_(done, total) {
  const t = Number(total) || 0;
  const d = Number(done) || 0;
  return t > 0 ? Math.round((d / t) * 100) : 0;
}

function deleteRowById_(sheet, idColIndex, targetId) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1 || !targetId) return false;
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
  const date = String(data.date || '').trim();
  if (!date) throw new Error('Missing date field');
  const day = String(data.day || '').trim();
  const completedCount = Number(data.completedCount) || 0;
  const totalCount = Number(data.totalCount) || 0;
  const completionRatio = totalCount > 0 ? completedCount / totalCount : 0;
  const studyMinutes = Math.max(0, Math.round(Number(data.studyMinutes) || 0));
  const mockExam = String(data.mockExam || '').trim();
  const tasksSummary = String(data.tasksSummary || '');
  const notes = String(data.notes || '');
  const tasksJson = typeof data.tasksJson === 'string'
    ? data.tasksJson
    : (Array.isArray(data.tasks) ? JSON.stringify(data.tasks) : '');
  const syncedAt = new Date().toISOString();
  const rowValues = [date, day, completedCount, totalCount, completionRatio, studyMinutes, mockExam, tasksSummary, notes, tasksJson, syncedAt];

  const lastRow = sheet.getLastRow();
  let existingRow = -1;
  if (lastRow > 1) {
    const dates = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    for (let i = 0; i < dates.length; i++) {
      if (String(dates[i][0]).trim() === date) { existingRow = i + 2; break; }
    }
  }
  if (existingRow !== -1) {
    sheet.getRange(existingRow, 1, 1, rowValues.length).setValues([rowValues]);
    return { action: 'updated', row: existingRow, date: date, syncedAt: syncedAt };
  }
  sheet.appendRow(rowValues);
  return { action: 'appended', row: sheet.getLastRow(), date: date, syncedAt: syncedAt };
}

function upsertMockRow_(mockSheet, mock) {
  const id = String(mock.id || ('mock_' + Date.now())).trim();
  const date = String(mock.date || '').trim();
  const exam = String(mock.exam || '').trim();
  const testName = String(mock.testName || '').trim();
  const score = Number(mock.score) || 0;
  const maxScore = Math.max(1, Number(mock.maxScore) || 100);
  const scorePct = Math.round((score / maxScore) * 1000) / 10;
  const accuracy = Number(mock.accuracy) || 0;
  const percentile = Number(mock.percentile) || 0;
  const weakSection = String(mock.weakSection || '').trim();
  const mockUrl = String(mock.mockUrl || '').trim();
  const syncedAt = new Date().toISOString();
  const rowValues = [id, date, exam, testName, score, maxScore, scorePct, accuracy, percentile, weakSection, mockUrl, syncedAt];

  const lastRow = mockSheet.getLastRow();
  let existingRow = -1;
  if (lastRow > 1) {
    const ids = mockSheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === id) { existingRow = i + 2; break; }
    }
  }
  if (existingRow !== -1) {
    mockSheet.getRange(existingRow, 1, 1, rowValues.length).setValues([rowValues]);
    return { action: 'updated', row: existingRow, id: id };
  }
  mockSheet.appendRow(rowValues);
  return { action: 'appended', row: mockSheet.getLastRow(), id: id };
}

function upsertCARow_(caSheet, item) {
  const id = String(item.id || ('ca_' + Date.now())).trim();
  const date = String(item.date || '').trim();
  const category = String(item.category || 'National News').trim();
  const language = String(item.language || 'English').trim();
  const headline = String(item.headline || '').trim();
  const keyFact = String(item.keyFact || '').trim();
  const sourceUrl = String(item.sourceUrl || '').trim();
  const importance = String(item.importance || 'Medium').trim();
  const revised = item.revised ? 'Yes' : 'No';
  const syncedAt = new Date().toISOString();
  const rowValues = [id, date, category, language, headline, keyFact, sourceUrl, importance, revised, syncedAt];

  const lastRow = caSheet.getLastRow();
  let existingRow = -1;
  if (lastRow > 1) {
    const ids = caSheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === id) { existingRow = i + 2; break; }
    }
  }
  if (existingRow !== -1) {
    caSheet.getRange(existingRow, 1, 1, rowValues.length).setValues([rowValues]);
    return { action: 'updated', row: existingRow, id: id };
  }
  caSheet.appendRow(rowValues);
  return { action: 'appended', row: caSheet.getLastRow(), id: id };
}

function upsertMagRow_(magSheet, mag) {
  const id = String(mag.id || ('mag_' + Date.now())).trim();
  const title = String(mag.title || '').trim();
  const monthYear = String(mag.monthYear || '').trim();
  const exam = String(mag.exam || 'UPSC / IAS').trim();
  const language = String(mag.language || 'English').trim();
  const publisher = String(mag.publisher || '').trim();
  const url = String(mag.url || '').trim();
  const syncedAt = new Date().toISOString();
  const rowValues = [id, title, monthYear, exam, language, publisher, url, syncedAt];

  const lastRow = magSheet.getLastRow();
  let existingRow = -1;
  if (lastRow > 1) {
    const ids = magSheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === id) { existingRow = i + 2; break; }
    }
  }
  if (existingRow !== -1) {
    magSheet.getRange(existingRow, 1, 1, rowValues.length).setValues([rowValues]);
    return { action: 'updated', row: existingRow, id: id };
  }
  magSheet.appendRow(rowValues);
  return { action: 'appended', row: magSheet.getLastRow(), id: id };
}

function upsertAppStateKey_(sheet, key, valueObj) {
  const nowIso = new Date().toISOString();
  const jsonStr = typeof valueObj === 'string' ? valueObj : JSON.stringify(valueObj);
  const lastRow = sheet.getLastRow();
  let existingRow = -1;
  if (lastRow > 1) {
    const keys = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    for (let i = 0; i < keys.length; i++) {
      if (String(keys[i][0]).trim() === key) { existingRow = i + 2; break; }
    }
  }
  if (existingRow !== -1) {
    sheet.getRange(existingRow, 1, 1, 3).setValues([[key, jsonStr, nowIso]]);
  } else {
    sheet.appendRow([key, jsonStr, nowIso]);
  }
}

function readAllAppState_(sheet) {
  const result = {};
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return result;
  const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  for (let i = 0; i < rows.length; i++) {
    const k = String(rows[i][0] || '').trim();
    if (!k) continue;
    try { result[k] = JSON.parse(String(rows[i][1] || 'null')); }
    catch (err) { result[k] = null; }
  }
  return result;
}

function stripHtml_(str) {
  return String(str || '').replace(/<[^>]*>/g, ' ').replace(/\\s+/g, ' ').trim();
}

function fetchLiveCAFeed_(forceRefresh) {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'examprep_ca_feed_v5';
  if (!forceRefresh) {
    const cached = cache.get(cacheKey);
    if (cached) {
      try { return JSON.parse(cached); } catch (err) { /* ignore */ }
    }
  }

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
      const root = xml.getRootElement();
      const channel = root.getChild('channel');
      if (!channel) continue;
      const entries = channel.getChildren('item');
      const take = Math.min(8, entries.length);
      for (let i = 0; i < take; i++) {
        const entry = entries[i];
        const title = stripHtml_(entry.getChildText('title'));
        const summary = stripHtml_(entry.getChildText('description')).slice(0, 220);
        const link = String(entry.getChildText('link') || '').trim();
        const pubRaw = String(entry.getChildText('pubDate') || '').trim();
        let dateIso = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Kolkata', 'yyyy-MM-dd');
        if (pubRaw) {
          const parsed = new Date(pubRaw);
          if (!isNaN(parsed.getTime())) {
            dateIso = Utilities.formatDate(parsed, Session.getScriptTimeZone() || 'Asia/Kolkata', 'yyyy-MM-dd');
          }
        }
        if (title) {
          items.push({
            id: 'feed_' + f + '_' + i + '_' + dateIso,
            date: dateIso,
            source: feed.source,
            category: feed.category,
            headline: title,
            keyFact: summary,
            sourceUrl: link
          });
        }
      }
    } catch (err) {
      errors.push(feed.source + ': ' + err.message);
    }
  }

  const out = { items: items, errors: errors, fetchedAt: new Date().toISOString() };
  try {
    const serialized = JSON.stringify(out);
    if (serialized.length < 95000) cache.put(cacheKey, serialized, 1800); // 30 mins
  } catch (err) { /* ignore cache size */ }
  return out;
}

/** Optional: Run daily via Apps Script Time-Driven Trigger to auto-log top headlines */
function autoFetchDailyCAToSheet() {
  const caSheet = getOrCreateCASheet_();
  const feed = fetchLiveCAFeed_(true);
  const top = feed.items.slice(0, 10);
  for (let i = 0; i < top.length; i++) {
    upsertCARow_(caSheet, {
      id: top[i].id,
      date: top[i].date,
      category: top[i].category,
      headline: top[i].headline,
      keyFact: top[i].keyFact,
      sourceUrl: top[i].sourceUrl,
      importance: 'Medium',
      revised: false
    });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(raw);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateStudySheet_();
    const mockSheet = getOrCreateMockSheet_();
    const caSheet = getOrCreateCASheet_();
    const magSheet = getOrCreateMagSheet_();
    const appStateSheet = getOrCreateAppStateSheet_();
    getOrCreateDashboard_();

    if (payload.type === 'mag' && payload.mag) {
      const mRes = upsertMagRow_(magSheet, payload.mag);
      return respond_({ status: 'ok', type: 'mag', action: mRes.action, row: mRes.row, id: mRes.id }, null);
    }

    if (payload.type === 'mag_delete' && payload.id) {
      const removed = deleteRowById_(magSheet, 1, payload.id);
      return respond_({ status: 'ok', type: 'mag_delete', removed: removed, id: payload.id }, null);
    }

    if (payload.type === 'appstate' && payload.data && typeof payload.data === 'object') {
      const keys = Object.keys(payload.data);
      for (let i = 0; i < keys.length; i++) {
        upsertAppStateKey_(appStateSheet, keys[i], payload.data[keys[i]]);
      }
      return respond_({ status: 'ok', type: 'appstate', keys: keys }, null);
    }

    if (payload.type === 'mock_delete' && payload.id) {
      const removed = deleteRowById_(mockSheet, 1, payload.id);
      return respond_({ status: 'ok', type: 'mock_delete', removed: removed, id: payload.id }, null);
    }

    if (payload.type === 'ca_delete' && payload.id) {
      const removed = deleteRowById_(caSheet, 1, payload.id);
      return respond_({ status: 'ok', type: 'ca_delete', removed: removed, id: payload.id }, null);
    }

    if (payload.type === 'ca' && payload.item) {
      const caRes = upsertCARow_(caSheet, payload.item);
      return respond_({ status: 'ok', type: 'ca', action: caRes.action, row: caRes.row, id: caRes.id }, null);
    }

    if (payload.type === 'ca_batch' && Array.isArray(payload.items)) {
      const results = [];
      for (let i = 0; i < payload.items.length; i++) {
        if (payload.items[i] && payload.items[i].headline) results.push(upsertCARow_(caSheet, payload.items[i]));
      }
      return respond_({ status: 'ok', type: 'ca_batch', count: results.length }, null);
    }

    if (payload.type === 'mock' && payload.mock) {
      const mockRes = upsertMockRow_(mockSheet, payload.mock);
      return respond_({ status: 'ok', type: 'mock', action: mockRes.action, row: mockRes.row, id: mockRes.id }, null);
    }

    if (payload.type === 'mocks_batch' && Array.isArray(payload.mocks)) {
      const results = [];
      for (let i = 0; i < payload.mocks.length; i++) {
        if (payload.mocks[i] && payload.mocks[i].date) results.push(upsertMockRow_(mockSheet, payload.mocks[i]));
      }
      return respond_({ status: 'ok', type: 'mocks_batch', count: results.length }, null);
    }

    if (Array.isArray(payload.entries)) {
      const results = [];
      for (let i = 0; i < payload.entries.length; i++) {
        if (payload.entries[i] && payload.entries[i].date) results.push(upsertRow_(sheet, payload.entries[i]));
      }
      return respond_({ status: 'ok', mode: 'batch', count: results.length }, null);
    }

    const result = upsertRow_(sheet, payload);
    return respond_({ status: 'ok', action: result.action, row: result.row, date: result.date, syncedAt: result.syncedAt, spreadsheetName: ss.getName() }, null);
  } catch (err) {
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
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateStudySheet_();
    const mockSheet = getOrCreateMockSheet_();
    const caSheet = getOrCreateCASheet_();
    const magSheet = getOrCreateMagSheet_();
    const appStateSheet = getOrCreateAppStateSheet_();
    getOrCreateDashboard_();

    const totalDaysLogged = Math.max(0, sheet.getLastRow() - 1);
    const totalMocksLogged = Math.max(0, mockSheet.getLastRow() - 1);
    const totalCALogged = Math.max(0, caSheet.getLastRow() - 1);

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
      const force = String(params.refresh || '') === '1';
      const feed = fetchLiveCAFeed_(force);
      return respond_({ status: 'ok', items: feed.items, errors: feed.errors, fetchedAt: feed.fetchedAt }, callback);
    }

    if (action === 'appstate') {
      return respond_({ status: 'ok', data: readAllAppState_(appStateSheet), spreadsheetName: ss.getName() }, callback);
    }

    if (action === 'ca') {
      const items = [];
      const cLast = caSheet.getLastRow();
      if (cLast > 1) {
        const dDates = caSheet.getRange(2, 2, cLast - 1, 1).getDisplayValues();
        const vals = caSheet.getRange(2, 1, cLast - 1, CA_HEADERS.length).getValues();
        for (let i = 0; i < vals.length; i++) items.push(caRowToObject_(vals[i], String(dDates[i][0]).trim()));
        items.sort(function(a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
      }
      return respond_({ status: 'ok', totalCALogged: totalCALogged, items: items, spreadsheetName: ss.getName() }, callback);
    }

    if (action === 'mocks') {
      const mocks = [];
      const mLast = mockSheet.getLastRow();
      if (mLast > 1) {
        const dDates = mockSheet.getRange(2, 2, mLast - 1, 1).getDisplayValues();
        const vals = mockSheet.getRange(2, 1, mLast - 1, MOCK_HEADERS.length).getValues();
        for (let i = 0; i < vals.length; i++) mocks.push(mockRowToObject_(vals[i], String(dDates[i][0]).trim()));
        mocks.sort(function(a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
      }
      return respond_({ status: 'ok', totalMocksLogged: totalMocksLogged, mocks: mocks, spreadsheetName: ss.getName() }, callback);
    }

    if (action === 'get' && params.date) {
      const targetDate = String(params.date).trim();
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        const displayDates = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
        const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
        for (let i = 0; i < displayDates.length; i++) {
          if (String(displayDates[i][0]).trim() === targetDate) {
            return respond_({ status: 'ok', found: true, entry: rowToObject_(values[i], String(displayDates[i][0]).trim()), spreadsheetName: ss.getName() }, callback);
          }
        }
      }
      return respond_({ status: 'ok', found: false, date: targetDate, spreadsheetName: ss.getName() }, callback);
    }

    if (action === 'recent') {
      const limit = Math.min(90, Math.max(1, Number(params.limit) || 30));
      const entries = [];
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        const displayDates = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
        const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
        for (let i = 0; i < values.length; i++) entries.push(rowToObject_(values[i], String(displayDates[i][0]).trim()));
        entries.sort(function(a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
      }
      return respond_({ status: 'ok', totalDaysLogged: totalDaysLogged, totalMocksLogged: totalMocksLogged, totalCALogged: totalCALogged, entries: entries.slice(0, limit), spreadsheetName: ss.getName() }, callback);
    }

    return respond_({
      status: 'ok',
      version: 6,
      message: 'Real-time Study Tracker Web App v6 (StudyLog + MockScores + CurrentAffairs + AppState + Live RSS) is connected.',
      spreadsheetName: ss.getName(),
      sheetName: SHEET_NAME,
      totalDaysLogged: totalDaysLogged,
      totalMocksLogged: totalMocksLogged,
      totalCALogged: totalCALogged,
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
}`;

  /* -------------------------------------------------------------------------- */
  /*  Safe Storage Helpers                                                      */
  /* -------------------------------------------------------------------------- */
  const storage = {
    get(key, fallback = null) {
      try {
        const value = window.localStorage.getItem(key);
        return value === null ? fallback : value;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
    getJSON(key, fallback = null) {
      const raw = this.get(key, null);
      if (raw === null) return fallback;
      try {
        return JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    setJSON(key, value) {
      try {
        return this.set(key, JSON.stringify(value));
      } catch {
        return false;
      }
    },
    keysWithPrefix(prefix) {
      const out = [];
      try {
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith(prefix)) out.push(k);
        }
      } catch {
        // Ignore restricted storage
      }
      return out;
    },
  };

  /* -------------------------------------------------------------------------- */
  /*  Date & Schedule Builders                                                  */
  /* -------------------------------------------------------------------------- */
  function getDayNameFromDate(dateObj) {
    const jsDay = dateObj.getDay();
    return jsDay === 0 ? "Sunday" : DAYS[jsDay - 1];
  }

  function formatDateISO(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatPrettyDate(dateObj) {
    try {
      return dateObj.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    } catch {
      return formatDateISO(dateObj);
    }
  }

  function formatShortTime(dateObj = new Date()) {
    return dateObj.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  function getDateForWeekdayInCurrentWeek(targetDayName) {
    const today = new Date();
    const todayIndex = DAYS.indexOf(getDayNameFromDate(today));
    const targetIndex = DAYS.indexOf(targetDayName);
    const result = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    result.setDate(result.getDate() + (targetIndex - todayIndex));
    return result;
  }

  function getISOWeekNumber(dateObj) {
    const temp = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
    const dayNum = temp.getUTCDay() || 7;
    temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
    return Math.ceil((((temp - yearStart) / 86400000) + 1) / 7);
  }

  function getSundayMockExam(sundayDate) {
    const offset = Number(storage.get(STORAGE_KEYS.mockOffset, "0")) || 0;
    const weekNum = getISOWeekNumber(sundayDate);
    const idx = ((weekNum - 1 + offset) % MOCK_ROTATION.length + MOCK_ROTATION.length) % MOCK_ROTATION.length;
    return MOCK_ROTATION[idx];
  }

  function getScheduleForDay(dayName, dateObj) {
    if (dayName === "Sunday") {
      const mockExam = getSundayMockExam(dateObj);
      return {
        isSunday: true,
        totalLabel: "6-Hour Power Schedule",
        shortTotal: "6h Power",
        totalMinutes: 360,
        focusSummary: `Mock Rotation: ${mockExam}`,
        mockExam,
        slots: [
          {
            id: "sun-block-1",
            timeRange: "Block 1 (0:00 – 2:00)",
            durationMin: 120,
            category: "Mock Test",
            badgeClass: "badge-amber",
            title: "Full-Length Mock Test & Deep Analysis",
            description: `This week: ${mockExam} (Weekly rotation: SSC CGL, Banking, Railways). Attempt strictly under exam conditions, then analyze every mistake.`,
            mockExam,
          },
          {
            id: "sun-block-2",
            timeRange: "Block 2 (2:00 – 4:00)",
            durationMin: 120,
            category: "Differentiators",
            badgeClass: "badge-purple",
            title: "Exam-Specific Differentiators",
            description: "45m SSC Adv. Math + 45m Bank Mains Puzzles/DI + 30m Railway Science.",
          },
          {
            id: "sun-block-3",
            timeRange: "Block 3 (4:00 – 6:00)",
            durationMin: 120,
            category: "Consolidation",
            badgeClass: "badge-emerald",
            title: "Weekly Revision & Consolidation",
            description: "60m Weekly CA quiz + 60m mistake notebook re-solving.",
          },
        ],
      };
    }

    const core = CORE_SUBJECTS[dayName];
    const isVocabDay = dayName === "Monday" || dayName === "Wednesday" || dayName === "Friday";
    const alternatingLabel = isVocabDay
      ? "English Vocab (15m)"
      : "General Science One-Liners (15m)";

    return {
      isSunday: false,
      totalLabel: "2 Hours Daily",
      shortTotal: "2h Daily",
      totalMinutes: 120,
      focusSummary: core.short,
      mockExam: "",
      slots: [
        {
          id: `${dayName.toLowerCase()}-ca`,
          timeRange: "0:00 – 0:25",
          durationMin: 25,
          category: "Current Affairs",
          badgeClass: "badge-sky",
          title: "Daily Current Affairs & GK",
          description: "National news, government schemes, banking & economy updates.",
        },
        {
          id: `${dayName.toLowerCase()}-core`,
          timeRange: "0:25 – 1:25",
          durationMin: 60,
          category: "Core Subject",
          badgeClass: "badge-indigo",
          title: core.title,
          description: core.topics,
        },
        {
          id: `${dayName.toLowerCase()}-speed`,
          timeRange: "1:25 – 1:50",
          durationMin: 25,
          category: isVocabDay ? "Speed & Vocab" : "Speed & Science",
          badgeClass: "badge-amber",
          title: `Speed Math + ${alternatingLabel}`,
          description: isVocabDay
            ? "10m calculation drills (tables, squares, cubes, fractions) + 15m English Vocab (synonyms, idioms, one-word)."
            : "10m calculation drills (tables, squares, cubes, fractions) + 15m General Science one-liners.",
        },
        {
          id: `${dayName.toLowerCase()}-quiz`,
          timeRange: "1:50 – 2:00",
          durationMin: 10,
          category: "Mini-Quiz",
          badgeClass: "badge-emerald",
          title: "Sectional Mini-Quiz",
          description: "Timed 10-minute rapid practice quiz on today's focus topic.",
        },
      ],
    };
  }

  function createDefaultTasksForDay(dayName, dateObj) {
    const schedule = getScheduleForDay(dayName, dateObj);
    return schedule.slots.map((slot) => ({
      id: `sched_${slot.id}`,
      slotId: slot.id,
      text: slot.title,
      details: `${slot.timeRange} • ${slot.description}`,
      durationMin: slot.durationMin,
      category: slot.category,
      badgeClass: slot.badgeClass,
      completed: false,
      isCustom: false,
    }));
  }

  function formatDurationLabel(minutes) {
    const safe = Math.max(0, Math.round(Number(minutes) || 0));
    if (safe >= 60) {
      const h = Math.floor(safe / 60);
      const m = safe % 60;
      return m === 0 ? `${h}h` : `${h}h ${m}m`;
    }
    return `${safe}m`;
  }

  function formatClock(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    const mm = String(mins).padStart(2, "0");
    const ss = String(secs).padStart(2, "0");
    if (hrs > 0) {
      return `${String(hrs).padStart(2, "0")}:${mm}:${ss}`;
    }
    return `${mm}:${ss}`;
  }

  /* -------------------------------------------------------------------------- */
  /*  Web Audio Alarm Synthesizer (3 Selectable Tones + Volume)                 */
  /* -------------------------------------------------------------------------- */
  const alarmAudio = {
    ctx: null,
    intervalId: null,
    playing: false,

    ensureContext() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    playPattern(toneType = "chime", volumePct = 65) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const vol = Math.max(0.05, Math.min(0.6, (Number(volumePct) || 65) / 100 * 0.45));
      const now = ctx.currentTime;

      let notes;
      let wave = "triangle";
      if (toneType === "beep") {
        wave = "square";
        notes = [
          { freq: 920, start: 0, duration: 0.14 },
          { freq: 920, start: 0.24, duration: 0.14 },
          { freq: 920, start: 0.48, duration: 0.2 },
        ];
      } else if (toneType === "bell") {
        wave = "sine";
        notes = [
          { freq: 783.99, start: 0, duration: 0.45 },
          { freq: 1567.98, start: 0, duration: 0.3 },
          { freq: 1046.5, start: 0.38, duration: 0.55 },
        ];
      } else {
        wave = "triangle";
        notes = [
          { freq: 880, start: 0, duration: 0.18 },
          { freq: 1174.66, start: 0.22, duration: 0.18 },
          { freq: 1318.51, start: 0.44, duration: 0.26 },
        ];
      }

      notes.forEach((n) => {
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = wave;
          osc.frequency.setValueAtTime(n.freq, now + n.start);

          gain.gain.setValueAtTime(0.0001, now + n.start);
          gain.gain.exponentialRampToValueAtTime(vol, now + n.start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.duration);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + n.start);
          osc.stop(now + n.start + n.duration + 0.03);
        } catch {
          // Ignore transient audio scheduling issues
        }
      });
    },

    start() {
      if (this.playing) return;
      this.playing = true;
      const playNow = () => {
        if (!this.playing) return;
        this.playPattern(state.sound.tone, state.sound.volume);
      };
      playNow();
      this.intervalId = window.setInterval(playNow, 1300);
    },

    stop() {
      this.playing = false;
      if (this.intervalId !== null) {
        window.clearInterval(this.intervalId);
        this.intervalId = null;
      }
    },
  };

  /* -------------------------------------------------------------------------- */
  /*  Application State                                                         */
  /* -------------------------------------------------------------------------- */
  const state = {
    selectedDay: getDayNameFromDate(new Date()),
    theme: storage.get(STORAGE_KEYS.theme, "midnight"),
    taskFilter: "all", // 'all' | 'pending' | 'completed' | 'reminders'
    editingReminderTaskId: null,
    activeAlertTask: null,
    snoozeTimeoutId: null,
    draggedTaskId: null,
    pomo: {
      mode: "block", // 'block' | 'pomo25' | 'pomo50'
      phase: "focus", // 'focus' | 'break'
    },
    habits: storage.getJSON(STORAGE_KEYS.recurringHabits, []),
    tasks: [],
    notes: "",
    focusMinutes: 0,
    timer: {
      slotId: null,
      label: "Daily Current Affairs & GK",
      totalSeconds: 25 * 60,
      remainingSeconds: 25 * 60,
      status: "idle", // 'idle' | 'running' | 'paused' | 'finished'
      endTimeMs: null,
      intervalId: null,
    },
    timerPrefs: storage.getJSON(STORAGE_KEYS.timerPrefs, { autoCheckOnComplete: true }),
    alarm: storage.getJSON(STORAGE_KEYS.alarm, { time: "06:30", enabled: false }),
    sound: storage.getJSON(STORAGE_KEYS.soundPrefs, { tone: "chime", volume: 65 }),
    sync: {
      autoSync: storage.get(STORAGE_KEYS.autoSync, "true") !== "false",
      status: "off", // 'off' | 'idle' | 'syncing' | 'synced' | 'queued' | 'error'
      debounceId: null,
      notesDebounceId: null,
      inFlight: false,
      queue: storage.getJSON(STORAGE_KEYS.syncQueue, []),
      log: storage.getJSON(STORAGE_KEYS.syncLog, []),
      sheetMeta: storage.getJSON(STORAGE_KEYS.sheetMeta, null),
    },
    toastTimeoutId: null,
  };

  /* -------------------------------------------------------------------------- */
  /*  DOM References                                                            */
  /* -------------------------------------------------------------------------- */
  const el = {
    headerSyncPill: document.getElementById("headerSyncPill"),
    headerSyncPillText: document.getElementById("headerSyncPillText"),
    liveClockText: document.getElementById("liveClockText"),
    liveDateText: document.getElementById("liveDateText"),
    themeSelect: document.getElementById("themeSelect"),
    daySelect: document.getElementById("daySelect"),
    todayBtn: document.getElementById("todayBtn"),
    openGuideHeaderBtn: document.getElementById("openGuideHeaderBtn"),
    previewBanner: document.getElementById("previewBanner"),
    previewDayLabel: document.getElementById("previewDayLabel"),
    previewDateLabel: document.getElementById("previewDateLabel"),
    previewReturnBtn: document.getElementById("previewReturnBtn"),

    statDayName: document.getElementById("statDayName"),
    statDayBadge: document.getElementById("statDayBadge"),
    statFocusText: document.getElementById("statFocusText"),
    statProgressCount: document.getElementById("statProgressCount"),
    statProgressPct: document.getElementById("statProgressPct"),
    statProgressBar: document.getElementById("statProgressBar"),
    statProgressBarTrack: document.getElementById("statProgressBarTrack"),
    statFocusedMinutes: document.getElementById("statFocusedMinutes"),
    statStreakBadge: document.getElementById("statStreakBadge"),
    statWeekCompleted: document.getElementById("statWeekCompleted"),
    statAlarmTime: document.getElementById("statAlarmTime"),
    statNotifBadge: document.getElementById("statNotifBadge"),
    statAlarmHint: document.getElementById("statAlarmHint"),

    scheduleSubtitle: document.getElementById("scheduleSubtitle"),
    scheduleTotalPill: document.getElementById("scheduleTotalPill"),
    scheduleList: document.getElementById("scheduleList"),

    todoRemindersBadge: document.getElementById("todoRemindersBadge"),
    resetScheduleTasksBtn: document.getElementById("resetScheduleTasksBtn"),
    addTaskForm: document.getElementById("addTaskForm"),
    customTaskInput: document.getElementById("customTaskInput"),
    customTaskDuration: document.getElementById("customTaskDuration"),
    customTaskReminder: document.getElementById("customTaskReminder"),
    customTaskRepeat: document.getElementById("customTaskRepeat"),
    recurringHabitsStrip: document.getElementById("recurringHabitsStrip"),
    filterCountAll: document.getElementById("filterCountAll"),
    filterCountPending: document.getElementById("filterCountPending"),
    filterCountCompleted: document.getElementById("filterCountCompleted"),
    filterCountReminders: document.getElementById("filterCountReminders"),
    todoList: document.getElementById("todoList"),
    todoEmptyState: document.getElementById("todoEmptyState"),

    dailyNotesInput: document.getElementById("dailyNotesInput"),
    notesSavedBadge: document.getElementById("notesSavedBadge"),

    weeklySummaryStat: document.getElementById("weeklySummaryStat"),
    weeklyChart: document.getElementById("weeklyChart"),
    weeklyOverviewGrid: document.getElementById("weeklyOverviewGrid"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),

    timerCard: document.getElementById("timerCard"),
    pomodoroStatusBanner: document.getElementById("pomodoroStatusBanner"),
    timerActiveSlot: document.getElementById("timerActiveSlot"),
    timerStateBadge: document.getElementById("timerStateBadge"),
    timerRingProgress: document.getElementById("timerRingProgress"),
    timerDisplay: document.getElementById("timerDisplay"),
    timerDurationMeta: document.getElementById("timerDurationMeta"),
    timerMinus5Btn: document.getElementById("timerMinus5Btn"),
    timerPlus5Btn: document.getElementById("timerPlus5Btn"),
    timerStartBtn: document.getElementById("timerStartBtn"),
    timerPauseBtn: document.getElementById("timerPauseBtn"),
    timerResetBtn: document.getElementById("timerResetBtn"),
    autoCheckOnCompleteToggle: document.getElementById("autoCheckOnCompleteToggle"),

    requestNotifBtn: document.getElementById("requestNotifBtn"),
    notifStatusText: document.getElementById("notifStatusText"),
    alarmEnabledToggle: document.getElementById("alarmEnabledToggle"),
    alarmTimeInput: document.getElementById("alarmTimeInput"),
    saveAlarmBtn: document.getElementById("saveAlarmBtn"),
    alarmSoundSelect: document.getElementById("alarmSoundSelect"),
    alarmVolumeRange: document.getElementById("alarmVolumeRange"),
    alarmStatusText: document.getElementById("alarmStatusText"),
    testAlarmBtn: document.getElementById("testAlarmBtn"),

    syncCard: document.getElementById("syncCard"),
    syncConfigBadge: document.getElementById("syncConfigBadge"),
    autoSyncToggle: document.getElementById("autoSyncToggle"),
    autoSyncHint: document.getElementById("autoSyncHint"),
    connectedSheetMeta: document.getElementById("connectedSheetMeta"),
    connectedSheetName: document.getElementById("connectedSheetName"),
    connectedSheetStats: document.getElementById("connectedSheetStats"),
    syncSheetsBtn: document.getElementById("syncSheetsBtn"),
    syncBtnLabel: document.getElementById("syncBtnLabel"),
    testConnectionBtn: document.getElementById("testConnectionBtn"),
    pullFromSheetBtn: document.getElementById("pullFromSheetBtn"),
    syncAllWeekBtn: document.getElementById("syncAllWeekBtn"),
    syncFeedback: document.getElementById("syncFeedback"),
    syncActivityList: document.getElementById("syncActivityList"),
    payloadPreviewCode: document.getElementById("payloadPreviewCode"),
    openGuideBtn: document.getElementById("openGuideBtn"),

    alarmModal: document.getElementById("alarmModal"),
    alarmModalTitle: document.getElementById("alarmModalTitle"),
    alarmModalMessage: document.getElementById("alarmModalMessage"),
    alarmModalMeta: document.getElementById("alarmModalMeta"),
    alarmStartTimerBtn: document.getElementById("alarmStartTimerBtn"),
    snoozeAlarmBtn: document.getElementById("snoozeAlarmBtn"),
    dismissAlarmBtn: document.getElementById("dismissAlarmBtn"),

    reminderModal: document.getElementById("reminderModal"),
    reminderTaskName: document.getElementById("reminderTaskName"),
    reminderModalTimeInput: document.getElementById("reminderModalTimeInput"),
    closeReminderBtn: document.getElementById("closeReminderBtn"),
    clearReminderBtn: document.getElementById("clearReminderBtn"),
    saveReminderBtn: document.getElementById("saveReminderBtn"),

    guideModal: document.getElementById("guideModal"),
    closeGuideBtn: document.getElementById("closeGuideBtn"),
    copyScriptBtn: document.getElementById("copyScriptBtn"),
    appsScriptCodeBlock: document.getElementById("appsScriptCodeBlock"),

    toast: document.getElementById("toast"),
  };

  /* -------------------------------------------------------------------------- */
  /*  Toast Helper                                                              */
  /* -------------------------------------------------------------------------- */
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.remove("hidden");
    if (state.toastTimeoutId !== null) {
      window.clearTimeout(state.toastTimeoutId);
    }
    state.toastTimeoutId = window.setTimeout(() => {
      el.toast.classList.add("hidden");
    }, 2800);
  }

  /* -------------------------------------------------------------------------- */
  /*  Per-Day Persistence (Tasks, Notes, Focus Minutes)                         */
  /* -------------------------------------------------------------------------- */
  function getTasksKey(dateISO) {
    return `${STORAGE_KEYS.tasksPrefix}${dateISO}`;
  }
  function getNotesKey(dateISO) {
    return `${STORAGE_KEYS.notesPrefix}${dateISO}`;
  }
  function getFocusKey(dateISO) {
    return `${STORAGE_KEYS.focusPrefix}${dateISO}`;
  }

  function habitAppliesToDay(habit, dayName) {
    if (!habit || !habit.repeat || habit.repeat === "none") return false;
    if (habit.repeat === "daily") return true;
    if (habit.repeat === "mon-sat") return dayName !== "Sunday";
    if (habit.repeat === "weekdays") return !["Saturday", "Sunday"].includes(dayName);
    if (habit.repeat === "sunday") return dayName === "Sunday";
    return false;
  }

  function mergeRecurringHabitsIntoTasks(tasks, dayName) {
    const existingIds = new Set(tasks.map((t) => t.habitId).filter(Boolean));
    let changed = false;
    const next = [...tasks];
    state.habits.forEach((h) => {
      if (habitAppliesToDay(h, dayName) && !existingIds.has(h.id)) {
        next.push({
          id: `habit_${h.id}_${dayName}`,
          habitId: h.id,
          slotId: null,
          text: h.text,
          details: `Recurring • ${h.repeat}`,
          durationMin: h.durationMin || null,
          reminderTime: h.reminderTime || null,
          category: "Habit",
          badgeClass: "badge-purple",
          completed: false,
          isCustom: true,
        });
        changed = true;
      }
    });
    return { tasks: next, changed };
  }

  function renderRecurringHabitsStrip() {
    el.recurringHabitsStrip.innerHTML = "";
    if (!Array.isArray(state.habits) || state.habits.length === 0) {
      el.recurringHabitsStrip.classList.add("hidden");
      return;
    }
    el.recurringHabitsStrip.classList.remove("hidden");

    const label = document.createElement("span");
    label.className = "quicklinks-label";
    label.textContent = "Habits:";
    el.recurringHabitsStrip.appendChild(label);

    state.habits.forEach((h) => {
      const chip = document.createElement("span");
      chip.className = "quicklink-chip";
      chip.textContent = `${h.text} (${h.repeat})`;

      const del = document.createElement("button");
      del.type = "button";
      del.className = "quicklink-del";
      del.title = "Remove recurring habit";
      del.textContent = "×";
      del.addEventListener("click", () => {
        state.habits = state.habits.filter((x) => x.id !== h.id);
        storage.setJSON(STORAGE_KEYS.recurringHabits, state.habits);
        renderRecurringHabitsStrip();
        showToast("Recurring habit removed");
      });

      chip.appendChild(del);
      el.recurringHabitsStrip.appendChild(chip);
    });
  }

  function loadDataForDay(dayName) {
    const dateObj = getDateForWeekdayInCurrentWeek(dayName);
    const dateISO = formatDateISO(dateObj);
    const savedTasks = storage.getJSON(getTasksKey(dateISO), null);

    let list = Array.isArray(savedTasks)
      ? savedTasks
      : createDefaultTasksForDay(dayName, dateObj);

    const merged = mergeRecurringHabitsIntoTasks(list, dayName);
    state.tasks = merged.tasks;
    if (!Array.isArray(savedTasks) || merged.changed) {
      storage.setJSON(getTasksKey(dateISO), state.tasks);
    }

    state.notes = storage.get(getNotesKey(dateISO), "");
    state.focusMinutes = Math.max(0, Number(storage.get(getFocusKey(dateISO), "0")) || 0);
  }

  function saveTasksForActiveDay(triggerSync = true) {
    const dateObj = getDateForWeekdayInCurrentWeek(state.selectedDay);
    storage.setJSON(getTasksKey(formatDateISO(dateObj)), state.tasks);
    if (triggerSync) scheduleAutoSync();
    if (window.ExamTrackerV3 && typeof window.ExamTrackerV3.onTasksChanged === "function") {
      window.ExamTrackerV3.onTasksChanged();
    }
  }

  function saveNotesForActiveDay(triggerSync = true) {
    const dateObj = getDateForWeekdayInCurrentWeek(state.selectedDay);
    storage.set(getNotesKey(formatDateISO(dateObj)), state.notes);
    el.notesSavedBadge.textContent = `Saved ${formatShortTime()}`;
    el.notesSavedBadge.className = "badge badge-emerald";
    if (triggerSync) scheduleAutoSync();
  }

  function addFocusMinutesForActiveDay(minutes) {
    const add = Math.max(1, Math.round(Number(minutes) || 0));
    const dateISO = formatDateISO(getDateForWeekdayInCurrentWeek(state.selectedDay));
    state.focusMinutes += add;
    storage.set(getFocusKey(dateISO), String(state.focusMinutes));
  }

  function refreshSundayMockTaskIfPresent() {
    const sundayDate = getDateForWeekdayInCurrentWeek("Sunday");
    const dateISO = formatDateISO(sundayDate);
    const saved = storage.getJSON(getTasksKey(dateISO), null);
    if (!Array.isArray(saved)) return;

    const mockExam = getSundayMockExam(sundayDate);
    const updated = saved.map((task) => {
      if (task.slotId === "sun-block-1" && !task.isCustom) {
        return {
          ...task,
          details: `Block 1 (0:00 – 2:00) • This week: ${mockExam} (Weekly rotation: SSC CGL, Banking, Railways). Attempt strictly under exam conditions, then analyze every mistake.`,
        };
      }
      return task;
    });
    storage.setJSON(getTasksKey(dateISO), updated);
    if (state.selectedDay === "Sunday") {
      state.tasks = updated;
    }
  }

  function getStudyStreak() {
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 90; i++) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      d.setDate(d.getDate() - i);
      const iso = formatDateISO(d);
      const tasks = storage.getJSON(getTasksKey(iso), null);
      const focus = Number(storage.get(getFocusKey(iso), "0")) || 0;
      const hasActivity = (Array.isArray(tasks) && tasks.some((t) => t.completed)) || focus > 0;
      if (hasActivity) {
        streak++;
      } else if (i > 0) {
        // Allow today to still be in progress without breaking yesterday's streak
        break;
      }
    }
    return streak;
  }

  function getWeeklyStats() {
    let totalDone = 0;
    let totalFocus = 0;
    let pctSum = 0;

    const days = DAYS.map((dayName) => {
      const d = getDateForWeekdayInCurrentWeek(dayName);
      const iso = formatDateISO(d);
      const schedule = getScheduleForDay(dayName, d);
      const saved = storage.getJSON(getTasksKey(iso), null);
      const list = Array.isArray(saved) ? saved : createDefaultTasksForDay(dayName, d);
      const done = list.filter((t) => t.completed).length;
      const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
      const focus = Math.max(0, Number(storage.get(getFocusKey(iso), "0")) || 0);

      totalDone += done;
      totalFocus += focus;
      pctSum += pct;

      return { dayName, dateObj: d, dateISO: iso, schedule, done, total: list.length, pct, focus };
    });

    return {
      days,
      totalDone,
      totalFocus,
      avgPct: Math.round(pctSum / DAYS.length),
    };
  }

  function buildPayloadForDay(dayName) {
    const dateObj = getDateForWeekdayInCurrentWeek(dayName);
    const dateISO = formatDateISO(dateObj);
    const schedule = getScheduleForDay(dayName, dateObj);

    const saved = dayName === state.selectedDay
      ? state.tasks
      : (storage.getJSON(getTasksKey(dateISO), null) || createDefaultTasksForDay(dayName, dateObj));

    const notes = dayName === state.selectedDay
      ? state.notes
      : storage.get(getNotesKey(dateISO), "");

    const studyMinutes = dayName === state.selectedDay
      ? state.focusMinutes
      : (Math.max(0, Number(storage.get(getFocusKey(dateISO), "0")) || 0));

    const completedCount = saved.filter((t) => t.completed).length;
    const totalCount = saved.length;
    const tasksSummary = saved
      .map((t) => {
        const mark = t.completed ? "[x]" : "[ ]";
        const dur = t.durationMin ? ` (${t.durationMin}m)` : "";
        const rem = t.reminderTime ? ` @${t.reminderTime}` : "";
        return `${mark} ${t.text}${dur}${rem}`;
      })
      .join("; ");

    return {
      date: dateISO,
      day: dayName,
      completedCount,
      totalCount,
      studyMinutes,
      mockExam: schedule.mockExam || "",
      tasksSummary: tasksSummary || "No tasks logged",
      notes: notes || "",
      tasksJson: JSON.stringify(saved),
    };
  }

  /* -------------------------------------------------------------------------- */
  /*  Real-Time Google Sheets Sync Engine (Two-Way + Retry Queue)               */
  /* -------------------------------------------------------------------------- */
  function getScriptUrl() {
    return String(SHEET_CONFIG.scriptUrl || "").trim();
  }

  function addSyncLog(status, message) {
    const entry = {
      time: formatShortTime(),
      status,
      message,
    };
    state.sync.log = [entry, ...state.sync.log].slice(0, 6);
    storage.setJSON(STORAGE_KEYS.syncLog, state.sync.log);
    renderSyncLog();
  }

  function renderSyncLog() {
    el.syncActivityList.innerHTML = "";
    if (state.sync.log.length === 0) {
      const li = document.createElement("li");
      li.className = "sync-log-item";
      li.textContent = "No sync events yet.";
      el.syncActivityList.appendChild(li);
      return;
    }
    state.sync.log.forEach((item) => {
      const li = document.createElement("li");
      li.className = "sync-log-item";

      const msg = document.createElement("span");
      msg.textContent = item.message;

      const time = document.createElement("span");
      time.className = "sync-log-time";
      time.textContent = item.time;

      li.append(msg, time);
      el.syncActivityList.appendChild(li);
    });
  }

  function updateSyncStatusPill(mode, text) {
    state.sync.status = mode;
    el.headerSyncPill.className = `sync-pill is-${mode}`;
    el.headerSyncPillText.textContent = text;
  }

  function updateConnectedSheetUI() {
    const meta = state.sync.sheetMeta;
    // Strip any previously cached spreadsheetUrl so the Sheet link is never exposed in browser
    if (meta && meta.spreadsheetUrl) {
      delete meta.spreadsheetUrl;
      storage.setJSON(STORAGE_KEYS.sheetMeta, meta);
    }
    if (meta && meta.spreadsheetName) {
      el.connectedSheetName.textContent = meta.spreadsheetName;
      const daysText = typeof meta.totalDaysLogged === "number"
        ? `${meta.totalDaysLogged} day${meta.totalDaysLogged === 1 ? "" : "s"} logged`
        : "Live sync active";
      el.connectedSheetStats.textContent = `${daysText} • Tab: ${meta.sheetName || "StudyLog"} (Restricted)`;
      el.connectedSheetMeta.classList.remove("hidden");
    } else {
      el.connectedSheetMeta.classList.add("hidden");
    }
  }

  function showSyncFeedback(type, message) {
    el.syncFeedback.textContent = message;
    el.syncFeedback.className = `sync-feedback is-${type}`;
    el.syncFeedback.classList.remove("hidden");
  }

  function updateSyncConfigUI() {
    const configured = Boolean(getScriptUrl());
    el.autoSyncToggle.checked = Boolean(state.sync.autoSync);

    if (configured) {
      el.syncConfigBadge.textContent = state.sync.autoSync ? "Live Auto-Sync" : "Manual Sync";
      el.syncConfigBadge.className = `badge ${state.sync.autoSync ? "badge-emerald" : "badge-indigo"}`;
      el.autoSyncHint.textContent = state.sync.autoSync
        ? "Syncs automatically 1.5s after any edit"
        : "Paused — click Sync to push changes";

      const lastSync = storage.getJSON(STORAGE_KEYS.lastSync, null);
      if (state.sync.queue.length > 0) {
        updateSyncStatusPill("queued", `Offline • ${state.sync.queue.length} queued`);
      } else if (lastSync && lastSync.timestamp) {
        updateSyncStatusPill("synced", `Synced ${lastSync.timestamp}`);
      } else {
        updateSyncStatusPill("idle", "Sheets: Connecting");
      }
    } else {
      el.syncConfigBadge.textContent = "Setup Needed";
      el.syncConfigBadge.className = "badge badge-amber";
      el.autoSyncHint.textContent = "Link your Google Sheet inside SHEET_CONFIG in app.js";
      updateSyncStatusPill("off", "Sheets: Off");
    }

    updateConnectedSheetUI();
    renderSyncLog();
  }

  function enqueueOfflinePayload(payload) {
    const filtered = state.sync.queue.filter((p) => p.date !== payload.date);
    filtered.push(payload);
    state.sync.queue = filtered.slice(-14);
    storage.setJSON(STORAGE_KEYS.syncQueue, state.sync.queue);
    updateSyncStatusPill("queued", `Queued (${state.sync.queue.length})`);
  }

  function clearQueueForDate(dateISO) {
    state.sync.queue = state.sync.queue.filter((p) => p.date !== dateISO);
    storage.setJSON(STORAGE_KEYS.syncQueue, state.sync.queue);
  }

  function fetchJsonWithJsonpFallback(url, paramsObj = {}) {
    const query = new URLSearchParams(paramsObj).toString();
    const fullUrl = `${url}${url.includes("?") ? "&" : "?"}${query}`;

    return fetch(fullUrl, { method: "GET", redirect: "follow" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .catch(() => {
        // Fallback: JSONP via <script> tag for strict file:// or CORS contexts
        return new Promise((resolve, reject) => {
          const cbName = `__examSyncCb_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
          const script = document.createElement("script");
          const timeoutId = window.setTimeout(() => {
            cleanup();
            reject(new Error("Connection timed out. Ensure Code.gs v2 is deployed with access 'Anyone'."));
          }, 12000);

          function cleanup() {
            window.clearTimeout(timeoutId);
            delete window[cbName];
            script.remove();
          }

          window[cbName] = (data) => {
            cleanup();
            resolve(data);
          };
          script.onerror = () => {
            cleanup();
            reject(new Error("Could not reach Apps Script Web App."));
          };

          const jsonpUrl = `${fullUrl}${fullUrl.includes("?") ? "&" : "?"}callback=${cbName}`;
          script.src = jsonpUrl;
          document.head.appendChild(script);
        });
      });
  }

  async function testSheetConnection(silent = false) {
    const url = getScriptUrl();
    if (!url) {
      showSyncFeedback("error", "Google Sheet connection is not set yet. Add your /exec link to SHEET_CONFIG.scriptUrl in app.js.");
      return;
    }

    el.testConnectionBtn.disabled = true;
    updateSyncStatusPill("syncing", "Checking link…");

    try {
      const data = await fetchJsonWithJsonpFallback(url, { action: "ping" });
      if (data && data.status === "ok") {
        state.sync.sheetMeta = {
          spreadsheetName: data.spreadsheetName || "Private Cloud Sheet",
          sheetName: data.sheetName || "StudyLog",
          totalDaysLogged: typeof data.totalDaysLogged === "number" ? data.totalDaysLogged : null,
        };
        storage.setJSON(STORAGE_KEYS.sheetMeta, state.sync.sheetMeta);
        updateConnectedSheetUI();
        updateSyncStatusPill("synced", "Connected • Live");
        addSyncLog("ok", `Linked: ${state.sync.sheetMeta.spreadsheetName}`);
        showSyncFeedback(
          "success",
          `Connected privately to "${state.sync.sheetMeta.spreadsheetName}" (${state.sync.sheetMeta.totalDaysLogged ?? 0} days logged).`
        );
        if (!silent) showToast("Google Sheet connected live!");
      } else {
        throw new Error((data && data.message) || "Unexpected response");
      }
    } catch (err) {
      updateSyncStatusPill("error", "Link check failed");
      addSyncLog("err", "Ping failed");
      showSyncFeedback("error", `${err.message || "Connection failed"}`);
      if (!silent) showToast("Could not verify Sheet link");
    } finally {
      el.testConnectionBtn.disabled = false;
    }
  }

  async function pushPayloadToSheet(payload, { isAuto = false } = {}) {
    const url = getScriptUrl();
    if (!url) {
      if (!isAuto) {
        showSyncFeedback("error", "Google Sheet connection is not set yet. Add your /exec link to SHEET_CONFIG.scriptUrl in app.js.");
      }
      return false;
    }

    if (!navigator.onLine) {
      enqueueOfflinePayload(payload);
      addSyncLog("queued", `Offline queued ${payload.day}`);
      showSyncFeedback("info", `You are offline. ${payload.day} is queued and will auto-sync when online.`);
      return false;
    }

    state.sync.inFlight = true;
    updateSyncStatusPill("syncing", isAuto ? "Auto-syncing…" : "Syncing…");

    try {
      // mode: 'no-cors' + text/plain avoids CORS preflight while delivering JSON body to doPost(e)
      await fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });

      clearQueueForDate(payload.date);
      const ts = formatShortTime();
      storage.setJSON(STORAGE_KEYS.lastSync, { date: payload.date, timestamp: ts });
      updateSyncStatusPill("synced", `Synced ${ts}`);
      addSyncLog("ok", `${isAuto ? "Auto-synced" : "Synced"} ${payload.day} (${payload.completedCount}/${payload.totalCount})`);

      showSyncFeedback(
        "success",
        `${isAuto ? "Real-time synced" : "Synced"} ${payload.day} (${payload.completedCount}/${payload.totalCount}, ${payload.studyMinutes}m focus) at ${ts}.`
      );
      if (!isAuto) showToast("Synced to Google Sheets!");

      // Quietly verify with v2 doGet after a short delay to refresh Sheet stats & link
      window.setTimeout(() => {
        if (!navigator.onLine) return;
        fetchJsonWithJsonpFallback(url, { action: "ping" })
          .then((info) => {
            if (info && info.status === "ok") {
              state.sync.sheetMeta = {
                spreadsheetName: info.spreadsheetName || "Private Cloud Sheet",
                sheetName: info.sheetName || "StudyLog",
                totalDaysLogged: typeof info.totalDaysLogged === "number" ? info.totalDaysLogged : null,
              };
              storage.setJSON(STORAGE_KEYS.sheetMeta, state.sync.sheetMeta);
              updateConnectedSheetUI();
            }
          })
          .catch(() => {});
      }, 1400);

      return true;
    } catch (err) {
      enqueueOfflinePayload(payload);
      addSyncLog("err", `Queued after error (${payload.day})`);
      showSyncFeedback("error", `Sync failed (${err.message || "Network error"}). Queued for auto-retry.`);
      if (!isAuto) showToast("Sync failed — queued to retry");
      return false;
    } finally {
      state.sync.inFlight = false;
    }
  }

  function scheduleAutoSync() {
    if (!state.sync.autoSync) return;
    if (!getScriptUrl()) return;

    if (state.sync.debounceId !== null) {
      window.clearTimeout(state.sync.debounceId);
    }
    updateSyncStatusPill("syncing", "Pending sync…");
    state.sync.debounceId = window.setTimeout(() => {
      state.sync.debounceId = null;
      const payload = buildPayloadForDay(state.selectedDay);
      pushPayloadToSheet(payload, { isAuto: true });
    }, AUTO_SYNC_DEBOUNCE_MS);
  }

  async function syncFullWeekToSheets() {
    const url = getScriptUrl();
    if (!url) {
      showSyncFeedback("error", "Google Sheet connection is not set yet. Add your /exec link to SHEET_CONFIG.scriptUrl in app.js.");
      return;
    }

    el.syncAllWeekBtn.disabled = true;
    updateSyncStatusPill("syncing", "Syncing week…");

    try {
      const entries = DAYS.map((dayName) => buildPayloadForDay(dayName));
      await fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ entries }),
      });

      const ts = formatShortTime();
      storage.setJSON(STORAGE_KEYS.lastSync, { date: "Full Week", timestamp: ts });
      state.sync.queue = [];
      storage.setJSON(STORAGE_KEYS.syncQueue, []);
      updateSyncStatusPill("synced", `Week synced ${ts}`);
      addSyncLog("ok", "Batch synced all 7 days");
      showSyncFeedback("success", `All 7 days of this week dispatched to Google Sheets at ${ts}.`);
      showToast("Full week synced to Google Sheets!");
    } catch (err) {
      updateSyncStatusPill("error", "Week sync failed");
      showSyncFeedback("error", `Week sync failed: ${err.message || "Network error"}`);
      showToast("Week sync failed");
    } finally {
      el.syncAllWeekBtn.disabled = false;
    }
  }

  async function pullActiveDayFromSheet() {
    const url = getScriptUrl();
    if (!url) {
      showSyncFeedback("error", "Google Sheet connection is not set yet. Add your /exec link to SHEET_CONFIG.scriptUrl in app.js.");
      return;
    }

    const activeDateObj = getDateForWeekdayInCurrentWeek(state.selectedDay);
    const dateISO = formatDateISO(activeDateObj);
    el.pullFromSheetBtn.disabled = true;
    updateSyncStatusPill("syncing", "Pulling Sheet…");

    try {
      const data = await fetchJsonWithJsonpFallback(url, { action: "get", date: dateISO });
      if (!data || data.status !== "ok") {
        throw new Error((data && data.message) || "Could not read Sheet");
      }

      if (data.spreadsheetName) {
        state.sync.sheetMeta = {
          spreadsheetName: data.spreadsheetName || "Private Cloud Sheet",
          sheetName: "StudyLog",
          totalDaysLogged: state.sync.sheetMeta ? state.sync.sheetMeta.totalDaysLogged : null,
        };
        storage.setJSON(STORAGE_KEYS.sheetMeta, state.sync.sheetMeta);
        updateConnectedSheetUI();
      }

      if (!data.found || !data.entry) {
        updateSyncStatusPill("synced", "No remote row");
        showSyncFeedback("info", `No entry found in Google Sheet for ${state.selectedDay} (${dateISO}) yet.`);
        showToast("No Sheet data for this date yet");
        return;
      }

      const entry = data.entry;
      if (Array.isArray(entry.tasks)) {
        state.tasks = entry.tasks;
        storage.setJSON(getTasksKey(dateISO), state.tasks);
      }
      if (typeof entry.notes === "string") {
        state.notes = entry.notes;
        storage.set(getNotesKey(dateISO), state.notes);
      }
      if (typeof entry.studyMinutes === "number" && Number.isFinite(entry.studyMinutes)) {
        state.focusMinutes = Math.max(0, Math.round(entry.studyMinutes));
        storage.set(getFocusKey(dateISO), String(state.focusMinutes));
      }

      const ts = formatShortTime();
      updateSyncStatusPill("synced", `Pulled ${ts}`);
      addSyncLog("ok", `Pulled ${state.selectedDay} (${entry.completedCount}/${entry.totalCount})`);
      renderAll();
      showSyncFeedback(
        "success",
        `Restored ${state.selectedDay} from Google Sheet (${entry.completedCount}/${entry.totalCount}, ${entry.studyMinutes || 0}m focus).`
      );
      showToast("Pulled latest progress from Sheet!");
    } catch (err) {
      updateSyncStatusPill("error", "Pull failed");
      showSyncFeedback("error", `${err.message || "Could not pull from Sheet"}. Ensure Code.gs v2 is deployed.`);
      showToast("Pull failed — check Code.gs v2");
    } finally {
      el.pullFromSheetBtn.disabled = false;
    }
  }

  async function flushOfflineQueue() {
    if (!navigator.onLine || state.sync.queue.length === 0 || !getScriptUrl()) return;
    const pending = [...state.sync.queue];
    showToast(`Back online — syncing ${pending.length} queued change${pending.length === 1 ? "" : "s"}…`);
    for (const item of pending) {
      await pushPayloadToSheet(item, { isAuto: true });
    }
  }

  /* -------------------------------------------------------------------------- */
  /*  Export / Backup Helpers                                                   */
  /* -------------------------------------------------------------------------- */
  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportAllCsv() {
    const keys = storage.keysWithPrefix(STORAGE_KEYS.tasksPrefix).sort();
    const header = ["Date", "Day", "Completed", "Total", "Completion %", "Study Minutes", "Tasks Summary", "Daily Notes"];
    const rows = [header.join(",")];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

    keys.forEach((k) => {
      const dateISO = k.replace(STORAGE_KEYS.tasksPrefix, "");
      const parts = dateISO.split("-").map(Number);
      const dayName = parts.length === 3 ? getDayNameFromDate(new Date(parts[0], parts[1] - 1, parts[2])) : "";
      const tasks = storage.getJSON(k, []);
      const done = Array.isArray(tasks) ? tasks.filter((t) => t.completed).length : 0;
      const total = Array.isArray(tasks) ? tasks.length : 0;
      const pct = total > 0 ? `${Math.round((done / total) * 100)}%` : "0%";
      const focus = Number(storage.get(getFocusKey(dateISO), "0")) || 0;
      const summary = Array.isArray(tasks) ? tasks.map((t) => `${t.completed ? "[x]" : "[ ]"} ${t.text}`).join("; ") : "";
      const notes = storage.get(getNotesKey(dateISO), "");
      rows.push([dateISO, dayName, done, total, pct, focus, summary, notes].map(esc).join(","));
    });

    downloadFile(`exam-study-tracker-${formatDateISO(new Date())}.csv`, rows.join("\n"), "text/csv;charset=utf-8");
    showToast("CSV backup exported!");
  }

  function exportAllJson() {
    const dump = {
      exportedAt: new Date().toISOString(),
      alarm: state.alarm,
      sound: state.sound,
      timerPrefs: state.timerPrefs,
      sheetMeta: state.sync.sheetMeta,
      mocks: storage.getJSON("examTracker_mocks_v3", []),
      currentAffairs: storage.getJSON("examTracker_currentAffairs_v4", []),
      appState: {
        exams: storage.getJSON("examTracker_exams_v3", []),
        links: storage.getJSON("examTracker_quickLinks_v3", []),
        mockLinks: storage.getJSON("examTracker_mockLinks_v4", []),
        srsCards: storage.getJSON("examTracker_srs_v3", []),
        habits: storage.getJSON("examTracker_habits_v3", []),
      },
      days: {},
    };
    storage.keysWithPrefix(STORAGE_KEYS.tasksPrefix).sort().forEach((k) => {
      const dateISO = k.replace(STORAGE_KEYS.tasksPrefix, "");
      dump.days[dateISO] = {
        tasks: storage.getJSON(k, []),
        notes: storage.get(getNotesKey(dateISO), ""),
        focusMinutes: Number(storage.get(getFocusKey(dateISO), "0")) || 0,
      };
    });
    downloadFile(`exam-study-backup-${formatDateISO(new Date())}.json`, JSON.stringify(dump, null, 2), "application/json");
    showToast("JSON backup exported!");
  }

  /* -------------------------------------------------------------------------- */
  /*  Rendering Functions                                                       */
  /* -------------------------------------------------------------------------- */
  function renderHeaderAndStats() {
    const todayName = getDayNameFromDate(new Date());
    const activeDateObj = getDateForWeekdayInCurrentWeek(state.selectedDay);
    const schedule = getScheduleForDay(state.selectedDay, activeDateObj);
    const isToday = state.selectedDay === todayName;

    el.daySelect.value = state.selectedDay;
    el.todayBtn.disabled = isToday;

    if (isToday) {
      el.previewBanner.classList.add("hidden");
      el.syncBtnLabel.textContent = "Sync Today's Progress";
    } else {
      el.previewBanner.classList.remove("hidden");
      el.previewDayLabel.textContent = state.selectedDay;
      el.previewDateLabel.textContent = formatPrettyDate(activeDateObj);
      el.syncBtnLabel.textContent = `Sync ${state.selectedDay}'s Progress`;
    }

    el.statDayName.textContent = state.selectedDay;
    el.statDayBadge.textContent = schedule.shortTotal;
    el.statDayBadge.className = `badge ${schedule.isSunday ? "badge-amber" : "badge-indigo"}`;
    el.statFocusText.textContent = schedule.focusSummary;

    const done = state.tasks.filter((t) => t.completed).length;
    const total = state.tasks.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    el.statProgressCount.textContent = `${done} / ${total}`;
    el.statProgressPct.textContent = `${pct}%`;
    el.statProgressBar.style.width = `${pct}%`;
    el.statProgressBarTrack.setAttribute("aria-valuenow", String(pct));

    const weekly = getWeeklyStats();
    const streak = getStudyStreak();
    el.statFocusedMinutes.textContent = formatDurationLabel(state.focusMinutes);
    el.statStreakBadge.textContent = `${streak}-day streak`;
    el.statStreakBadge.className = `badge ${streak > 0 ? "badge-emerald" : "badge-slate"}`;
    el.statWeekCompleted.textContent = `Planned: ${formatDurationLabel(schedule.totalMinutes)} • Week: ${weekly.totalDone} done`;

    el.dailyNotesInput.value = state.notes;
    el.payloadPreviewCode.textContent = JSON.stringify(buildPayloadForDay(state.selectedDay), null, 2);
  }

  function renderSchedule() {
    const activeDateObj = getDateForWeekdayInCurrentWeek(state.selectedDay);
    const schedule = getScheduleForDay(state.selectedDay, activeDateObj);
    const doneSlotIds = new Set(state.tasks.filter((t) => t.completed && t.slotId).map((t) => t.slotId));

    el.scheduleSubtitle.textContent = `${state.selectedDay} (${formatPrettyDate(activeDateObj)}) • Click Start Timer on any slot`;
    el.scheduleTotalPill.textContent = schedule.totalLabel;
    el.scheduleTotalPill.className = `pill ${schedule.isSunday ? "pill-amber" : "pill-indigo"}`;

    el.scheduleList.innerHTML = "";

    schedule.slots.forEach((slot) => {
      const card = document.createElement("article");
      card.className = "schedule-slot";
      if (state.timer.slotId === slot.id && state.timer.status !== "idle") {
        card.classList.add("is-active-timer");
      }
      if (doneSlotIds.has(slot.id)) {
        card.classList.add("is-done-slot");
      }

      const timeCol = document.createElement("div");
      timeCol.className = "slot-time-col";

      const rangeEl = document.createElement("span");
      rangeEl.className = "slot-range";
      rangeEl.textContent = slot.timeRange;

      const durEl = document.createElement("span");
      durEl.className = "slot-duration";
      durEl.textContent = `${slot.durationMin} mins`;

      timeCol.append(rangeEl, durEl);

      const infoCol = document.createElement("div");
      infoCol.className = "slot-info";

      const metaRow = document.createElement("div");
      metaRow.className = "slot-meta-row";

      const badge = document.createElement("span");
      badge.className = `badge ${slot.badgeClass}`;
      badge.textContent = slot.category;
      metaRow.appendChild(badge);

      if (doneSlotIds.has(slot.id)) {
        const doneBadge = document.createElement("span");
        doneBadge.className = "badge badge-emerald";
        doneBadge.textContent = "✓ Done";
        metaRow.appendChild(doneBadge);
      }

      if (slot.mockExam) {
        const rotBtn = document.createElement("button");
        rotBtn.type = "button";
        rotBtn.className = "rotation-btn";
        rotBtn.title = "Switch weekly mock exam rotation";
        rotBtn.textContent = `This Week: ${slot.mockExam} ↻`;
        rotBtn.addEventListener("click", () => {
          const currentOffset = Number(storage.get(STORAGE_KEYS.mockOffset, "0")) || 0;
          storage.set(STORAGE_KEYS.mockOffset, String((currentOffset + 1) % MOCK_ROTATION.length));
          refreshSundayMockTaskIfPresent();
          renderAll();
          if (state.selectedDay === "Sunday") scheduleAutoSync();
          showToast(`Sunday mock rotated to ${getSundayMockExam(getDateForWeekdayInCurrentWeek("Sunday"))}`);
        });
        metaRow.appendChild(rotBtn);
      }

      const titleEl = document.createElement("h3");
      titleEl.className = "slot-title";
      titleEl.textContent = slot.title;

      const descEl = document.createElement("p");
      descEl.className = "slot-desc";
      descEl.textContent = slot.description;

      infoCol.append(metaRow, titleEl, descEl);

      const actionsCol = document.createElement("div");
      actionsCol.className = "slot-actions";

      const startTimerBtn = document.createElement("button");
      startTimerBtn.type = "button";
      const isThisActiveRunning = state.timer.slotId === slot.id && state.timer.status === "running";
      startTimerBtn.className = isThisActiveRunning ? "btn btn-emerald btn-sm" : "btn btn-secondary btn-sm";
      startTimerBtn.textContent = isThisActiveRunning ? "Running…" : "Start Timer";
      startTimerBtn.addEventListener("click", () => {
        loadAndStartTimer(slot.id, slot.title, slot.durationMin);
      });

      actionsCol.appendChild(startTimerBtn);

      card.append(timeCol, infoCol, actionsCol);
      el.scheduleList.appendChild(card);
    });
  }

  function applyTheme(themeName, persist = true) {
    const valid = Object.prototype.hasOwnProperty.call(THEME_META_COLORS, themeName)
      ? themeName
      : "midnight";
    state.theme = valid;
    if (valid === "midnight") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", valid);
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", THEME_META_COLORS[valid]);
    el.themeSelect.value = valid;
    if (persist) storage.set(STORAGE_KEYS.theme, valid);
  }

  function renderTodoList() {
    const allCount = state.tasks.length;
    const doneCount = state.tasks.filter((t) => t.completed).length;
    const pendingCount = allCount - doneCount;
    const remindersCount = state.tasks.filter((t) => Boolean(t.reminderTime)).length;
    const activeRemindersCount = state.tasks.filter((t) => t.reminderTime && !t.completed).length;

    el.filterCountAll.textContent = String(allCount);
    el.filterCountPending.textContent = String(pendingCount);
    el.filterCountCompleted.textContent = String(doneCount);
    el.filterCountReminders.textContent = String(remindersCount);

    if (activeRemindersCount > 0) {
      el.todoRemindersBadge.textContent = `⏰ ${activeRemindersCount} alert${activeRemindersCount === 1 ? "" : "s"}`;
      el.todoRemindersBadge.classList.remove("hidden");
    } else {
      el.todoRemindersBadge.classList.add("hidden");
    }

    document.querySelectorAll(".filter-chip").forEach((btn) => {
      const isActive = btn.dataset.filter === state.taskFilter;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    const visibleTasks = state.tasks.filter((t) => {
      if (state.taskFilter === "pending") return !t.completed;
      if (state.taskFilter === "completed") return Boolean(t.completed);
      if (state.taskFilter === "reminders") return Boolean(t.reminderTime);
      return true;
    });

    el.todoList.innerHTML = "";

    if (visibleTasks.length === 0) {
      el.todoEmptyState.classList.remove("hidden");
      return;
    }
    el.todoEmptyState.classList.add("hidden");

    const activeDateISO = formatDateISO(getDateForWeekdayInCurrentWeek(state.selectedDay));

    renderRecurringHabitsStrip();
    visibleTasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = "todo-item";
      li.draggable = state.taskFilter === "all";
      li.dataset.taskId = task.id;
      if (task.completed) li.classList.add("is-completed");

      if (li.draggable) {
        li.addEventListener("dragstart", (e) => {
          state.draggedTaskId = task.id;
          li.classList.add("is-dragging");
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", task.id);
          }
        });
        li.addEventListener("dragover", (e) => {
          e.preventDefault();
          if (state.draggedTaskId && state.draggedTaskId !== task.id) {
            li.classList.add("is-drag-over");
          }
        });
        li.addEventListener("dragleave", () => {
          li.classList.remove("is-drag-over");
        });
        li.addEventListener("drop", (e) => {
          e.preventDefault();
          li.classList.remove("is-drag-over");
          const fromId = state.draggedTaskId;
          if (!fromId || fromId === task.id) return;
          const fromIdx = state.tasks.findIndex((t) => t.id === fromId);
          const toIdx = state.tasks.findIndex((t) => t.id === task.id);
          if (fromIdx === -1 || toIdx === -1) return;
          const [moved] = state.tasks.splice(fromIdx, 1);
          state.tasks.splice(toIdx, 0, moved);
          saveTasksForActiveDay(true);
          renderTodoList();
          showToast("Task order updated");
        });
        li.addEventListener("dragend", () => {
          state.draggedTaskId = null;
          li.classList.remove("is-dragging", "is-drag-over");
        });
      }

      const label = document.createElement("label");
      label.className = "todo-check-label";

      if (state.taskFilter === "all") {
        const handle = document.createElement("span");
        handle.className = "drag-handle";
        handle.textContent = "⋮⋮";
        handle.title = "Drag to reorder task";
        handle.setAttribute("aria-hidden", "true");
        label.appendChild(handle);
      }

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "todo-checkbox";
      checkbox.checked = Boolean(task.completed);
      checkbox.addEventListener("change", () => {
        task.completed = checkbox.checked;
        saveTasksForActiveDay(true);
        renderHeaderAndStats();
        renderSchedule();
        renderTodoList();
        renderWeeklyAnalytics();
      });

      const content = document.createElement("div");
      content.className = "todo-content";

      const textEl = document.createElement("span");
      textEl.className = "todo-text";
      textEl.textContent = task.text;
      content.appendChild(textEl);

      const meta = document.createElement("div");
      meta.className = "todo-meta";

      const catBadge = document.createElement("span");
      catBadge.className = `badge ${task.isCustom ? "badge-slate" : (task.badgeClass || "badge-indigo")}`;
      catBadge.textContent = task.isCustom ? "Custom" : (task.category || "Schedule");
      meta.appendChild(catBadge);

      if (task.durationMin) {
        const durSpan = document.createElement("span");
        durSpan.textContent = `${task.durationMin}m`;
        meta.appendChild(durSpan);
      }

      if (task.reminderTime) {
        const remKey = `${STORAGE_KEYS.taskReminderLastPrefix}${activeDateISO}_${task.id}_${task.reminderTime}`;
        const wasAlerted = Boolean(storage.get(remKey, ""));
        const remBadge = document.createElement("span");
        remBadge.className = `badge ${task.completed || wasAlerted ? "badge-slate" : "badge-amber"}`;
        remBadge.textContent = wasAlerted && !task.completed
          ? `Alerted ${task.reminderTime}`
          : `⏰ ${task.reminderTime}`;
        meta.appendChild(remBadge);
      }

      if (task.details) {
        const detSpan = document.createElement("span");
        detSpan.textContent = task.details.split(" • ")[0];
        meta.appendChild(detSpan);
      }

      content.appendChild(meta);
      label.append(checkbox, content);

      const actions = document.createElement("div");
      actions.className = "todo-item-actions";

      // Confidence tag (Strong / Medium / Weak) for Weak-Area Heatmap
      const confGroup = document.createElement("div");
      confGroup.className = "conf-toggle-group";
      confGroup.title = "Tag confidence for Weak-Area Heatmap";
      [
        ["strong", "S", "Strong"],
        ["medium", "M", "Medium"],
        ["weak", "W", "Weak"],
      ].forEach(([val, letter, full]) => {
        const cBtn = document.createElement("button");
        cBtn.type = "button";
        cBtn.className = `conf-btn ${task.confidence === val ? `is-${val}` : ""}`;
        cBtn.textContent = letter;
        cBtn.title = `Mark as ${full}`;
        cBtn.addEventListener("click", (e) => {
          e.preventDefault();
          task.confidence = task.confidence === val ? null : val;
          saveTasksForActiveDay(true);
          renderTodoList();
        });
        confGroup.appendChild(cBtn);
      });
      actions.appendChild(confGroup);

      const reminderBtn = document.createElement("button");
      reminderBtn.type = "button";
      reminderBtn.className = `btn btn-ghost btn-sm reminder-btn ${task.reminderTime ? "is-armed" : ""}`;
      reminderBtn.title = task.reminderTime ? `Edit reminder (${task.reminderTime})` : "Set reminder alarm";
      reminderBtn.textContent = "🔔";
      reminderBtn.setAttribute("aria-label", `Set reminder alarm for ${task.text}`);
      reminderBtn.addEventListener("click", () => {
        openReminderModal(task.id);
      });
      actions.appendChild(reminderBtn);

      if (task.durationMin) {
        const quickTimerBtn = document.createElement("button");
        quickTimerBtn.type = "button";
        quickTimerBtn.className = "btn btn-ghost btn-sm";
        quickTimerBtn.title = `Start ${task.durationMin} min timer`;
        quickTimerBtn.textContent = "⏱";
        quickTimerBtn.setAttribute("aria-label", `Start ${task.durationMin} minute timer for ${task.text}`);
        quickTimerBtn.addEventListener("click", () => {
          loadAndStartTimer(task.slotId || task.id, task.text, task.durationMin);
        });
        actions.appendChild(quickTimerBtn);
      }

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "icon-btn todo-delete-btn";
      deleteBtn.title = "Delete task";
      deleteBtn.setAttribute("aria-label", `Delete ${task.text}`);
      deleteBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;
      deleteBtn.addEventListener("click", () => {
        state.tasks = state.tasks.filter((t) => t.id !== task.id);
        saveTasksForActiveDay(true);
        renderHeaderAndStats();
        renderSchedule();
        renderTodoList();
        renderWeeklyAnalytics();
        showToast("Task deleted");
      });

      actions.appendChild(deleteBtn);
      li.append(label, actions);
      el.todoList.appendChild(li);
    });
  }

  function renderWeeklyAnalytics() {
    const todayName = getDayNameFromDate(new Date());
    const weekly = getWeeklyStats();

    el.weeklySummaryStat.textContent = `${weekly.avgPct}% avg completion • ${formatDurationLabel(weekly.totalFocus)} focused`;

    // Render 7-day bar chart
    el.weeklyChart.innerHTML = "";
    weekly.days.forEach((d) => {
      const col = document.createElement("button");
      col.type = "button";
      col.className = "chart-col";
      if (d.dayName === state.selectedDay) col.classList.add("is-selected");
      if (d.dayName === todayName) col.classList.add("is-today");
      if (d.dayName === "Sunday") col.classList.add("is-sunday");
      col.title = `${d.dayName}: ${d.done}/${d.total} (${d.pct}%) • ${d.focus}m focused`;

      const pctEl = document.createElement("span");
      pctEl.className = "chart-pct";
      pctEl.textContent = `${d.pct}%`;

      const track = document.createElement("div");
      track.className = "chart-bar-track";

      const fill = document.createElement("div");
      fill.className = "chart-bar-fill";
      fill.style.height = `${d.pct}%`;
      track.appendChild(fill);

      const label = document.createElement("span");
      label.className = "chart-day-label";
      label.textContent = d.dayName.slice(0, 3);

      col.append(pctEl, track, label);
      col.addEventListener("click", () => switchDay(d.dayName));
      el.weeklyChart.appendChild(col);
    });

    // Render 7-day timetable tiles
    el.weeklyOverviewGrid.innerHTML = "";
    weekly.days.forEach((d) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "week-day-tile";
      if (d.dayName === state.selectedDay) tile.classList.add("is-selected");
      if (d.dayName === "Sunday") tile.classList.add("is-sunday");

      const top = document.createElement("div");
      top.className = "week-day-top";

      const nameEl = document.createElement("span");
      nameEl.className = "week-day-name";
      nameEl.textContent = d.dayName === todayName ? `${d.dayName.slice(0, 3)} • Today` : d.dayName.slice(0, 3);

      const durBadge = document.createElement("span");
      durBadge.className = `badge ${d.schedule.isSunday ? "badge-amber" : "badge-slate"}`;
      durBadge.textContent = d.schedule.isSunday ? "6h" : "2h";

      top.append(nameEl, durBadge);

      const coreEl = document.createElement("p");
      coreEl.className = "week-day-core";
      coreEl.textContent = d.schedule.focusSummary;

      const progEl = document.createElement("div");
      progEl.className = "week-day-prog";
      progEl.textContent = `${d.done}/${d.total} done • ${formatDurationLabel(d.focus)} focus`;

      tile.append(top, coreEl, progEl);
      tile.addEventListener("click", () => switchDay(d.dayName));
      el.weeklyOverviewGrid.appendChild(tile);
    });
  }

  function renderAll() {
    renderHeaderAndStats();
    renderSchedule();
    renderTodoList();
    renderWeeklyAnalytics();
  }

  /* -------------------------------------------------------------------------- */
  /*  Countdown Timer Logic                                                     */
  /* -------------------------------------------------------------------------- */
  function renderTimer() {
    const t = state.timer;
    el.timerDisplay.textContent = formatClock(t.remainingSeconds);
    el.timerActiveSlot.textContent = t.label;
    el.timerDurationMeta.textContent = `${Math.max(1, Math.round(t.totalSeconds / 60))} min block`;

    const fraction = t.totalSeconds > 0 ? Math.max(0, Math.min(1, t.remainingSeconds / t.totalSeconds)) : 0;
    const offset = RING_CIRCUMFERENCE * (1 - fraction);
    el.timerRingProgress.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
    el.timerRingProgress.style.strokeDashoffset = `${offset}`;

    el.timerRingProgress.classList.remove("is-running", "is-paused", "is-finished");

    if (t.status === "running") {
      el.timerRingProgress.classList.add("is-running");
      el.timerStateBadge.textContent = "Running";
      el.timerStateBadge.className = "badge badge-emerald";
      el.timerStartBtn.disabled = true;
      el.timerStartBtn.textContent = "Running";
      el.timerPauseBtn.disabled = false;
      document.title = `(${formatClock(t.remainingSeconds)}) ${t.label}`;
    } else if (t.status === "paused") {
      el.timerRingProgress.classList.add("is-paused");
      el.timerStateBadge.textContent = "Paused";
      el.timerStateBadge.className = "badge badge-amber";
      el.timerStartBtn.disabled = false;
      el.timerStartBtn.textContent = "Resume";
      el.timerPauseBtn.disabled = true;
      document.title = `Paused (${formatClock(t.remainingSeconds)}) — ExamPrep`;
    } else if (t.status === "finished") {
      el.timerRingProgress.classList.add("is-finished");
      el.timerStateBadge.textContent = "Complete!";
      el.timerStateBadge.className = "badge badge-rose";
      el.timerStartBtn.disabled = true;
      el.timerStartBtn.textContent = "Start";
      el.timerPauseBtn.disabled = true;
      document.title = `TIME UP! — ${t.label}`;
    } else {
      el.timerStateBadge.textContent = "Ready";
      el.timerStateBadge.className = "badge badge-slate";
      el.timerStartBtn.disabled = false;
      el.timerStartBtn.textContent = "Start";
      el.timerPauseBtn.disabled = true;
      document.title = DEFAULT_TITLE;
    }
  }

  function clearTimerInterval() {
    if (state.timer.intervalId !== null) {
      window.clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
    }
  }

  function getPomodoroConfig() {
    if (state.pomo.mode === "pomo25") return { focus: 25, brk: 5, label: "Pomodoro 25/5" };
    if (state.pomo.mode === "pomo50") return { focus: 50, brk: 10, label: "Deep 50/10" };
    return null;
  }

  function updatePomodoroBanner() {
    const cfg = getPomodoroConfig();
    if (!cfg) {
      el.pomodoroStatusBanner.classList.add("hidden");
      return;
    }
    el.pomodoroStatusBanner.classList.remove("hidden");
    const isBreak = state.pomo.phase === "break";
    el.pomodoroStatusBanner.classList.toggle("is-break", isBreak);
    el.pomodoroStatusBanner.textContent = isBreak
      ? `Short Break (${cfg.brk}m) • Next: ${cfg.focus}m focus`
      : `Focus Phase (${cfg.focus}m) • Auto-break ${cfg.brk}m armed`;
  }

  function setTimerMode(mode) {
    state.pomo.mode = mode;
    state.pomo.phase = "focus";
    document.querySelectorAll(".mode-chip").forEach((c) => {
      c.classList.toggle("is-active", c.dataset.timerMode === mode);
    });
    const cfg = getPomodoroConfig();
    if (cfg) {
      setCustomTimerMinutes(cfg.focus, `${cfg.label} • Focus`);
      showToast(`${cfg.label} mode armed (${cfg.focus}m focus / ${cfg.brk}m break)`);
    }
    updatePomodoroBanner();
  }

  function handleTimerComplete() {
    const completedMin = Math.max(1, Math.round(state.timer.totalSeconds / 60));
    const pomoCfg = getPomodoroConfig();

    // Auto-switch Pomodoro Focus <-> Short Break
    if (pomoCfg) {
      if (state.pomo.phase === "focus") {
        addFocusMinutesForActiveDay(completedMin);
        renderAll();
        state.pomo.phase = "break";
        updatePomodoroBanner();
        setCustomTimerMinutes(pomoCfg.brk, `${pomoCfg.label} • Short Break`);
        triggerAlert({
          title: "Focus Sprint Complete!",
          message: `Logged ${completedMin}m focus! Switch to your ${pomoCfg.brk}m break now.`,
          notificationBody: `Break time: ${pomoCfg.brk} minutes`,
        });
        return;
      } else {
        state.pomo.phase = "focus";
        updatePomodoroBanner();
        setCustomTimerMinutes(pomoCfg.focus, `${pomoCfg.label} • Focus`);
        triggerAlert({
          title: "Break Over — Ready to Focus!",
          message: `Your ${pomoCfg.brk}m break is done. Start the next ${pomoCfg.focus}m sprint!`,
          notificationBody: `Resume focus: ${pomoCfg.focus}m`,
        });
        return;
      }
    }

    let autoCheckedLabel = "";
    if (state.timerPrefs.autoCheckOnComplete) {
      addFocusMinutesForActiveDay(completedMin);

      if (state.timer.slotId) {
        const match = state.tasks.find(
          (task) => task.slotId === state.timer.slotId || task.id === state.timer.slotId
        );
        if (match && !match.completed) {
          match.completed = true;
          autoCheckedLabel = ` Marked "${match.text}" complete!`;
        }
      }
      saveTasksForActiveDay(true);
      renderAll();
    }

    const sundayBreakTip = state.selectedDay === "Sunday" && completedMin >= 60
      ? " Take a quick 10-minute break before your next 120m Sunday block!"
      : "";

    triggerAlert({
      title: "Countdown Timer Complete!",
      message: `Great work! Your ${completedMin}m block "${state.timer.label}" is finished.${autoCheckedLabel}${sundayBreakTip}`,
      notificationBody: `Completed: ${state.timer.label} (${completedMin}m)`,
    });
  }

  function startTimerTick() {
    clearTimerInterval();
    state.timer.endTimeMs = Date.now() + state.timer.remainingSeconds * 1000;
    state.timer.status = "running";

    state.timer.intervalId = window.setInterval(() => {
      const remainingMs = state.timer.endTimeMs - Date.now();
      const nextSec = Math.max(0, Math.ceil(remainingMs / 1000));
      state.timer.remainingSeconds = nextSec;
      renderTimer();

      if (nextSec <= 0) {
        clearTimerInterval();
        state.timer.status = "finished";
        renderTimer();
        renderSchedule();
        handleTimerComplete();
      }
    }, 250);

    renderTimer();
    renderSchedule();
  }

  function loadAndStartTimer(slotId, label, durationMin) {
    alarmAudio.ensureContext();
    clearTimerInterval();
    const totalSeconds = Math.max(1, Math.round(durationMin * 60));
    state.timer.slotId = slotId;
    state.timer.label = label;
    state.timer.totalSeconds = totalSeconds;
    state.timer.remainingSeconds = totalSeconds;
    startTimerTick();
    showToast(`Timer started: ${durationMin}m — ${label}`);

    if (window.innerWidth <= 1024) {
      el.timerCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function setCustomTimerMinutes(minutes, label) {
    alarmAudio.ensureContext();
    clearTimerInterval();
    const safeMin = Math.max(1, Math.min(360, Math.round(minutes)));
    state.timer.slotId = null;
    state.timer.label = label || `Quick ${safeMin}m Sprint`;
    state.timer.totalSeconds = safeMin * 60;
    state.timer.remainingSeconds = safeMin * 60;
    state.timer.status = "idle";
    state.timer.endTimeMs = null;
    renderTimer();
    renderSchedule();
  }

  function adjustTimerMinutes(deltaMin) {
    const deltaSec = deltaMin * 60;
    if (state.timer.status === "running") {
      state.timer.endTimeMs = Math.max(Date.now() + 1000, state.timer.endTimeMs + deltaSec * 1000);
      state.timer.totalSeconds = Math.max(60, state.timer.totalSeconds + deltaSec);
      state.timer.remainingSeconds = Math.max(1, Math.ceil((state.timer.endTimeMs - Date.now()) / 1000));
    } else {
      const next = Math.max(60, Math.min(360 * 60, state.timer.remainingSeconds + deltaSec));
      state.timer.remainingSeconds = next;
      state.timer.totalSeconds = Math.max(next, state.timer.totalSeconds + deltaSec);
      if (state.timer.status === "finished") state.timer.status = "idle";
    }
    renderTimer();
  }

  function pauseTimer() {
    if (state.timer.status !== "running") return;
    const remainingMs = state.timer.endTimeMs - Date.now();
    state.timer.remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
    clearTimerInterval();
    state.timer.status = "paused";
    renderTimer();
    renderSchedule();
  }

  function resetTimer() {
    clearTimerInterval();
    state.timer.remainingSeconds = state.timer.totalSeconds;
    state.timer.status = "idle";
    state.timer.endTimeMs = null;
    renderTimer();
    renderSchedule();
  }

  /* -------------------------------------------------------------------------- */
  /*  Notifications, Daily Alarm & Alert Modal                                  */
  /* -------------------------------------------------------------------------- */
  function updateNotificationUI() {
    if (!("Notification" in window)) {
      el.notifStatusText.textContent = "Browser does not support notifications.";
      el.requestNotifBtn.disabled = true;
      el.requestNotifBtn.textContent = "Unsupported";
      el.statNotifBadge.textContent = "Notifs: N/A";
      el.statNotifBadge.className = "badge badge-slate";
      return;
    }

    const perm = Notification.permission;
    if (perm === "granted") {
      el.notifStatusText.textContent = "Enabled — you will receive desktop alerts.";
      el.requestNotifBtn.textContent = "Notifications On";
      el.requestNotifBtn.disabled = true;
      el.statNotifBadge.textContent = "Notifs: On";
      el.statNotifBadge.className = "badge badge-emerald";
    } else if (perm === "denied") {
      el.notifStatusText.textContent = "Blocked in browser settings. On-screen modal & sound still work.";
      el.requestNotifBtn.textContent = "Blocked";
      el.requestNotifBtn.disabled = true;
      el.statNotifBadge.textContent = "Notifs: Blocked";
      el.statNotifBadge.className = "badge badge-rose";
    } else {
      el.notifStatusText.textContent = "Click to allow desktop push notifications.";
      el.requestNotifBtn.textContent = "Enable Notifications";
      el.requestNotifBtn.disabled = false;
      el.statNotifBadge.textContent = "Notifs: Off";
      el.statNotifBadge.className = "badge badge-slate";
    }
  }

  async function requestNotificationPermission() {
    alarmAudio.ensureContext();
    if (!("Notification" in window)) {
      showToast("Notifications are not supported in this browser.");
      return;
    }
    try {
      const result = await Notification.requestPermission();
      updateNotificationUI();
      showToast(result === "granted" ? "Browser notifications enabled!" : `Notification status: ${result}`);
    } catch {
      showToast("Could not request notification permission.");
    }
  }

  function updateAlarmUI() {
    el.alarmTimeInput.value = state.alarm.time || "06:30";
    el.alarmEnabledToggle.checked = Boolean(state.alarm.enabled);
    el.alarmSoundSelect.value = state.sound.tone || "chime";
    el.alarmVolumeRange.value = String(state.sound.volume || 65);

    if (state.alarm.enabled && state.alarm.time) {
      el.alarmStatusText.textContent = `Armed daily at ${state.alarm.time} (local time)`;
      el.statAlarmTime.textContent = state.alarm.time;
      el.statAlarmHint.textContent = "Daily alarm active";
    } else {
      el.alarmStatusText.textContent = "Alarm disabled";
      el.statAlarmTime.textContent = "Off";
      el.statAlarmHint.textContent = state.alarm.time ? `Paused (set to ${state.alarm.time})` : "Set a daily reminder below";
    }
  }

  function saveAlarmSettings(showFeedback = true) {
    alarmAudio.ensureContext();
    const timeVal = el.alarmTimeInput.value || "06:30";
    state.alarm = {
      time: timeVal,
      enabled: el.alarmEnabledToggle.checked,
    };
    storage.setJSON(STORAGE_KEYS.alarm, state.alarm);
    updateAlarmUI();
    if (showFeedback) {
      showToast(state.alarm.enabled ? `Daily alarm set for ${timeVal}` : `Alarm saved (${timeVal}) — currently off`);
    }
  }

  function saveSoundSettings(preview = false) {
    state.sound = {
      tone: el.alarmSoundSelect.value || "chime",
      volume: Number(el.alarmVolumeRange.value) || 65,
    };
    storage.setJSON(STORAGE_KEYS.soundPrefs, state.sound);
    if (preview) {
      alarmAudio.ensureContext();
      alarmAudio.playPattern(state.sound.tone, state.sound.volume);
    }
  }

  function fireBrowserNotification(title, body) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    try {
      const notif = new Notification(title, {
        body,
        requireInteraction: true,
        tag: "examprep-study-alert",
      });
      notif.onclick = () => {
        window.focus();
        notif.close();
      };
    } catch {
      // Ignore notification errors (e.g., restricted file:// contexts)
    }
  }

  function openReminderModal(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    state.editingReminderTaskId = taskId;
    el.reminderTaskName.textContent = task.text;
    if (task.reminderTime) {
      el.reminderModalTimeInput.value = task.reminderTime;
    } else {
      const soon = new Date(Date.now() + 10 * 60 * 1000);
      el.reminderModalTimeInput.value = `${String(soon.getHours()).padStart(2, "0")}:${String(soon.getMinutes()).padStart(2, "0")}`;
    }
    el.clearReminderBtn.disabled = !task.reminderTime;
    el.reminderModal.classList.remove("hidden");
    el.reminderModalTimeInput.focus();
  }

  function closeReminderModal() {
    state.editingReminderTaskId = null;
    el.reminderModal.classList.add("hidden");
  }

  function saveTaskReminder() {
    const task = state.tasks.find((t) => t.id === state.editingReminderTaskId);
    if (!task) {
      closeReminderModal();
      return;
    }
    const timeVal = el.reminderModalTimeInput.value;
    if (!timeVal) {
      showToast("Pick a valid reminder time.");
      return;
    }
    alarmAudio.ensureContext();
    task.reminderTime = timeVal;
    saveTasksForActiveDay(true);
    closeReminderModal();
    renderHeaderAndStats();
    renderTodoList();
    showToast(`Reminder set for ${timeVal} — ${task.text}`);
  }

  function clearTaskReminder() {
    const task = state.tasks.find((t) => t.id === state.editingReminderTaskId);
    if (!task) {
      closeReminderModal();
      return;
    }
    delete task.reminderTime;
    saveTasksForActiveDay(true);
    closeReminderModal();
    renderHeaderAndStats();
    renderTodoList();
    showToast("Task reminder removed");
  }

  function triggerAlert({ title, message, notificationBody, task = null }) {
    const nowStr = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    state.activeAlertTask = task;
    el.alarmModalTitle.textContent = title;
    el.alarmModalMessage.textContent = message;
    el.alarmModalMeta.textContent = `Triggered at ${nowStr}`;

    if (task && task.durationMin) {
      el.alarmStartTimerBtn.textContent = `Start ${task.durationMin}m Timer Now`;
      el.alarmStartTimerBtn.classList.remove("hidden");
    } else {
      el.alarmStartTimerBtn.classList.add("hidden");
    }

    el.alarmModal.classList.remove("hidden");
    alarmAudio.start();
    fireBrowserNotification(title, notificationBody || message);
    el.dismissAlarmBtn.focus();
  }

  function snoozeAlert() {
    const alertTitle = el.alarmModalTitle.textContent || "Snoozed Study Alert";
    const alertMessage = el.alarmModalMessage.textContent || "Time to resume your task!";
    const alertTask = state.activeAlertTask;

    if (state.snoozeTimeoutId !== null) {
      window.clearTimeout(state.snoozeTimeoutId);
    }
    dismissAlert();
    showToast("Snoozed for 5 minutes");
    state.snoozeTimeoutId = window.setTimeout(() => {
      state.snoozeTimeoutId = null;
      triggerAlert({
        title: `Snoozed: ${alertTitle}`,
        message: alertMessage,
        notificationBody: alertMessage,
        task: alertTask,
      });
    }, 5 * 60 * 1000);
  }

  function dismissAlert() {
    alarmAudio.stop();
    el.alarmModal.classList.add("hidden");
    state.activeAlertTask = null;
    if (state.timer.status === "finished") {
      document.title = DEFAULT_TITLE;
    }
  }

  function startClockAndAlarmWatcher() {
    const tick = () => {
      const now = new Date();
      el.liveClockText.textContent = now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });
      el.liveDateText.textContent = formatPrettyDate(now);

      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const currentHHMM = `${hh}:${mm}`;
      const todayISO = formatDateISO(now);

      // 1. Check daily scheduled study alarm
      if (state.alarm.enabled && state.alarm.time) {
        const triggerKey = `${todayISO}_${currentHHMM}`;
        if (currentHHMM === state.alarm.time && storage.get(STORAGE_KEYS.alarmLastKey) !== triggerKey) {
          storage.set(STORAGE_KEYS.alarmLastKey, triggerKey);
          const todayName = getDayNameFromDate(now);
          const core = getScheduleForDay(todayName, now).focusSummary;
          triggerAlert({
            title: "Daily Study Alarm!",
            message: `Time to start your ${todayName} session (${core}).`,
            notificationBody: `Start studying: ${todayName} — ${core}`,
          });
        }
      }

      // 2. Check today's per-task reminder alarms
      const todayTasks = getDayNameFromDate(now) === state.selectedDay
        ? state.tasks
        : storage.getJSON(getTasksKey(todayISO), []);

      if (Array.isArray(todayTasks)) {
        for (const task of todayTasks) {
          if (!task || task.completed || !task.reminderTime) continue;
          if (task.reminderTime !== currentHHMM) continue;
          const remKey = `${STORAGE_KEYS.taskReminderLastPrefix}${todayISO}_${task.id}_${task.reminderTime}`;
          if (storage.get(remKey, "")) continue;

          storage.set(remKey, "1");
          renderTodoList();
          triggerAlert({
            title: "Task Reminder Alarm!",
            message: `Time for: "${task.text}"${task.durationMin ? ` (${task.durationMin}m block)` : ""}.`,
            notificationBody: `Reminder: ${task.text}`,
            task,
          });
          break; // Trigger one modal at a time cleanly
        }
      }
    };

    tick();
    window.setInterval(tick, 1000);
  }

  /* -------------------------------------------------------------------------- */
  /*  Navigation & Events                                                       */
  /* -------------------------------------------------------------------------- */
  function switchDay(dayName) {
    if (!DAYS.includes(dayName)) return;
    state.selectedDay = dayName;
    loadDataForDay(dayName);
    renderAll();
  }

  function openGuideModal() {
    el.appsScriptCodeBlock.textContent = APPS_SCRIPT_CODE;
    el.guideModal.classList.remove("hidden");
  }

  function closeGuideModal() {
    el.guideModal.classList.add("hidden");
  }

  async function copyAppsScriptCode() {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
      showToast("Apps Script v2 code copied to clipboard!");
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = APPS_SCRIPT_CODE;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        showToast("Apps Script v2 code copied to clipboard!");
      } catch {
        showToast("Select and copy the code manually.");
      }
      textarea.remove();
    }
  }

  function bindEvents() {
    document.addEventListener(
      "pointerdown",
      () => {
        alarmAudio.ensureContext();
      },
      { once: true }
    );

    window.addEventListener("online", () => {
      flushOfflineQueue();
    });

    el.headerSyncPill.addEventListener("click", () => {
      el.syncCard.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    el.themeSelect.addEventListener("change", (e) => {
      applyTheme(e.target.value, true);
      showToast(`Theme switched to ${e.target.options[e.target.selectedIndex].text.replace("Theme: ", "")}`);
    });

    el.daySelect.addEventListener("change", (e) => switchDay(e.target.value));
    el.todayBtn.addEventListener("click", () => switchDay(getDayNameFromDate(new Date())));
    el.previewReturnBtn.addEventListener("click", () => switchDay(getDayNameFromDate(new Date())));

    // Task Filters
    document.querySelectorAll(".filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        state.taskFilter = chip.dataset.filter || "all";
        renderTodoList();
      });
    });

    // Add Custom Task
    el.addTaskForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = el.customTaskInput.value.trim();
      if (!text) return;

      const rawDur = el.customTaskDuration.value.trim();
      const durationMin = rawDur ? Math.max(1, Math.min(360, Math.round(Number(rawDur)))) : null;
      const reminderTime = el.customTaskReminder.value.trim() || null;
      const repeatRule = (el.customTaskRepeat && el.customTaskRepeat.value) || "none";

      let habitId = null;
      if (repeatRule !== "none") {
        habitId = `hab_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        state.habits.push({
          id: habitId,
          text,
          durationMin: Number.isFinite(durationMin) ? durationMin : null,
          reminderTime,
          repeat: repeatRule,
        });
        storage.setJSON(STORAGE_KEYS.recurringHabits, state.habits);
      }

      state.tasks.push({
        id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        habitId,
        slotId: null,
        text,
        details: repeatRule !== "none" ? `Recurring • ${repeatRule}` : "",
        durationMin: Number.isFinite(durationMin) ? durationMin : null,
        reminderTime,
        confidence: null,
        category: repeatRule !== "none" ? "Habit" : "Custom",
        badgeClass: repeatRule !== "none" ? "badge-purple" : "badge-slate",
        completed: false,
        isCustom: true,
      });

      saveTasksForActiveDay(true);
      el.customTaskInput.value = "";
      el.customTaskDuration.value = "";
      el.customTaskReminder.value = "";
      if (el.customTaskRepeat) el.customTaskRepeat.value = "none";
      renderHeaderAndStats();
      renderTodoList();
      renderWeeklyAnalytics();
      showToast(
        repeatRule !== "none"
          ? `Recurring habit added (${repeatRule})`
          : (reminderTime ? `Task added with alarm at ${reminderTime}` : "Custom task added")
      );
    });

    el.resetScheduleTasksBtn.addEventListener("click", () => {
      const ok = window.confirm(
        `Restore default timetable tasks for ${state.selectedDay}? Any custom tasks you added will be kept.`
      );
      if (!ok) return;

      const activeDateObj = getDateForWeekdayInCurrentWeek(state.selectedDay);
      const defaults = createDefaultTasksForDay(state.selectedDay, activeDateObj);
      const existingCustom = state.tasks.filter((t) => t.isCustom);
      const completedMap = new Map(state.tasks.map((t) => [t.id, t.completed]));
      const reminderMap = new Map(state.tasks.map((t) => [t.id, t.reminderTime || null]));

      state.tasks = [
        ...defaults.map((d) => ({
          ...d,
          completed: Boolean(completedMap.get(d.id)),
          reminderTime: reminderMap.get(d.id) || null,
        })),
        ...existingCustom,
      ];
      saveTasksForActiveDay(true);
      renderAll();
      showToast(`Default tasks restored for ${state.selectedDay}`);
    });

    // Daily Notes (debounced local save + auto-sync)
    el.dailyNotesInput.addEventListener("input", () => {
      state.notes = el.dailyNotesInput.value;
      el.notesSavedBadge.textContent = "Saving…";
      el.notesSavedBadge.className = "badge badge-amber";
      if (state.sync.notesDebounceId !== null) {
        window.clearTimeout(state.sync.notesDebounceId);
      }
      state.sync.notesDebounceId = window.setTimeout(() => {
        saveNotesForActiveDay(true);
        el.payloadPreviewCode.textContent = JSON.stringify(buildPayloadForDay(state.selectedDay), null, 2);
      }, 600);
    });

    // Export Buttons
    el.exportCsvBtn.addEventListener("click", exportAllCsv);
    el.exportJsonBtn.addEventListener("click", exportAllJson);

    // Timer Controls & Presets
    el.timerStartBtn.addEventListener("click", () => {
      alarmAudio.ensureContext();
      if (state.timer.status === "idle" || state.timer.status === "paused") {
        if (state.timer.remainingSeconds <= 0) {
          state.timer.remainingSeconds = state.timer.totalSeconds;
        }
        startTimerTick();
      }
    });
    el.timerPauseBtn.addEventListener("click", pauseTimer);
    el.timerResetBtn.addEventListener("click", resetTimer);

    document.querySelectorAll(".mode-chip[data-timer-mode]").forEach((btn) => {
      btn.addEventListener("click", () => setTimerMode(btn.dataset.timerMode));
    });

    document.querySelectorAll(".preset-chip[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mins = Number(btn.dataset.preset) || 25;
        setCustomTimerMinutes(mins, `Quick ${mins}m Focus`);
        showToast(`Timer set to ${mins} minutes`);
      });
    });

    el.timerMinus5Btn.addEventListener("click", () => adjustTimerMinutes(-5));
    el.timerPlus5Btn.addEventListener("click", () => adjustTimerMinutes(5));

    el.autoCheckOnCompleteToggle.addEventListener("change", () => {
      state.timerPrefs.autoCheckOnComplete = el.autoCheckOnCompleteToggle.checked;
      storage.setJSON(STORAGE_KEYS.timerPrefs, state.timerPrefs);
    });

    // Notifications, Alarm & Sound
    el.requestNotifBtn.addEventListener("click", requestNotificationPermission);
    el.alarmEnabledToggle.addEventListener("change", () => saveAlarmSettings(true));
    el.saveAlarmBtn.addEventListener("click", () => {
      el.alarmEnabledToggle.checked = true;
      saveAlarmSettings(true);
    });
    el.alarmSoundSelect.addEventListener("change", () => saveSoundSettings(true));
    el.alarmVolumeRange.addEventListener("change", () => saveSoundSettings(true));
    el.testAlarmBtn.addEventListener("click", () => {
      alarmAudio.ensureContext();
      triggerAlert({
        title: "Test Study Alarm",
        message: `Audio alarm (${state.sound.tone}) and modal alerts are working properly!`,
        notificationBody: "Your ExamPrep study alarm is ready.",
      });
    });
    el.alarmStartTimerBtn.addEventListener("click", () => {
      const task = state.activeAlertTask;
      dismissAlert();
      if (task && task.durationMin) {
        loadAndStartTimer(task.slotId || task.id, task.text, task.durationMin);
      }
    });
    el.snoozeAlarmBtn.addEventListener("click", snoozeAlert);
    el.dismissAlarmBtn.addEventListener("click", dismissAlert);

    // Task Reminder Modal
    el.closeReminderBtn.addEventListener("click", closeReminderModal);
    el.saveReminderBtn.addEventListener("click", saveTaskReminder);
    el.clearReminderBtn.addEventListener("click", clearTaskReminder);
    el.reminderModal.addEventListener("click", (e) => {
      if (e.target === el.reminderModal) closeReminderModal();
    });

    // Google Sheets Sync Controls
    el.autoSyncToggle.addEventListener("change", () => {
      state.sync.autoSync = el.autoSyncToggle.checked;
      storage.set(STORAGE_KEYS.autoSync, String(state.sync.autoSync));
      updateSyncConfigUI();
      showToast(state.sync.autoSync ? "Real-time auto-sync enabled!" : "Auto-sync paused");
    });
    el.syncSheetsBtn.addEventListener("click", async () => {
      el.syncSheetsBtn.disabled = true;
      await pushPayloadToSheet(buildPayloadForDay(state.selectedDay), { isAuto: false });
      el.syncSheetsBtn.disabled = false;
    });
    el.testConnectionBtn.addEventListener("click", () => testSheetConnection(false));
    el.pullFromSheetBtn.addEventListener("click", pullActiveDayFromSheet);
    el.syncAllWeekBtn.addEventListener("click", syncFullWeekToSheets);

    // Setup Guide Modal
    el.openGuideHeaderBtn.addEventListener("click", openGuideModal);
    el.openGuideBtn.addEventListener("click", openGuideModal);
    el.closeGuideBtn.addEventListener("click", closeGuideModal);
    el.copyScriptBtn.addEventListener("click", copyAppsScriptCode);
    el.guideModal.addEventListener("click", (e) => {
      if (e.target === el.guideModal) closeGuideModal();
    });

    // Keyboard Shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!el.alarmModal.classList.contains("hidden")) {
          dismissAlert();
        } else if (!el.reminderModal.classList.contains("hidden")) {
          closeReminderModal();
        } else if (!el.guideModal.classList.contains("hidden")) {
          closeGuideModal();
        }
        return;
      }

      if (e.code === "Space") {
        const tag = (document.activeElement && document.activeElement.tagName) || "";
        if (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(tag)) return;
        if (!el.alarmModal.classList.contains("hidden") || !el.reminderModal.classList.contains("hidden") || !el.guideModal.classList.contains("hidden")) return;
        e.preventDefault();
        alarmAudio.ensureContext();
        if (state.timer.status === "running") {
          pauseTimer();
        } else if (state.timer.status === "idle" || state.timer.status === "paused") {
          if (state.timer.remainingSeconds <= 0) state.timer.remainingSeconds = state.timer.totalSeconds;
          startTimerTick();
        }
      }
    });
  }

  /* -------------------------------------------------------------------------- */
  /*  Initialize App                                                            */
  /* -------------------------------------------------------------------------- */
  function init() {
    applyTheme(state.theme, false);
    el.appsScriptCodeBlock.textContent = APPS_SCRIPT_CODE;
    el.timerRingProgress.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
    el.timerRingProgress.style.strokeDashoffset = "0";
    el.autoCheckOnCompleteToggle.checked = Boolean(state.timerPrefs.autoCheckOnComplete);

    const activeDateObj = getDateForWeekdayInCurrentWeek(state.selectedDay);
    const firstSlot = getScheduleForDay(state.selectedDay, activeDateObj).slots[0];
    if (firstSlot) {
      state.timer.slotId = firstSlot.id;
      state.timer.label = firstSlot.title;
      state.timer.totalSeconds = firstSlot.durationMin * 60;
      state.timer.remainingSeconds = firstSlot.durationMin * 60;
    }

    loadDataForDay(state.selectedDay);
    updateNotificationUI();
    updateAlarmUI();
    updateSyncConfigUI();
    renderAll();
    renderTimer();
    bindEvents();
    startClockAndAlarmWatcher();

    // Expose lightweight bridge for v3 companion module (features.js)
    window.ExamTrackerBridge = {
      storage,
      getScriptUrl,
      fetchJson: fetchJsonWithJsonpFallback,
      showToast,
      formatDateISO,
      addSyncLog,
      getNotes: () => state.notes,
      getAllSavedTasks: () => {
        const out = [];
        storage.keysWithPrefix(STORAGE_KEYS.tasksPrefix).forEach((k) => {
          const list = storage.getJSON(k, []);
          if (Array.isArray(list)) out.push(...list);
        });
        return out;
      },
      registerV3(hooks) {
        window.ExamTrackerV3 = hooks;
      },
    };

    // Auto-connect & flush offline queue on load when configured in SHEET_CONFIG
    if (navigator.onLine && getScriptUrl()) {
      window.setTimeout(() => {
        if (state.sync.queue.length > 0) {
          flushOfflineQueue();
        } else {
          testSheetConnection(true);
        }
      }, 900);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
