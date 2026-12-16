// 0.15: secret achievements
const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };
const E = makeEnv(); E.flush(); E.document.querySelector = () => null;
const G = E.G, st = G.state, $ = id => E.document.getElementById(id), A = () => G.Store.data.ach;
ok(G.ACH.length >= 20, 'count ' + G.ACH.length);
{ const ids = new Set(); for (const a of G.ACH) { ok(!ids.has(a.id), 'dup ' + a.id); ids.add(a.id);
  ok(a.th.length === 3 && a.en.length === 3 && a.th.every(x => x && THAI.test(x) || /SR/.test(x)) && a.en.every(x => x && !THAI.test(x)), 'text ' + a.id); ok(a.ico && a.on, 'ico/on ' + a.id); } }
// home button and modal, both languages, locked
G.renderHome(); ok(/^🏆 ความลับ 0\/\d+$/.test($('btnAch').textContent), 'home btn ' + $('btnAch').textContent);
$('btnAch').click(); ok(/0 จาก/.test($('achCount').textContent), 'count th'); ok(($('achBody').innerHTML.match(/🔒/g) || []).length === G.ACH.length, 'all locked');
ok(!/undefined|NaN|\{\w+\}/.test($('achBody').innerHTML), 'locked clean');
function life() { $('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click(); return st.cat; }
// maker: name SR
$('btnNewLife').click(); $('btnBorn').click(); $('catName').value = 'sr'; $('btnStartLife').click(); $('btnPause').click();
E.flush(); ok(A().got.maker, 'maker unlocked'); ok(/ผู้สร้าง/.test($('toast').textContent), 'toast ' + $('toast').textContent);
// day one + hands off + fate counter
{ const c = st.cat; c.flags.autoAll = true; c.dayFate = 'fate_road_home'; c.abandoned = false; G.monthTick(); G.chooseEvent(0); G.continueEvent(); E.flush();
  ok(A().got.day_one, 'day one'); ok(A().got.hands_off, 'hands off'); ok(A().n.fate === 1, 'fate n ' + A().n.fate); }
// turning Auto off in a life loses hands_off
{ delete A().got.hands_off; const c = life(); st.autoSkip = true; c.flags.autoAll = true; G.toggleAuto(); ok(c.flags.autoAll === false, 'auto off clears'); st.autoSkip = false; }
// month checks
{ const c = st.cat; c.stats.bond = 100; c.flags.chubby = true; G.achCheck('month', c); c.companions.dog = c.companions.cat2 = c.companions.baby = true; c.ownerGen = 2; G.monthTick(); if (st.ev) { G.chooseEvent(0); G.continueEvent(); }
  for (const k of ['soulmate', 'chubby', 'full_house', 'third_human']) ok(A().got[k], 'month ' + k); }
// taps: 20 within 10 s
{ const c = st.cat; st.catTaps = []; const now = Date.now(); for (let i = 0; i < 19; i++) st.catTaps.push(now); G.achCheck('tap', c); ok(!A().got.pester, 'not yet'); st.catTaps.push(now); G.achCheck('tap', c); ok(A().got.pester, 'pester'); }
// timeouts
{ A().n.timeouts = 9; let g = 0; const c = st.cat; while (!st.ev && g++ < 60 && !c.ended) { st.cdUntil = 0; $('btnSkip').click(); }
  if (st.ev) { G.evClock(st.evDeadline + 1); ok(A().got.dice, 'dice after 10 timeouts ' + A().n.timeouts); G.continueEvent(); } }
// skips / pets / shares counters
{ G.Store.data.stats.skips = 49; if (!st.cat || st.cat.ended) life(); if (st.ev) { G.chooseEvent(0); G.continueEvent(); } if (st.cat.ended) life(); st.cdUntil = 0; $('btnSkip').click(); ok(A().got.fast, 'fast'); }
{ G.Store.data.stats.pets = 100; G.achCheck('pet', st.cat); ok(A().got.petter, 'petter'); }
// every: unlock all others, then the last one
{ for (const a of G.ACH) if (a.id !== 'every' && a.id !== 'world') A().got[a.id] = '2026-12-14';
  G.Store.data.dex.cities = {}; G.CITIES.slice(0, 400).forEach(x => G.Store.data.dex.cities[x.key] = 1);
  G.achCheck('start', st.cat); ok(A().got.world && A().got.every, 'world + every'); }
// render unlocked, EN, 320px-ish: no stray text
$('btnLang').click(); G.renderHome(); G.renderAch();
ok(/^🏆 Secrets \d+\/\d+$/.test($('btnAch').textContent), 'en btn ' + $('btnAch').textContent);
ok(!THAI.test($('achBody').innerHTML + $('achCount').textContent), 'en no thai');
ok(!/undefined|NaN|\{\w+\}/.test($('achBody').innerHTML), 'unlocked clean');
// storage: old save without ach, and corrupt ach
{ const E2 = makeEnv({ blockStorage: true }); E2.flush(); ok(E2.G.Store.data.ach && E2.G.achCount() === 0, 'blocked storage ok'); E2.G.achCheck('start', { customName: 'SR', flags: {} }); }
{ const E3 = makeEnv(); E3.G.Store.data.ach = 'bad'; E3.G.Store.save(); const d = E3.G.Store.load(); ok(d.ach && typeof d.ach.got === 'object' && d.ach.n.timeouts === 0, 'corrupt ach reset'); }
console.log('unlocked', G.achCount(), 'of', G.ACH.length);
console.log(fails ? 'ACH CHECKS FAILED ' + fails : 'ACH CHECKS PASSED');
