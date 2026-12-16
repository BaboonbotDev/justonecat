// 0.14: fate. Rare sudden deaths tied to each place, including some lives that end on their very first day.
const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };
const E = makeEnv(); E.flush(); E.document.querySelector = () => null;
const G = E.G, st = G.state, $ = id => E.document.getElementById(id);
const FATES = G.EVENTS.filter(e => e.fate);
ok(FATES.length >= 13, 'fate events ' + FATES.length);
const city = iso => G.CITIES.find(x => x.iso === iso);
function place(c, iso, stray) { c.city = city(iso); c.profile = G.getCityProfile(c.city); c.abandoned = !!stray; c.scene = stray ? 'street' : 'home'; }
function newLife(lang) {
  if (lang === 'en' && st.lang !== 'en') $('btnLang').click();
  if (lang === 'th' && st.lang !== 'th') $('btnLang').click();
  $('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click(); return st.cat;
}
// 1) never in the normal pool
ok(/function evEligible\(c, ev\) \{\n  if \(ev\.fate\) return false;/.test(require('fs').readFileSync(__dirname + '/../src/index.html', 'utf8')), 'fate kept out of the normal pool');
// 2) each fate event, in both languages, ends the life with its own cause, a proper memorial and no stray text
for (const lang of ['th', 'en']) for (const e of FATES) for (let vi = 0; vi < (e.variants ? e.variants.length : 1); vi++) {
  E.flush(); const c = newLife(lang); place(c, 'UA', !!e.abandonedOnly);
  c.dayFate = e.id; E.writes.length = 0;
  G.monthTick(); ok(st.ev && st.ev.id === e.id, 'fired ' + e.id);
  if (!st.ev) continue;
  if (e.variants) { const v = e.variants[vi]; Object.assign(st.ev, v); st.evVar = vi; }
  ok(c.ageM === 2, 'day one keeps age ' + c.ageM);
  // 0.99: off-world dangers are a roll; force the unlucky side here (the lucky side is tested in checks_space)
  const ch0 = e.variants ? e.variants[vi].choices[0] : e.choices[0], rr = Math.random; if (ch0.roll) Math.random = () => 0.9999;
  G.chooseEvent(0); Math.random = rr; G.continueEvent(); E.flush();
  ok(c.ended, 'ended ' + e.id);
  const cause = ch0.roll ? ch0.roll.fail.cause : ch0.cause;
  ok(c.cause === cause, 'cause ' + e.id + ' ' + c.cause);
  const s = G.Store.data.lives[0]; ok(s.firstDay === true, 'firstDay saved');
  const endAge = $('endAge').textContent; ok(endAge.indexOf(lang === 'th' ? 'ในวันแรก' : 'on day one') > 0, 'memorial day one ' + endAge);
  const txt = E.writes.map(w => w[2]).join(' ');
  ok(!/\bNaN\b|\bundefined\b|\{\w+\}|cause_/.test(txt), 'clean text ' + e.id + ' ' + lang);
  if (lang === 'en') ok(!THAI.test($('evTitle').textContent + $('evDesc').textContent + $('evResText').textContent + endAge), 'no thai ' + e.id);
  const eu = G.eulogy(G.viewOf(s), lang); ok(eu && !/\{\w+\}|undefined/.test(eu), 'eulogy ' + eu);
  try { G.buildMemorialCanvas(s, lang); } catch (er) { ok(false, 'card ' + er.message); }
}
// 3) the tag says it is the first day; later fates show the age
{ E.flush(); const c = newLife('th'); place(c, 'UA', true); c.dayFate = 'fate_war_shot'; G.monthTick();
  ok(/วันแรกของชีวิตนี้/.test($('evTag').textContent), 'tag first day ' + $('evTag').textContent); G.chooseEvent(0); G.continueEvent(); E.flush();
  const c2 = newLife('th'); place(c2, 'UA', true); c2.dayFate = null; c2.ageM = 30; G.fireEvent(FATES.find(e => e.id === 'fate_war_blast'));
  ok(!/วันแรก/.test($('evTag').textContent) && /2 ปี/.test($('evTag').textContent), 'tag shows age ' + $('evTag').textContent);
  G.chooseEvent(0); G.continueEvent(); E.flush(); ok(G.Store.data.lives[0].firstDay === false, 'not day one'); }
// 4) how often: chance a life ends by fate over ~12.5 years, and on day one (per place)
function lifeOdds(iso, stray) {
  const c = { city: city(iso), abandoned: stray, scene: stray ? 'street' : 'home', flags: {}, ageM: 2, calMonth: 0, weather: 'sun' }; c.profile = G.getCityProfile(c.city);
  let surv = 1; const cal = 0;
  for (let m = 2; m < 152; m++) { c.ageM = m; c.calMonth = m % 12; c.weather = ['cold', 'continental'].includes(c.city.climate) && (c.calMonth <= 1 || c.calMonth === 11) ? 'snow' : 'sun';
    const tot = G.fateEvents(c).reduce((a, e) => a + G.fateHz(c, e), 0) * (m < 6 ? 2.5 : 1); surv *= 1 - tot; }
  let d = 0; for (let k = 0; k < 20000; k++) if (G.rollDayFate(c)) d++;
  return [1 - surv, d / 20000];
}
const table = [['TH', 0], ['TH', 1], ['US', 0], ['US', 1], ['JP', 0], ['UA', 0], ['UA', 1], ['SD', 1], ['AU', 1], ['RU', 1], ['BR', 1], ['DE', 0], ['SA', 1]];
for (const [iso, s] of table) { const [life, day] = lifeOdds(iso, !!s); console.log(iso, s ? 'stray' : 'home ', 'life', (life * 100).toFixed(1) + '%', 'day one', (day * 100).toFixed(2) + '%');
  ok(life < (G.getCityProfile(city(iso)).conflict === 2 ? 0.65 : 0.45), 'not too deadly ' + iso); ok(day < 0.06, 'day one rare ' + iso); }
{ const [h] = lifeOdds('DE', false), [w] = lifeOdds('UA', true); ok(h < 0.08 && w > 0.2, 'war zone far riskier than a calm home ' + h + ' ' + w); }
// 6) a saved life that was about to meet its day-one fate still meets it after reload
{ E.flush(); const c = newLife('th'); place(c, 'SD', true); c.dayFate = 'fate_war_blast'; G.saveCurrent();
  const r = G.loadCurrent(); ok(r && r.cat.dayFate === 'fate_war_blast', 'day fate saved'); c.dayFate = null; }
console.log(fails ? 'FATE CHECKS FAILED ' + fails : 'FATE CHECKS PASSED');
