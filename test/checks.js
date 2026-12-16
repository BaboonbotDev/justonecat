const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/;
let fails = 0; const ok = (cond, msg) => { if (!cond) { fails++; console.log('FAIL', msg); } };
// 1) i18n completeness of events
{
  const E = makeEnv(); E.flush();
  const evs = E.G.EVENTS; const ids = new Set();
  for (const ev0 of evs) {
    ok(!ids.has(ev0.id), 'dup id ' + ev0.id); ids.add(ev0.id);
   for (const sc of [ev0, ...(ev0.variants || [])]) { const ev = Object.assign({ id: ev0.id }, sc);
    ok(ev.th && ev.th.title && ev.th.desc && ev.en && ev.en.title && ev.en.desc, 'text ' + ev.id);
    ok(!THAI.test(ev.en.title + ev.en.desc), 'thai in en ' + ev.id);
    for (const ch of ev.choices) {
      ok(ch.th && ch.en && !THAI.test(ch.en), 'choice ' + ev.id);
      const outs = ch.roll ? [ch.roll.ok, ch.roll.fail] : ch.outcomes ? ch.outcomes : [ch];
      for (const o of outs) { ok(o && o.resTh && o.resEn && !THAI.test(o.resEn), 'result ' + ev.id); }
      for (const o of outs) { const a = o.act || ch.act; if (a) ok(['abandon','adopt','palace','move','dog','cat2','partner','baby','newOwner','grandma','migrate','refugee','perish','fate','toEarth','ownerLost','adoptRich','draftAway','ownerBack','diet','sold','breakup'].includes(a), 'act ' + a + ' in ' + ev.id); }
    }
   }
  }
  console.log('events', evs.length, 'checked');
}
// 2) full UI pass in each language, scanning everything written to the page
function uiPass(lang, era, blockStorage) {
  const E = makeEnv({ blockStorage }); E.flush();
  const G = E.G, st = G.state, $ = id => E.document.getElementById(id);
  if (lang === 'en') $('btnLang').click();
  if (era) st.era = era;
  E.writes.length = 0;
  $('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click();
  const c = st.cat; let g = 0, kinds = ['nap', 'zoomies', 'nuzzle', 'treat'];
  while (!c.ended && g++ < 400) {
    if (g % 2) { st.cdUntil = 0; const k = kinds[g % 4]; $('act' + k[0].toUpperCase() + k.slice(1)).click(); }
    G.monthTick();
    if (st.ev) { G.chooseEvent(g % st.ev.choices.length); G.continueEvent(); }
  }
  E.flush();
  try { G.buildMemorialCanvas(st.viewing || G.Store.data.lives[0], lang); } catch (e) { ok(false, 'card ' + e.message); }
  $('btnPast') && $('btnPast').click();
  const bad = E.writes.filter(([id, k, v]) => /\bNaN\b|\bundefined\b|\bnull\b/.test(v.replace(/<[^>]+>/g, '')));
  ok(!bad.length, lang + ' NaN/undefined/null: ' + JSON.stringify(bad.slice(0, 3)));
  if (lang === 'en') {
    const th = E.writes.filter(([id, k, v]) => THAI.test(v.replace(/<[^>]*>/g, '').replace(/ไทย/g, '')));
    ok(!th.length, 'Thai in EN: ' + JSON.stringify(th.slice(0, 5).map(x => [x[0], x[2].slice(0, 120)])));
  }
  return { E, c, st };
}
for (const lang of ['th', 'en']) for (const era of ['be', 'ce']) { const r = uiPass(lang, era); const w = r.E.writes.find(x => x[0] === 'endYears'); console.log(lang, era, 'endYears:', w && w[2]); }
// 3) storage blocked
try { uiPass('th', null, true); console.log('storage blocked: ok'); } catch (e) { ok(false, 'storage blocked crash ' + e.message); }
// 4) old (1.1) save loads: a v1 life summary with no tags
{
  const E0 = makeEnv(); E0.flush();
  const raw = { settings: { lang: 'th', bgm: true, sfx: true, pace: 'cozy' }, dex: { breeds: {}, cities: {} }, lives: [{ v: 1, id: 'x1', nameIdx: 0, coatId: E0.G.COATS[0].id, birthCityKey: E0.G.CITIES[0].key, cityKey: E0.G.CITIES[0].key, cities: [E0.G.CITIES[0].key], ageM: 150, persona: 'chill', cause: 'peaceful', scene: 'home', memories: [], history: [], stats: { health: 50, happy: 50, bond: 80, energy: 50 }, start: { y: 2026, m: 1 }, end: { y: 2038, m: 7 }, endedAt: 1 }] };
  const fs = require('fs');
  const { makeEnv: mk } = require('./harness');
  const E = mk(); E.storageMap.set('cat600m.v1', JSON.stringify(raw)); E.G.Store.load();
  ok(E.G.Store.data.settings.era === 'auto' && Array.isArray(E.G.Store.data.evRecent), 'old save migrate');
  try { E.G.buildMemorialCanvas(E.G.Store.data.lives[0], 'th'); console.log('old save card: ok'); } catch (e) { ok(false, 'old save card ' + e.message); }
}
console.log(fails ? fails + ' FAILS' : 'ALL CHECKS PASSED');
