// How much does care (and health) change how long a cat lives? Runs the same countries under 3 play styles.
const sim = require('./sim.js'); const { G, st } = sim;
const isos = (process.argv[2] || 'TH,US,JP,NG,UA').split(','), N = +(process.argv[3] || 40);
const tap = k => { st.cdUntil = 0; const el = sim.E.document.getElementById('act' + k[0].toUpperCase() + k.slice(1)); el.click(); };
const STY = {
  neglect: c => { if (Math.random() < 0.5) tap('treat'); if (Math.random() < 0.5) tap('zoomies'); },
  idle: () => {},
  care: c => { const s = c.stats; if (s.energy < 45) tap('nap'); else if (s.happy < 55 && s.energy > 35) tap('zoomies'); else if (s.bond < 75) tap('nuzzle'); else tap('nap'); }
};
const out = {};
for (const [name, fn] of Object.entries(STY)) {
  let yrs = 0, hs = 0, hn = 0, early = 0, causes = {}, minH = 0;
  for (const iso of isos) { const city = G.CITIES.find(x => x.iso === iso && x.src === 'un');
    for (let i = 0; i < N; i++) {
      const r = sim.life(city, c => { fn(c); hs += c.stats.health; hn++; });
      yrs += r.c.ageM / 12; causes[r.c.cause] = (causes[r.c.cause] || 0) + 1;
      if (r.c.cause !== 'peaceful') early++;
    } }
  const n = isos.length * N;
  out[name] = { yrs: +(yrs / n).toFixed(2), avgHealth: +(hs / hn).toFixed(1), notPeaceful: Math.round(early * 100 / n) + '%', causes };
}
console.log(JSON.stringify(out, null, 1));
