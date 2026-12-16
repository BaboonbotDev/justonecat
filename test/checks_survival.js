// 0.9: health decides survival.
const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const E = makeEnv({}); E.flush();
const G = E.G, st = G.state, $ = id => E.document.getElementById(id);
$('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click();
const c = st.cat; c.abandoned = false; c.scene = 'home'; c.ageM = 60;
// risk rises as health falls, none from 40 up, worse for old cats
const r = h => { c.stats.health = h; return G.sickRisk(c); };
ok(r(80) === 0 && r(40) === 0, 'no risk when healthy'); ok(r(30) > 0 && r(20) > r(30) && r(10) > r(20) && r(0) === 0.45, 'risk grows: ' + [30, 20, 10, 0].map(r).map(x => x.toFixed(3)));
const adult20 = r(20); c.ageM = 150; ok(r(20) > adult20, 'senior risk higher'); c.ageM = 60;
console.log('monthly risk at health 30/20/10:', [30, 20, 10].map(r).map(x => (x * 100).toFixed(1) + '%').join(' '));
// lifespan follows long-run health
c.stats.health = 80; c.stats.bond = 60; c.vit = 90; const good = G.personalYears(c); c.vit = 35; const bad = G.personalYears(c);
ok(good - bad > 3, 'lifespan good ' + good.toFixed(1) + ' vs poor ' + bad.toFixed(1)); console.log('expected years at health avg 90 vs 35:', good.toFixed(1), bad.toFixed(1));
delete c.vit; ok(isFinite(G.personalYears(c)), 'old save without vit');
// a sick cat that keeps getting naps recovers some health
c.vit = 50; c.stats.health = 25; c.stats.energy = 40; const h0 = c.stats.health; st.cdUntil = 0; $('actNap').click(); ok(c.stats.health > h0 + 1.5, 'nap heals sick cat ' + (c.stats.health - h0).toFixed(2));
// HUD line and need, both languages
for (const L of ['th', 'en']) {
  if (st.lang !== L) $('btnLang').click();
  for (const h of [90, 25]) { c.stats.health = h; E.writes.length = 0; st.ev = null; st.evPhase = null; c.ended = false; c.lastEventM = c.ageM + 999; const R = Math.random; Math.random = () => 0.99; G.monthTick(); Math.random = R; c.stats.health = h; st.ev = null;
    const line = E.writes.filter(w => w[0] === 'lifeSpan').map(w => w[2]).pop() || '', need = E.writes.filter(w => w[0] === 'lifeNeed').map(w => w[2]).pop() || '';
    ok(line && !/NaN|undefined|\{/.test(line), 'line ' + L + ' ' + line); if (L === 'en') { ok(!THAI.test(line + need), 'thai in en ' + line + need); }
    if (h === 25) ok(/⚠️/.test(line) && /🤒/.test(need), 'risk shown ' + line + ' / ' + need);
    console.log(L, h, line, '|', need);
  }
}
console.log(fails ? 'SURVIVAL CHECKS FAILED ' + fails : 'SURVIVAL CHECKS PASSED'); process.exit(fails ? 1 : 0);
