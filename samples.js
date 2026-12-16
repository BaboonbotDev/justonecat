const { makeEnv } = require('./harness');
const E = makeEnv(); E.flush(); const G = E.G, st = G.state, $ = id => E.document.getElementById(id);
const seen = new Set(); let brace = 0;
for (const iso of ['UA', 'SD', 'TH', 'NG']) for (let i = 0; i < 25; i++) {
  st.originMode = 'choose'; st.originCity = G.CITIES.find(x => x.iso === iso);
  E.writes.length = 0;
  $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click();
  const c = st.cat; let g = 0;
  while (!c.ended && g++ < 400) { G.monthTick(); if (st.ev) { G.chooseEvent(g % st.ev.choices.length); G.continueEvent(); } }
  E.flush();
  brace += E.writes.filter(w => /\{(name|city|age|country|n|k)\}/.test(w[2])).length;
  const eu = E.writes.find(w => w[0] === 'endEulogy');
  if (eu && (c.cause === 'conflict' || c.flags.refugee || c.flags.migrated || c.flags.soldierHome) && seen.size < 5 && !seen.has(c.cause + c.flags.refugee)) { seen.add(c.cause + c.flags.refugee); console.log('[' + iso + ' ' + c.cause + ']', eu[2]); }
}
console.log('unfilled placeholders:', brace);
$('btnLang').click(); console.log('EN title:', E.document.title);
