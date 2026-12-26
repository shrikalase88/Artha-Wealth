import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const masterPath = path.resolve(import.meta.dirname, "../lib/fund-master.json");
const master = JSON.parse(fs.readFileSync(masterPath, "utf8"));

assert(Array.isArray(master) && master.length >= 50, "Expected at least 50 verified AMFI schemes");

const seenCodes = new Set();
const seenIsins = new Set();
for (const item of master) {
  assert(typeof item.code === "string" && /^\d{6}$/.test(item.code), `Invalid scheme code: ${item.code}`);
  assert(!seenCodes.has(item.code), `Duplicate code: ${item.code}`);
  seenCodes.add(item.code);

  assert(typeof item.isin === "string" && item.isin.startsWith("INF"), `Missing/invalid ISIN on ${item.code}`);
  assert(!seenIsins.has(item.isin), `Duplicate ISIN: ${item.isin}`);
  seenIsins.add(item.isin);

  assert(typeof item.amc === "string" && item.amc.length > 3, `Missing AMC on ${item.code}`);
  assert(typeof item.name === "string" && item.name.length > 3, `Missing name on ${item.code}`);
  assert(typeof item.nav === "number" && item.nav > 0, `Invalid NAV on ${item.code}`);
  assert(typeof item.return_1y === "number", `Missing return_1y on ${item.code}`);
  assert(typeof item.return_3y === "number", `Missing return_3y on ${item.code}`);
}

// Regression guard for P0 Motilal Midcap #120468 mismatch
const motilal = master.find((f) => f.name.toLowerCase().includes("motilal oswal midcap"));
assert(motilal, "Motilal Oswal Midcap Fund missing from fund-master");
assert.equal(motilal.code, "127042", "Motilal Oswal Midcap Fund must map to AMFI #127042");
assert.equal(motilal.isin, "INF247L01445");
assert(!master.some((f) => f.code === "120468" && f.name.includes("Motilal")), "Stale 120468 Motilal mapping detected");

// Cross-check against live official AMFI NAVAll.txt when network is available
if (process.env.VERIFY_LIVE_AMFI === "1") {
  const res = await fetch("https://portal.amfiindia.com/spages/NAVAll.txt");
  assert(res.ok, `AMFI fetch failed: HTTP ${res.status}`);
  const text = await res.text();
  const amfiMap = new Map();
  for (const line of text.split(/\r?\n/)) {
    const parts = line.split(";");
    if (parts.length >= 8 && /^\d+$/.test(parts[0].trim())) {
      amfiMap.set(parts[0].trim(), { isin: parts[1].trim(), name: parts[3].trim() });
    }
  }
  for (const item of master) {
    const live = amfiMap.get(item.code);
    assert(live, `Scheme ${item.code} (${item.name}) not found in live AMFI NAVAll.txt`);
    assert.equal(live.isin, item.isin, `ISIN mismatch on ${item.code}: expected ${item.isin}, got ${live.isin}`);
  }
  console.log(`PASS: All ${master.length} schemes match live official AMFI NAVAll.txt ISINs.`);
} else {
  console.log(`PASS: All ${master.length} schemes passed structural & regression identity checks.`);
}
