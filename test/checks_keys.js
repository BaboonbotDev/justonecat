// 1.1: the warm-keyboard story types itself as nonsense first, and mashing the keyboard earns a secret
const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/, BADTXT = /\bNaN\b|\bundefined\b|\bnull\b|\{[a-z]+\}/;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
for (const lang of ['th', 'en']) {
  const E = makeEnv(); E.flush(); const G = E.G, st = G.state, $ = id => E.document.getElementById(id);
  if (lang === 'en') $('btnLang').click();
  $('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); E.flush(); ok(st.screen === 'life', 'life ' + lang);
  const ev = G.EVENTS.find(e => e.id === 'daily_keyboard'); ok(ev && ev.keys && ev.choices.length === 3, 'event exists');
  for (const ch of ev.choices) ok(THAI.test(ch.th + ch.resTh) && !THAI.test(ch.en + ch.resEn) && !BADTXT.test(ch.resEn + ch.resTh), 'text ' + ch.en);
  ok(!THAI.test(ev.en.title + ev.en.desc) && THAI.test(ev.th.title + ev.th.desc), 'title/desc');
  st.cat.ageM = 12; st.cat.abandoned = false; ok(G.evEligible(st.cat, ev), 'eligible for a 1-year-old');
  G.fireEvent(ev); E.writes.length = 0; G.chooseEvent(1);
  const final = $('evResText').textContent; E.flush();
  const w = E.writes.filter(x => x[0] === 'evResText').map(x => String(x[2]));
  ok(w.length >= 10, 'types in steps ' + w.length);
  const junk = w.slice(1, -1); ok(junk.length && junk.every(x => lang === 'th' ? /^[ฟหกดสวงเ]+$/.test(x) : /^[asdfjkl;]+$/.test(x)), 'nonsense keys ' + lang + ' ' + junk.slice(0, 3).join('|'));
  ok(w[w.length - 1] === final && $('evResText').textContent === final, 'ends on the real text');
  ok(lang === 'th' || !w.some(x => THAI.test(x)), 'no Thai in EN');
  G.continueEvent(); E.flush();
  // mashing keys during a life
  ok(!G.Store.data.ach.got.keysmash, 'locked at first');
  for (const k of 'asdfjk') E.key(k); E.flush(); ok(!G.Store.data.ach.got.keysmash, 'six keys is not a mash');
  for (const k of 'qwertyui') E.key(k);
  const tw = E.writes.filter(x => x[0] === 'toast').map(x => String(x[2])); ok(tw.some(x => /⌨️/.test(x) && !BADTXT.test(x) && (lang === 'th' ? THAI.test(x) : !THAI.test(x))), 'cat toast ' + tw.join(' | '));
  E.flush(); ok(!!G.Store.data.ach.got.keysmash, 'secret unlocked');
  // digits and space stay shortcuts, not mashing
  const E2 = makeEnv(); E2.flush(); E2.document.getElementById('btnNewLife').click(); E2.document.getElementById('btnBorn').click(); E2.document.getElementById('btnStartLife').click(); E2.flush();
  for (let i = 0; i < 12; i++) E2.key(i % 2 ? ' ' : String(i % 9)); E2.flush(); ok(!E2.G.Store.data.ach.got.keysmash, 'digits and space do not count');
}
console.log(fails ? 'KEYS CHECKS FAILED ' + fails : 'KEYS CHECKS PASSED'); process.exit(fails ? 1 : 0);
