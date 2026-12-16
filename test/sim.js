const { makeEnv } = require('./harness');
const isos = (process.argv[2] || 'TH,UA,SD,US,MX,NG,JP,VE').split(','), N = +(process.argv[3] || 60), STRAT = process.argv[4] || 'smart';
const E = makeEnv(); E.flush();
const G = E.G, st = G.state, $ = id => E.document.getElementById(id);
const errors = [];
function tap(kind) { st.cdUntil = 0; $('act' + kind[0].toUpperCase() + kind.slice(1)).click(); E.flush(); }
const STRATS = {
  idle: () => {},
  spam: c => { if (Math.random() < 0.66) tap('zoomies'); },
  smart: c => {
    if (Math.random() > 0.66) return; const s = c.stats;
    if (s.energy < 40) tap('nap'); else if (s.happy < 55 && s.energy > 30) tap('zoomies'); else if (s.bond < 70) tap('nuzzle'); else if ((c.treatLoad || 0) < 1.5) tap('treat'); else tap('nuzzle');
  }
};
function life(city, chooser) {
  chooser = chooser || STRATS[STRAT];
  st.originMode = 'choose'; st.originCity = city;
  $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click();
  const c = st.cat; const evs = []; let guard = 0;
  while (!c.ended && guard++ < 400) {
    G.monthTick();
    if (chooser) chooser(c);
    if (st.ev) { const ev = st.ev; evs.push(ev); G.chooseEvent(Math.floor(Math.random() * ev.choices.length)); G.continueEvent(); }
  }
  E.flush();
  return { c, evs };
}
module.exports = { E, G, st, life };
if (require.main === module) {
  for (const iso of isos) {
    const city = G.CITIES.find(x => x.iso === iso && x.src === 'un');
    const a = { yrs: 0, causes: {}, ev: {}, tags: {}, evN: 0, big: 0, orig: {}, oy: {} };
    for (let i = 0; i < N; i++) {
      let r; try { r = life(city); } catch (e) { errors.push(iso + ': ' + e.stack.split('\n').slice(0, 3).join(' | ')); continue; }
      a.yrs += r.c.ageM / 12; a.orig[r.c.origin] = (a.orig[r.c.origin] || 0) + 1; a.oy[r.c.origin] = (a.oy[r.c.origin] || 0) + r.c.ageM / 12; a.causes[r.c.cause] = (a.causes[r.c.cause] || 0) + 1; a.evN += r.evs.length; a.big += r.evs.filter(e => e.big).length;
      r.evs.forEach(e => a.ev[e.id] = (a.ev[e.id] || 0) + 1);
      ['refugee', 'migrated', 'ownerLost', 'draftAway', 'soldierHome', 'warSeen', 'rich', 'wasAbandoned', 'readopted', 'sold', 'stolen', 'templeCat'].forEach(k => { if (r.c.flags[k]) a.tags[k] = (a.tags[k] || 0) + 1; });
    }
    const pct = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 100 / N) + '%']));
    console.log(iso, 'yrs', (a.yrs / N).toFixed(1), 'ev/life', (a.evN / N).toFixed(1), 'big/life', (a.big / N).toFixed(2), 'causes', JSON.stringify(pct(a.causes)), 'tags', JSON.stringify(pct(a.tags)));
    console.log('   origin', JSON.stringify(pct(a.orig)), 'yrs', JSON.stringify(Object.fromEntries(Object.entries(a.oy).map(([k,v])=>[k,(v/a.orig[k]).toFixed(1)]))));
    console.log('   ', Object.entries(a.ev).filter(([k]) => /^(owner|luck|cb_|mega|own_|st_|dis_)/.test(k)).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ':' + v).join(' '));
  }
  console.log('errors', errors.length, errors.slice(0, 3));
}
