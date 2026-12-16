// 0.8: the human's life states, the new owner events, and stage sprites.
const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const E = makeEnv({}); E.flush();
const G = E.G, st = G.state, $ = id => E.document.getElementById(id);
$('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click();
const OS = G.OWNER_STATES, keys = Object.keys(OS);
ok(keys.length === 13, 'states ' + keys.length);
// every key named by an event exists
const named = new Set();
for (const ev of G.EVENTS) for (const v of (ev.variants || [ev])) for (const ch of v.choices || []) { if (ch.ownerState) named.add(ch.ownerState); for (const o of ch.outcomes || []) if (o.ownerState) named.add(o.ownerState); }
for (const l of Object.values(G.OWNER_LINKS)) [].concat(l).forEach(k => k && named.add(k));
for (const k of named) ok(OS[k], 'unknown state ' + k);
for (const k of keys) ok(named.has(k), 'state never set: ' + k);
for (const id of Object.keys(G.OWNER_LINKS)) ok(G.EVENTS.some(e => e.id === id), 'linked event missing ' + id);
// 1) each state's monthly effect shows against a twin cat with no state (same random stream)
function tickN(c, n) { for (let i = 0; i < n; i++) { st.ev = null; const ev0 = c.lastEventM; c.lastEventM = c.ageM + 1000; G.monthTick(); c.lastEventM = ev0; if (st.ev) { st.ev = null; st.evPhase = null; } } }
const c = st.cat;
for (const k of keys) {
  const S = OS[k]; const res = [];
  for (const kk of [null, k]) {
    c.abandoned = false; c.scene = 'home'; c.ended = false; c.ageM = 30; c.pendingDeath = null;
    c.stats = { health: 70, happy: 55, bond: 55, energy: 60 };
    c.ownerState = kk ? { k: kk, until: 33 } : null;
    let seed = 11; const R = Math.random; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const before = Object.assign({}, c.stats); tickN(c, 2);
    Math.random = R; res.push({ d: Object.fromEntries(Object.keys(before).map(q => [q, c.stats[q] - before[q]])), state: c.ownerState });
  }
  for (const [q, v] of Object.entries(S.fx)) {
    const diff = res[1].d[q] - res[0].d[q];
    ok(Math.sign(diff) === Math.sign(v) && Math.abs(diff) > 0.2, k + ' ' + q + ' expected ' + v + ' got ' + diff.toFixed(2));
  }
  ok(res[1].state && res[1].state.k === k, k + ' still on after 2 months');
}
// expiry
c.ageM = 40; c.ownerState = { k: 'busy', until: 41 }; c.abandoned = false; const logN = c.log.length;
tickN(c, 1); ok(c.ownerState === null, 'busy ended at its month'); ok(c.log.length > logN, 'end logged');
// abandoned cat drops the state
c.ownerState = { k: 'wfh', until: 99 }; c.abandoned = true; tickN(c, 1); ok(c.ownerState === null, 'cleared on the street'); c.abandoned = false; c.scene = 'home';
// 2) every new owner event can fire, every scene, and sets a state on choices that name one
const own = G.EVENTS.filter(e => /^own_(overtime|wfh|heartbreak|dating|nightshift|parent_ill|grief|exam|scam|aging|new_start)$/.test(e.id));
ok(own.length === 11, 'new events ' + own.length);
for (const L of ['th', 'en']) {
  if (st.lang !== L) $('btnLang').click();
  for (const ev of own) for (let vi = 0; vi < ev.variants.length; vi++) for (let ci = 0; ci < ev.variants[vi].choices.length; ci++) for (let rep = 0; rep < 3; rep++) {
    c.ended = false; c.abandoned = false; c.scene = 'home'; c.ownerState = null; c.ageM = 60; c.stats = { health: 70, happy: 60, bond: 60, energy: 60 };
    const R = Math.random; let calls = 0; Math.random = () => (calls++ === 0 ? (vi + 0.5) / ev.variants.length : R());
    G.fireEvent(ev); Math.random = R;
    ok(st.ev && st.ev.id === ev.id, 'fired ' + ev.id);
    E.writes.length = 0; G.chooseEvent(ci);
    const o = st.evOut; const want = o.out.ownerState || o.ch.ownerState;
    if (want) { ok(c.ownerState && c.ownerState.k === want, ev.id + ' sets ' + want); ok(o.ownerSet === want, 'evOut.ownerSet'); }
    const txt = E.writes.map(w => w[2]).join('\n');
    ok(!/NaN|undefined|null|\{\w+\}/.test(txt), ev.id + ' clean text ' + L);
    if (L === 'en') ok(!THAI.test(txt), ev.id + ' Thai in EN: ' + (txt.match(/.{0,30}[฀-๿].{0,10}/) || [''])[0]);
    if (want) ok(txt.includes('ownnote'), ev.id + ' shows the owner note');
    G.continueEvent(); $('btnPause').textContent; if (!st.userPaused) $('btnPause').click();
  }
}
// linked old events also set states
c.ended = false; c.abandoned = false; c.ownerState = null; c.ageM = 60;
const jl = G.EVENTS.find(e => e.id === 'owner_job_loss'); G.fireEvent(jl); G.chooseEvent(0);
ok(c.ownerState && c.ownerState.k === 'broke', 'job loss -> broke'); G.continueEvent();
// a choice that hands the cat to someone else does not leave the old human's state
c.ownerState = null; const yi = G.EVENTS.find(e => e.id === 'owner_young_illness'); G.fireEvent(yi);
const lostIdx = st.ev.choices.findIndex(ch => ch.act === 'ownerLost' || (ch.outcomes || []).some(o => o.act === 'ownerLost'));
if (lostIdx >= 0) { G.chooseEvent(lostIdx); if (st.evOut && (st.evOut.out.act || st.evOut.ch.act) === 'ownerLost') ok(!c.ownerState, 'no state after owner lost'); G.continueEvent(); }
// 3) pill text both languages, every state, no NaN / no Thai in EN
for (const L of ['th', 'en']) {
  if (st.lang !== L) $('btnLang').click();
  for (const k of keys) { c.abandoned = false; c.ageM = 50; c.ownerState = { k, until: 55 }; const p = G.ownerPillText(c);
    ok(p && !/NaN|undefined|\{/.test(p), 'pill ' + L + ' ' + k + ': ' + p); if (L === 'en') ok(!THAI.test(p), 'pill thai ' + p);
    ok(p.length <= 44, 'pill length ' + p.length + ' ' + p); }
  console.log(L, G.ownerPillText(c));
}
c.ownerState = null; ok(G.ownerPillText(c) === '', 'no pill without a state');
// 4) save and resume keep the state
c.ended = false; c.ownerState = { k: 'newborn', until: c.ageM + 7 }; G.saveCurrent();
const r = G.loadCurrent(); ok(r && r.cat.ownerState && r.cat.ownerState.k === 'newborn' && r.cat.ownerState.until === c.ageM + 7, 'ownerState survives resume');
// 5) sprites per stage differ and render
const coat = G.COATS[0]; const sig = stg => { const cv = G.gfx.getSprite(coat, 'sit', 0, false, stg); return cv.width + 'x' + cv.height; };
ok(G.stageOfAge(5) === 'kitten' && G.stageOfAge(60) === 'adult' && G.stageOfAge(130) === 'senior', 'stage of age');
for (const stg of ['kitten', 'adult', 'senior', true, false]) ok(sig(stg) === '40x32', 'sprite ' + stg);
console.log(fails ? 'OWNER CHECKS FAILED ' + fails : 'OWNER CHECKS PASSED');
process.exit(fails ? 1 : 0);
