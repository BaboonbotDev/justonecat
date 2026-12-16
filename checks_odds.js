const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/;
const E = makeEnv({}); E.flush();
const G = E.G, st = G.state, $ = id => E.document.getElementById(id); let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
$('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click();
const c = st.cat;
let withOdds = 0, all = 0;
for (const ev of G.EVENTS) for (const sc of [ev, ...(ev.variants || [])]) for (const ch of sc.choices) {
  all++; const o = G.choiceOdds(c, ch); if (!o) continue; withOdds++;
  ok(o.p >= 0.05 && o.p <= 0.95 && Number.isFinite(o.p), 'p range ' + ev.id + ' ' + o.p);
  for (const L of ['th', 'en']) { const x = G.oddsText(o, L); ok(!/NaN|undefined/.test(x.pct + x.why), 'text ' + ev.id); if (L === 'en') ok(!THAI.test(x.why), 'thai en ' + ev.id); }
}
console.log('choices with odds', withOdds, 'of', all);
// condition and personality move the odds
const ev = G.EVENTS.find(e => e.choices.some(ch => ch.roll)); const ch = ev.choices.find(ch => ch.roll);
const set = (h, hap, b, en, p) => { Object.assign(c.stats, { health: h, happy: hap, bond: b, energy: en }); c.persona = p; };
set(95, 95, 95, 80, 'cuddle'); const hi = G.choiceOdds(c, ch).p;
set(20, 20, 20, 10, 'chaos'); const lo = G.choiceOdds(c, ch).p;
console.log(ev.id, 'strong cat', hi.toFixed(2), 'weak cat', lo.toFixed(2));
ok(hi - lo >= 0.15, 'spread ' + (hi - lo));
// the shown odds are the real odds
for (const [lbl, args] of [['strong', [95, 95, 95, 80, 'chill']], ['weak', [20, 20, 20, 10, 'chaos']]]) {
  set(...args); const p = G.choiceOdds(c, ch).p; let good = 0, N = 3000;
  for (let i = 0; i < N; i++) { set(...args); c.ended = false; st.ev = ev; st.evPhase = 'choose'; G.chooseEvent(ev.choices.indexOf(ch)); if (st.evOut.rolled) good++; st.ev = null; st.evPhase = null; st.evOut = null; }
  console.log(lbl, 'shown', p.toFixed(3), 'observed', (good / N).toFixed(3)); ok(Math.abs(good / N - p) < 0.03, 'calibration ' + lbl);
}
// outcome-based (0.5 real events) also follow the shown odds
const rf = G.EVENTS.find(e => e.id === 'real_urban_flood'); const ch2 = rf.choices.find(x => G.choiceOdds(c, x));
if (ch2) { set(90, 90, 90, 80, 'chill'); const p = G.choiceOdds(c, ch2).p; let good = 0, N = 3000; for (let i = 0; i < N; i++) { set(90, 90, 90, 80, 'chill'); st.ev = rf; st.evPhase = 'choose'; G.chooseEvent(rf.choices.indexOf(ch2)); if (st.evOut.rolled) good++; st.ev = null; st.evPhase = null; st.evOut = null; } console.log('flood shown', p.toFixed(3), 'observed', (good / N).toFixed(3)); ok(Math.abs(good / N - p) < 0.03, 'calibration outcomes'); }
// rendered choice buttons
for (const L of ['th', 'en']) {
  st.lang = L; set(70, 70, 70, 60, 'cuddle'); c.ended = false; E.writes.length = 0; G.fireEvent(ev); E.flush(); $('spd1').click();
  const html = E.writes.filter(w => w[0] === 'evChoices').map(w => w[2]).join('');
  ok(/🎲 ~\d+%/.test(html), 'badge shown ' + L + ' ' + html.slice(0, 200));
  ok(!/NaN|undefined|null/.test(html.replace(/<[^>]+>/g, '')), 'clean ' + L);
  if (L === 'en') ok(!THAI.test(html.replace(/<[^>]+>/g, '')), 'thai in en buttons ' + html.replace(/<[^>]+>/g, ''));
  console.log(L, html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 260));
  G.chooseEvent(ev.choices.indexOf(ch)); E.flush(); const pk = E.writes.filter(w => w[0] === 'evPicked').map(w => w[2]).pop(); console.log(' picked:', pk); ok(/~\d+%/.test(pk || ''), 'picked odds'); G.continueEvent();
}
console.log(fails ? 'FAILED ' + fails : 'ODDS CHECKS PASSED');
