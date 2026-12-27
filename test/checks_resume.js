const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
// 1) play part of a life, stop with an event open
// a few lives end on their first day (rare fates), so try again until one reaches an open event after 40 months
let A, GA, sa, $a, ca, g;
for (let tries = 0; tries < 12; tries++) {
  A = makeEnv({}); A.flush();
  GA = A.G; sa = A.G.state; $a = id => A.document.getElementById(id);
  $a('btnNewLife').click(); $a('btnBorn').click(); $a('catName').value = 'Mochi'; $a('btnStartLife').click(); $a('btnPause').click();
  ca = sa.cat; g = 0;
  while (!ca.ended && g++ < 300) { GA.monthTick(); if (sa.ev) { if (ca.ageM > 40) break; GA.chooseEvent(0); GA.continueEvent(); } }
  if (sa.ev && !ca.ended) break;
}
ok(sa.ev && !ca.ended, 'stopped at an open event at age ' + ca.ageM);
const snap = { ageM: ca.ageM, stats: JSON.stringify(ca.stats), city: ca.city.key, coat: ca.coat.id, mem: ca.memories.length, log: ca.log.length, seen: Object.keys(ca.seen).length, title: sa.ev.en.title, home: ca.home, persona: ca.persona };
A.document.hidden = true; // tab goes to background / closed
GA.saveCurrent();
const saved = A.storageMap.get('cat600m.cur'); ok(saved && saved.length > 200, 'saved ' + (saved || '').length + ' bytes');
console.log('saved bytes', saved.length, 'age', snap.ageM, 'event', snap.title);
// 2) a fresh page opens: continue button, same cat, same event
for (const L of ['th', 'en']) {
  const B = makeEnv({}); for (const [k, v] of A.storageMap) B.storageMap.set(k, v);
  B.flush(); const G = B.G, st = G.state, $ = id => B.document.getElementById(id);
  G.Store.load(); if (L === 'en') $('btnLang').click(); $('btnHomeTop') ; B.writes.length = 0;
  // go home to render the button
  st.screen = 'origin'; $('btnNewLife'); 
  const bt = $('btnResume'); G.loadCurrent && 0;
  // renderHome is reached through showScreen('home') via language switch or boot; call boot path again
  B.win.CAT600M && 0;
  const r = G.loadCurrent(); ok(r && r.cat.ageM === snap.ageM, 'load ' + L);
  // simulate the home screen
  const hb = B.document.getElementById('btnResume');
  B.writes.length = 0; G.resumeLife(); B.flush();
  const c = st.cat;
  ok(c.ageM === snap.ageM && JSON.stringify(c.stats) === snap.stats && c.city.key === snap.city && c.coat.id === snap.coat && c.home === snap.home && c.persona === snap.persona, 'cat restored ' + L);
  ok(c.memories.length === snap.mem && c.log.length === snap.log && Object.keys(c.seen).length === snap.seen, 'history restored ' + L);
  ok(G.COATS.includes(c.coat) && G.CITIES.includes(c.city), 'refs relinked');
  ok(st.ev && st.ev.en.title === snap.title && st.evPhase === 'choose', 'event reopened ' + L + ' ' + (st.ev && st.ev.en.title));
  ok(nameOk = /Mochi/.test(G.state.cat.customName), 'name');
  // play to the end
  let n = 0; G.chooseEvent(0); G.continueEvent();
  while (!c.ended && n++ < 400) { G.monthTick(); if (st.ev) { G.chooseEvent(n % st.ev.choices.length); G.continueEvent(); } }
  B.flush();
  ok(c.ended, 'life ends ' + L);
  ok(!B.storageMap.has('cat600m.cur'), 'unfinished life cleared at the end ' + L);
  const bad = B.writes.filter(([id, k, v]) => /\bNaN\b|\bundefined\b|\bnull\b/.test(String(v).replace(/<[^>]+>/g, ''))); ok(!bad.length, 'clean writes ' + L + JSON.stringify(bad.slice(0, 2)));
}
// 3) the home button: shown with name and age, hidden when nothing is saved
{
  const B = makeEnv({}); for (const [k, v] of A.storageMap) B.storageMap.set(k, v); B.flush();
  const G = B.G, $ = id => B.document.getElementById(id);
  $('btnLang').click(); $('btnLang').click(); // language switch re-renders the home screen
  B.writes.length = 0; G.state.lang = 'en'; G.state.screen = 'end';
  // reach the home screen
  const home = B.document.getElementById('btnHome') || null;
  G.resumeLife(); // into the life
  B.document.hidden = false;
}
{
  const B = makeEnv({}); for (const [k, v] of A.storageMap) B.storageMap.set(k, v); B.flush();
  const G = B.G; B.writes.length = 0;
  for (const L of ['th', 'en']) { G.state.lang = L; const w0 = B.writes.length; B.win.eval ? 0 : 0; }
}
// use the exported internals to render the button text in both languages
{
  const B = makeEnv({}); for (const [k, v] of A.storageMap) B.storageMap.set(k, v); B.flush();
  const G = B.G, $ = id => B.document.getElementById(id);
  for (const L of ['th', 'en']) {
    G.state.lang = L; B.writes.length = 0; $('btnBorn'); G.state.screen = 'origin';
    $('btnLang').click(); if (G.state.lang !== L) $('btnLang').click();
    const w = B.writes.filter(x => x[0] === 'btnResume').map(x => x[2]).pop();
    console.log('button', G.state.lang, w);
    ok(w && /Mochi/.test(w), 'button text ' + G.state.lang + ' ' + w);
    if (G.state.lang === 'en') ok(w && !THAI.test(w), 'thai in en button ' + w);
    ok($('btnResume').hidden === false, 'button shown');
  }
  B.storageMap.delete('cat600m.cur'); $('btnLang').click(); ok($('btnResume').hidden === true, 'button hidden when nothing saved');
}
// 4) corrupt or blocked storage never crashes
{ const B = makeEnv({}); B.storageMap.set('cat600m.cur', '{bad json'); B.flush(); try { B.G.resumeLife(); ok(B.G.state.screen !== 'life', 'corrupt stays home'); } catch (e) { ok(false, 'corrupt crash ' + e.message); } }
{ const B = makeEnv({}); B.storageMap.set('cat600m.cur', JSON.stringify({ v: 1, cat: JSON.stringify({ coat: { $coat: 'nope' }, city: { $city: 'XX:Nowhere' }, stats: {}, ageM: 5 }) })); B.flush(); ok(B.G.loadCurrent() === null, 'unknown breed rejected'); }
{ const B = makeEnv({ blockStorage: true }); B.flush(); const $ = id => B.document.getElementById(id); try { $('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); B.G.monthTick(); B.G.saveCurrent(); ok(B.G.loadCurrent() === null, 'blocked returns null'); console.log('blocked storage: ok'); } catch (e) { ok(false, 'blocked crash ' + e.message); } }
console.log(fails ? 'FAILED ' + fails : 'RESUME CHECKS PASSED');
