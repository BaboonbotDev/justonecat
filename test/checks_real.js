const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/;
const E = makeEnv({}); E.flush();
const G = E.G, st = G.state, $ = id => E.document.getElementById(id); let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
$('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click();
const c = st.cat;
const REAL = G.EVENTS.filter(e => /^real_/.test(e.id));
ok(REAL.length === 10, 'real events ' + REAL.length);
const cityFor = iso => G.CITIES.find(x => x.iso === iso);
const setFor = { real_urban_flood: 'TH', real_storm: 'PH', real_aftershock: 'TR', real_powercut: 'NG', real_water_short: 'ZA', real_volcano: 'ID', real_newyear_fireworks: 'NL', real_dengue: 'TH', real_rent: 'HK', real_street_flood: 'BD' };
const monthFor = { real_urban_flood: 7, real_storm: 8, real_newyear_fireworks: 11, real_dengue: 7, real_street_flood: 7 };
let totalFires = 0;
for (const e of REAL) {
  const city = cityFor(setFor[e.id]); ok(city, 'city ' + e.id); if (!city) continue;
  c.city = city; c.calMonth = monthFor[e.id] != null ? monthFor[e.id] : 5; c.ageM = 40; c.abandoned = !!e.abandonedOnly; c.ended = false;
  ok(e.cond(c), 'cond true ' + e.id);
  // outside its places the event must not fire
  const far = cityFor('IS') || cityFor('NO'); if (far && !['real_volcano', 'real_rent'].includes(e.id)) { const keep = c.city; c.city = far; ok(!e.cond(c), 'cond false far ' + e.id); c.city = keep; }
  const titles = new Set(), results = new Set();
  for (let i = 0; i < 80; i++) {
    c.ended = false; c.abandoned = !!e.abandonedOnly; c.city = city; c.stats.health = 70; c.stats.happy = 70;
    G.fireEvent(e); const ev = st.ev; ok(ev && ev.id === e.id, 'fired ' + e.id); if (!ev) continue; totalFires++;
    titles.add(ev.en.title);
    const k = i % ev.choices.length; G.chooseEvent(k); const o = st.evOut && st.evOut.out; ok(o && o.resEn, 'out ' + e.id);
    if (o) { results.add(k + '|' + o.resEn); ok(!THAI.test(o.resEn) && THAI.test(o.resTh), 'lang ' + e.id); }

    G.continueEvent(); st.ev = null;
  }
  const bad = E.writes.filter(([id, k, v]) => /\bNaN\b|\bundefined\b|\bnull\b/.test(String(v).replace(/<[^>]+>/g, ''))); ok(!bad.length, 'writes ' + e.id + JSON.stringify(bad.slice(0, 2))); E.writes.length = 0;
  ok(titles.size === e.variants.length, e.id + ' scenes ' + titles.size + '/' + e.variants.length);
  const choices = e.variants.reduce((a, v) => a + v.choices.length, 0);
  ok(results.size > choices / 2, e.id + ' outcome variety ' + results.size);
  console.log(e.id, 'scenes', titles.size, 'distinct results', results.size);
}
// stats page in both languages, fresh and after play
for (const L of ['th', 'en']) {
  st.lang = L; E.writes.length = 0; G.renderStats(); const body = E.writes.map(w => w[2]).join('|'); const txt = G.statsText(L);
  ok(body.length > 50 && !/undefined|NaN|null/.test(body + txt), 'stats clean ' + L + ' ' + body);
  if (L === 'en') ok(!THAI.test(body), 'thai in en stats body');
  if (L === 'en') ok(!THAI.test(txt), 'thai in en stats ' + txt);
  console.log('--- stats ' + L + '\n' + txt);
}
const S = G.Store.data.stats;
ok(S.sessions >= 1 && S.started >= 1, 'counters ' + JSON.stringify([S.sessions, S.started]));
ok((S.ev.real_urban_flood || 0) >= 80, 'event counter ' + S.ev.real_urban_flood);
// zero-state stats: no divide by zero
{ const E2 = makeEnv({ blockStorage: true }); E2.flush(); const G2 = E2.G; G2.state.lang = 'en'; const t2 = G2.statsText('en'); ok(!/NaN|undefined|Infinity/.test(t2) && !THAI.test(t2), 'zero stats ' + t2); E2.document.getElementById('btnStats').click(); console.log('--- zero/blocked\n' + t2); }
console.log('real fires', totalFires);
console.log(fails ? 'FAILED ' + fails : 'REAL CHECKS PASSED');
