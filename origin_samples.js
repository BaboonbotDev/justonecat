const { makeEnv } = require('./harness');
const E = makeEnv(); E.flush(); const G = E.G, st = G.state, $ = id => E.document.getElementById(id);
const want = ['bornStray','dumped','sold','stolen','templeCat','rescued']; const got = {}; let brace = 0, birth = {};
for (const lang of ['th','en']) {
  if (lang === 'en') $('btnLang').click();
  for (const iso of ['TH','SD','MX','US','KH']) for (let i = 0; i < 40; i++) {
    st.originMode = 'choose'; st.originCity = G.CITIES.find(x => x.iso === iso);
    E.writes.length = 0;
    $('btnBorn').click();
    const k = lang + ':' + $('birthOrigin').textContent; if (!birth[k]) birth[k] = $('birthOriginStory').textContent;
    $('btnStartLife').click(); $('btnPause').click();
    const c = st.cat; let g = 0;
    while (!c.ended && g++ < 400) { G.monthTick(); if (st.ev) { G.chooseEvent(g % st.ev.choices.length); G.continueEvent(); } }
    E.flush();
    brace += E.writes.filter(w => /\{(name|city|age|country|n|k)\}/.test(w[2])).length;
    const eu = E.writes.find(w => w[0] === 'endEulogy');
    for (const t of want) if (eu && c.flags[t] && !got[lang + t] && /(ถูก|แมวจร|แมววัด|street|stolen|sold|temple|rescued|box)/.test(eu[2])) { got[lang + t] = 1; console.log('[' + lang + ' ' + t + ']', eu[2].slice(0, 260)); }
  }
}
console.log(birth);
console.log('unfilled placeholders:', brace);
