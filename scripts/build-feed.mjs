// Builds data/feed.json for the website from the files the agents save.
// Run by the Earth agent after it copies new reports in. No dependencies.
// Usage: node scripts/build-feed.mjs <siteDir>
import fs from "node:fs";
import path from "node:path";

const site = process.argv[2] || ".";
const dataDir = path.join(site, "data");
const reportsDir = path.join(dataDir, "reports");
const KEEP_MS = 7 * 24 * 3600 * 1000;
const now = Date.now();
const problems = [];

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (e) { if (fs.existsSync(file)) problems.push(path.basename(file) + ": " + e.message); return null; }
}

const reports = [];
const all = [];
if (fs.existsSync(reportsDir)) {
  for (const name of fs.readdirSync(reportsDir)) {
    if (!name.endsWith(".json")) continue;
    const r = readJson(path.join(reportsDir, name));
    if (!r || typeof r !== "object" || !r.at) continue;
    const t = Date.parse(r.at);
    if (!Number.isFinite(t) || t - now > 3600e3) continue;
    const rep = Object.assign({ id: name.slice(0, -5) }, r);
    all.push(rep);
    if (now - t <= KEEP_MS) reports.push(rep);
  }
}
reports.sort((a, b) => String(b.at).localeCompare(String(a.at)));

const feed = {
  generated: new Date(now).toISOString(),
  reports: reports.slice(0, 800),
  trackers: readJson(path.join(dataDir, "trackers.json")),
  brief: readJson(path.join(dataDir, "brief.json")),
  alarm: readJson(path.join(dataDir, "alarm.json")),
  audit: readJson(path.join(dataDir, "audit.json")),
};
fs.writeFileSync(path.join(dataDir, "feed.json"), JSON.stringify(feed));
console.log(`feed.json: ${feed.reports.length} reports in the last 7 days`);
if (problems.length) { console.log("Skipped unreadable files:\n  " + problems.join("\n  ")); }

// Archive: every report ever saved, grouped by US Central day, for the archive page.
const centralDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" });
const archDir = path.join(dataDir, "archive");
fs.mkdirSync(archDir, { recursive: true });
const days = {};
for (const r of all) { const d = centralDay.format(new Date(r.at)); (days[d] ||= []).push(r); }
const index = [];
for (const [d, list] of Object.entries(days)) {
  list.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  fs.writeFileSync(path.join(archDir, d + ".json"), JSON.stringify({ day: d, reports: list }));
  let items = 0, urgent = 0;
  for (const r of list) {
    urgent += Array.isArray(r.urgent) ? r.urgent.length : 0;
    for (const s of Object.values(r.sections || {})) items += Array.isArray(s && s.items) ? s.items.length : 0;
  }
  index.push({ day: d, reports: list.length, items, urgent });
}
index.sort((a, b) => b.day.localeCompare(a.day));
fs.writeFileSync(path.join(archDir, "index.json"), JSON.stringify({ generated: feed.generated, days: index }));
console.log(`archive: ${all.length} reports over ${index.length} days`);

// Per-topic archive: every item ever reported for a topic, newest first (data/archive/topic/<key>.json).
const TOPIC_KEYS = ["iran","nk","russia","ukraine","ukrwar","china","taiwan","israel","indpak","latam","global","attacks","cyber","outages","weather","grid","health","border","markets","predict","flights","space","pizzint","ufo","media"];
const topicDir = path.join(archDir, "topic");
fs.mkdirSync(topicDir, { recursive: true });
const byTopic = Object.fromEntries(TOPIC_KEYS.map(k => [k, []]));
const seenItem = new Set();
for (const r of all.slice().sort((a, b) => String(b.at).localeCompare(String(a.at)))) {
  for (const [k, sec] of Object.entries(r.sections || {})) {
    if (!/^[a-z0-9_-]+$/.test(k) || !sec || !Array.isArray(sec.items)) continue;
    for (const it of sec.items) {
      const id = k + "|" + (it.url || "") + "|" + String(it.text || "").slice(0, 60);
      if (seenItem.has(id)) continue;
      seenItem.add(id);
      (byTopic[k] ||= []).push(Object.assign({ at: r.at }, it));
    }
  }
}
for (const [k, items] of Object.entries(byTopic)) {
  fs.writeFileSync(path.join(topicDir, k + ".json"), JSON.stringify({ topic: k, count: items.length, items }));
}
console.log(`topic archive: ${Object.values(byTopic).reduce((a, l) => a + l.length, 0)} items in ${Object.keys(byTopic).length} topics`);
