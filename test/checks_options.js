// 1.0.1: the year option lives in Options, not on the "where will you be born" card; the start button no longer floats over other buttons
const fs = require('fs');
const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const html = fs.readFileSync(__dirname + '/../src/index.html', 'utf8');
const sec = id => { const i = html.indexOf('id="' + id + '"'); const j = html.indexOf('</section>', i); return html.slice(i, j); };
const modal = id => { const i = html.indexOf('<div class="modal" id="' + id + '"'); return html.slice(i, html.indexOf('<div class="modal"', i + 10)); };
ok(!/eraBE|eraCE|eraLabel/.test(sec('scrOrigin')), 'year option gone from the birth card');
ok(/id="eraBE"/.test(modal('optModal')) && /id="eraCE"/.test(modal('optModal')), 'year option in Options');
ok(/id="btnOpt"/.test(sec('scrHome')), 'Options button on home');
// 1.1.1: home fits one phone screen: no duplicate Catdex button, the small buttons share one row
{ const h = sec('scrHome'); ok(!/btnDexHome/.test(h), 'no second Catdex button on home'); ok((h.match(/<button/g) || []).length === 6, 'home has 6 buttons ' + (h.match(/<button/g) || []).length);
  ok(/class="homenav"[\s\S]*btnPast[\s\S]*btnStats[\s\S]*btnAch[\s\S]*btnOpt/.test(h), 'small buttons in one row');
  ok(/min-height:100dvh/.test(html) && /#homeCanvas,#sceneCanvas\{object-fit:cover/.test(html), 'scene fills the width and trims height');
  const en = html.match(/hnPast: '([^']*)', hnStats: '([^']*)'/g) || []; ok(en.length === 2 && !THAI.test(en[1]), 'EN labels ' + en.join(' | ')); }
// 1.1.2: on a phone the page itself never scrolls on home or the birthplace screen; Back sits beside Be born
ok(/\.console:has\(\.fitscr\.active\)\{height:100vh;height:100dvh/.test(html), 'one-screen pages are exactly one screen tall');
['scrHome', 'scrOrigin', 'scrBirth', 'scrLife'].forEach(id => ok(new RegExp('class="screen fitscr( active)?" id="' + id + '"').test(html), id + ' fits the screen'));
ok(/#scrLife \.log\{flex:1/.test(html), 'life log takes the space that is left');
{ const m = html.match(/SCENE_MIN = ([0-9.]+), SCENE_POS_Y = ([0-9.]+)/); ok(m && +m[1] >= 0.85 && +m[2] >= 0.85, 'scene trim keeps the floor cats in view ' + (m && m.slice(1))); }
ok(/#scrOrigin \.citylist\{flex:1/.test(html), 'city list takes the space that is left');
ok(/class="gobar"><button[^>]*id="btnOriginBack"[\s\S]*?id="btnBorn"/.test(sec('scrOrigin')), 'Back beside Be born');
ok(/function fitScreen\(\)/.test(html), 'pages size themselves to the screen');
ok(!/position:sticky/.test(html.match(/\.gobar\{[^}]*\}/)[0]), 'start button does not float over the buttons above it');
const E = makeEnv(); E.flush(); const G = E.G, st = G.state, $ = id => E.document.getElementById(id);
const txt = id => { const w = E.writes.filter(x => x[0] === id); return w.length ? String(w[w.length - 1][2]) : ''; };
$('btnOpt').click(); ok($('optModal').classList.contains('open'), 'Options opens');
$('eraCE').click(); ok(st.era === 'ce' && G.Store.data.settings.era === 'ce' && $('eraCE').classList.contains('on') && !$('eraBE').classList.contains('on'), 'CE picked');
ok(/^ปีนี้จะแสดงเป็น .*20\d\d/.test($('eraHint').textContent), 'hint CE ' + $('eraHint').textContent);
$('eraBE').click(); ok(st.era === 'be' && /25\d\d/.test($('eraHint').textContent), 'BE picked ' + $('eraHint').textContent);
$('btnLang').click(); ok(!THAI.test($('eraHint').textContent) && /This year/.test($('eraHint').textContent), 'hint EN ' + $('eraHint').textContent);
const T = G.T || null; if (T) ok(T.en.optBtn && !THAI.test(T.en.optBtn + T.en.optTitle) && THAI.test(T.th.optBtn), 'labels in both languages');
$('optClose').click(); ok(!$('optModal').classList.contains('open'), 'Options closes');
// a life still starts fine, and the year shows in the chosen era
$('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); E.flush(); ok(st.screen === 'life', 'life starts ' + st.screen);
// blocked storage: Options still works
{ const B = makeEnv({ blockStorage: true }); B.flush(); B.document.getElementById('btnOpt').click(); B.document.getElementById('eraCE').click(); ok(B.G.state.era === 'ce', 'blocked storage ok'); }
console.log(fails ? 'OPTIONS CHECKS FAILED ' + fails : 'OPTIONS CHECKS PASSED');
process.exit(fails ? 1 : 0);
