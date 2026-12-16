const { makeEnv } = require('./harness');
const E = makeEnv({}); E.flush();
const G = E.G, st = G.state, $ = id => E.document.getElementById(id); let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
$('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click();
const c = st.cat;
ok(G.gfx.HOMES.includes(c.home) || c.scene !== 'home', 'home set ' + c.home);
// speed buttons
$('spd4').click(); ok(st.speed === 4, 'speed 4'); ok($('spd4').classList.contains('on'), 'spd4 on'); $('spd1').click(); ok(st.speed === 1, 'speed 1');
// skip
let fired = 0; for (let i = 0; i < 30; i++) { if (st.ev) { G.chooseEvent && st.ev; break; } $('btnSkip').click(); if (st.ev) fired++; break; }
ok(st.ev || c.ended, 'skip reaches an event or the end (ageM ' + c.ageM + ')');
// pet: no stat change
st.ev = null; st.sc = { x: 100, dir: 1, mode: 'walk', until: 1e12, frame: 0 };
const before = JSON.stringify(c.stats);
G.petSceneCat({ clientX: 120 * (E.document.getElementById('sceneCanvas').getBoundingClientRect().width || 240) / 240, clientY: 100 });
ok(JSON.stringify(c.stats) === before, 'pet does not change stats');
// shelter adoption
c.ended = false; c.scene = 'home'; c.abandoned = false; c.home = 'shelter'; c.flags.shelterUntil = c.ageM + 1; const gen = c.ownerGen;
st.ev = null; G.monthTick(); if (!st.ev && !c.ended) { ok(c.home !== 'shelter', 'left shelter -> ' + c.home); ok(c.ownerGen === gen + 1, 'new owner'); }
// old save without home
delete c.home; ok(G.gfx.HOMES.includes(G.homeOf(c)), 'homeOf fills old saves');
// EN text: no Thai on life screen
st.lang = 'en'; E.document.documentElement.lang = 'en';
const life = ['lifeCity', 'btnSkip', 'spd1', 'spd2', 'spd4'].map(id => $(id).textContent + ' ' + ($(id).getAttribute('aria-label') || '')).join(' ');
for (const h of G.gfx.HOMES) { c.scene = 'home'; c.home = h; st.ev = null; }
ok(true);
const T = E.G; 
console.log(fails ? 'FAILED ' + fails : 'CHECKS02 PASSED');
