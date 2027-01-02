/**
 * tests/qa-check.mjs — Zero-Dependency Automated QA, Security & Regression Suite
 * Run in CI (GitHub Actions) or locally with: `node tests/qa-check.mjs`
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();
let passed = 0;

function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  PASS  ${name}`);
}

function walkFiles(dir, ext) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full, ext));
    else if (full.endsWith(ext)) out.push(full);
  }
  return out;
}

console.log("Job Prep Automated QA Suite");

// 1. JSON files parse cleanly
test("manifest.json & verified-courses.json are valid JSON", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
  assert.ok(manifest.name && manifest.short_name && Array.isArray(manifest.icons));
  const courses = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/data/verified-courses.json"), "utf8"));
  assert.ok(Array.isArray(courses) && courses.length > 0);
  for (const c of courses) {
    assert.ok(c.id && c.title && c.subject && /^https:\/\//.test(c.playlistUrl), `Invalid course entry: ${c.id}`);
  }
});

// 2. HTML duplicate IDs, broken local refs, unsafe target=_blank, valid JSON-LD
const htmlPages = [
  path.join(ROOT, "index.html"),
  path.join(ROOT, "admin.html"),
  path.join(ROOT, "offline.html"),
  ...walkFiles(path.join(ROOT, "exams"), ".html"),
];

for (const page of htmlPages) {
  const rel = path.relative(ROOT, page);
  const html = fs.readFileSync(page, "utf8");

  test(`${rel}: unique IDs & valid local refs`, () => {
    const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.deepEqual(dupes, [], `Duplicate IDs in ${rel}: ${dupes.join(", ")}`);

    const refs = [...new Set([...html.matchAll(/(?:href|src)="(\.{1,2}\/[^"#?]+)/g)].map((m) => m[1]))];
    for (const r of refs) {
      const target = path.resolve(path.dirname(page), r);
      assert.ok(fs.existsSync(target), `Broken ref ${r} in ${rel}`);
    }

    const unsafeBlank = [...html.matchAll(/<a[^>]*target="_blank"[^>]*>/g)].filter((m) => !/noopener/.test(m[0]));
    assert.equal(unsafeBlank.length, 0, `Unsafe target=_blank in ${rel}`);
  });
}

test("index.html JSON-LD parses validly", () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const m = html.match(/<script type="application\/ld\+json">\s*(\{[\s\S]*?\})\s*<\/script>/);
  assert.ok(m, "Missing JSON-LD");
  const parsed = JSON.parse(m[1]);
  assert.ok(parsed["@context"] && (parsed["@type"] || Array.isArray(parsed["@graph"])));
});

// 3. Service Worker asset completeness
test("sw.js caches all local JS/CSS and zero missing paths", () => {
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const refs = [...new Set([...sw.matchAll(/"\.\/([^"]*)"/g)].map((m) => m[1]))].filter(Boolean);
  for (const r of refs) {
    assert.ok(fs.existsSync(path.join(ROOT, r)), `Missing sw.js asset: ${r}`);
  }
  const refSet = new Set(refs.map((r) => path.normalize(r)));
  for (const dir of ["js", "css"]) {
    const ext = dir === "js" ? ".js" : ".css";
    for (const file of walkFiles(path.join(ROOT, dir), ext)) {
      const rel = path.normalize(path.relative(ROOT, file));
      assert.ok(refSet.has(rel), `Uncached ${dir} file in sw.js: ${rel}`);
    }
  }
});

// 4. Security scan
test("no dangerous JS patterns or hardcoded secrets", () => {
  const targets = [
    ...walkFiles(path.join(ROOT, "js"), ".js"),
    ...walkFiles(path.join(ROOT, "integrations"), ".js"),
    path.join(ROOT, "index.html"),
    path.join(ROOT, "admin.html"),
    path.join(ROOT, "offline.html"),
    path.join(ROOT, "Code.gs"),
    path.join(ROOT, "sw.js"),
  ];
  const bad = ["eval(", "new Function", "document.write", "outerHTML", "AIza", "sk-live", "sk-proj", "ghp_", "AKIA"];
  for (const file of targets) {
    const txt = fs.readFileSync(file, "utf8");
    for (const p of bad) {
      assert.ok(!txt.includes(p), `Found forbidden pattern "${p}" in ${path.relative(ROOT, file)}`);
    }
  }
});

// 5. Unit tests for js/utils/helpers.js
test("helpers.js unit tests (escapeHtml, safeUrl, csvEscape, parseCsvLine, stripDangerousKeys)", () => {
  const src = fs.readFileSync(path.join(ROOT, "js/utils/helpers.js"), "utf8");
  const ctx = {
    window: { location: { href: "https://dilipk2026.github.io/Job-Prep/" } },
    URL,
    setTimeout,
    clearTimeout,
  };
  vm.runInNewContext(src, ctx);
  const u = ctx.window.JobPrep.utils;
  assert.equal(u.escapeHtml('<script>"x"</script>'), "&lt;script&gt;&quot;x&quot;&lt;/script&gt;");
  assert.equal(u.safeUrl("javascript:alert(1)"), "");
  assert.equal(u.safeUrl("https://pib.gov.in/"), "https://pib.gov.in/");
  assert.equal(u.csvEscape('a"b,c'), '"a""b,c"');
  assert.deepEqual(u.parseCsvLine('"a,b",c,"d""e"'), ["a,b", "c", 'd"e']);
  const clean = u.stripDangerousKeys(JSON.parse('{"ok":1,"__proto__":{"polluted":true}}'));
  assert.equal(clean.ok, 1);
  assert.equal(({}).polluted, undefined);
});

// 6. Supabase SQL schema RLS enforcement check
test("all supabase/*.sql tables enable Row-Level Security (RLS)", () => {
  const sqlDir = path.join(ROOT, "supabase");
  const sqlFiles = walkFiles(sqlDir, ".sql");
  assert.ok(sqlFiles.length >= 4, "Expected at least 4 supabase SQL schema files");
  for (const file of sqlFiles) {
    const txt = fs.readFileSync(file, "utf8");
    const tables = [...txt.matchAll(/^create table if not exists\s+public\.([a-z0-9_]+)/gim)].map((m) => m[1]);
    const rls = new Set([...txt.matchAll(/^alter table\s+public\.([a-z0-9_]+)\s+enable row level security;/gim)].map((m) => m[1]));
    for (const t of tables) {
      assert.ok(rls.has(t), `Table public.${t} missing RLS in ${path.relative(ROOT, file)}`);
    }
  }
});

console.log(`\nALL ${passed} AUTOMATED QA SUITES PASSED.`);
