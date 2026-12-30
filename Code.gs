/**
 * Unified Exam Study Tracker — Google Apps Script Web App (v6 Complete Cloud Suite)
 *
 * Security (Optional): Set SHARED_SECRET below to a random phrase and pass
 * `?token=...` / `payload.token` if you want to restrict public `/exec` access.
 *
 * Optional morning automation (6 AM Daily Digest):
 *  Apps Script -> Triggers -> Add Trigger -> autoFetchDailyCAToSheet -> Time-driven -> Day timer -> 6am-7am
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
const SHARED_SECRET = ''; // Leave blank for open URL compatibility; set a string to lock endpoints.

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
  return String(str || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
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
    if (SHARED_SECRET && String(payload.token || '') !== SHARED_SECRET) {
      return respond_({ status: 'error', message: 'Unauthorized token' }, null);
    }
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
    if (SHARED_SECRET && String(params.token || '') !== SHARED_SECRET) {
      return respond_({ status: 'error', message: 'Unauthorized token' }, callback);
    }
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
      message: 'Real-time Study Tracker Web App v6 (StudyLog + MockScores + CurrentAffairs + Magazines + AppState + Live RSS) is connected.',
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
}
