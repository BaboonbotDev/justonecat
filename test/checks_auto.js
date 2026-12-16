// 0.13: event countdown (10 s then random pick), Auto mode, city names, and a random-play fuzz.
const { makeEnv } = require('./harness');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };
const E = makeEnv({ raster: true }); E.flush(); E.document.querySelector = () => null; // the harness has no real modals
const G = E.G, st = G.state, $ = id => E.document.getElementById(id), T = () => Date.now();
$('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click();
const c = st.cat; ok(st.screen === 'life', 'life');
function toEvent() { for (let i = 0; i < 20 && !st.ev && !c.ended; i++) { st.cdUntil = 0; $('btnSkip').click(); } return st.ev; }
// 1) countdown
ok(toEvent(), 'got an event');
ok(Math.abs(st.evDeadline - (T() + G.EV_LIMIT)) < 2000, 'deadline is 10 s away');
ok(!$('evTimer').hidden && /10|9/.test($('evTimerTxt').textContent), 'timer shows ' + $('evTimerTxt').textContent);
G.evClock(st.evDeadline - 4000); ok(st.evPhase === 'choose', 'still choosing at 6 s'); ok(/4/.test($('evTimerTxt').textContent), 'shows 4 s ' + $('evTimerTxt').textContent);
st.hidden = true; G.evClock(st.evDeadline + 5000); ok(st.evPhase === 'choose', 'no pick while hidden'); st.hidden = false;
G.evClock(st.evDeadline + 1); ok(st.evPhase === 'result' && st.evOut && st.evOut.timedOut, 'picked at random when time is up');
ok($('evPicked').textContent.indexOf('⏱') === 0, 'result says it timed out: ' + $('evPicked').textContent);
ok($('evTimer').hidden, 'timer hidden on result');
// manual pick is not marked as timed out
// 0.17.1: a pick made by the clock also continues on its own, even with Auto off
ok(!st.autoSkip, 'auto is off here'); G.evClock(st.evResultAt + 1000); ok(st.evPhase === 'result' && !$('evAutoNote').hidden && /3|4/.test($('evAutoNote').textContent), 'continue countdown after a timed-out pick ' + $('evAutoNote').textContent);
G.evClock(st.evResultAt + 4600); ok(!st.ev, 'continues by itself after a timed-out pick');
if (toEvent()) { G.chooseEvent(0); ok(st.evOut && !st.evOut.timedOut, 'manual pick not marked'); ok($('evPicked').textContent.indexOf('⏱') !== 0, 'no timeout note');
  G.evClock(st.evResultAt + 60000); ok(st.evPhase === 'result' && $('evAutoNote').hidden, 'a manual pick waits for Continue when Auto is off'); G.continueEvent(); ok(!st.ev, 'closed'); }
// random pick spreads over the choices
{ const seen = {}; for (let k = 0; k < 40 && !c.ended; k++) { if (!toEvent()) break; const n = st.ev.choices.length; G.evClock(st.evDeadline + 1); if (st.evOut) seen[n + ':' + st.evOut.choiceIdx] = 1; G.continueEvent(); c.stats.health = 80; }
  ok(Object.keys(seen).some(k => k.endsWith(':1')), 'random pick uses other choices too ' + Object.keys(seen)); }
// 2) Auto mode
ok($('btnAuto').textContent === 'ออโต้', 'auto label th');
$('btnAuto').click(); ok(st.autoSkip === true && G.Store.data.settings.auto === true, 'auto on, saved');
ok($('btnAuto').classList.contains('on'), 'auto button shows on');
if (st.ev) { G.evClock(st.evDeadline + 1); G.continueEvent(); }
if (st.screen !== 'life' || st.cat.ended) { $('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); }
{ const c = st.cat; let guard = 0, evs = 0, last = st.ev; let now = T();
  while (!c.ended && guard++ < 4000) { now += 500; if (st.ev && st.ev !== last) { evs++; last = st.ev; } G.evClock(now);
    if (st.ev && st.evPhase === 'choose') ok(st.evDeadline > 0, 'deadline set'); if (st.screen !== 'life') break;
    if (st.evResultAt && st.evResultAt > now) now = st.evResultAt; if (st.evDeadline && st.evDeadline > now + G.EV_LIMIT + 5) now = st.evDeadline - G.EV_LIMIT; }
  E.flush(); ok(c.ended && st.screen === 'end', 'Auto plays a whole life to the end (' + st.screen + ' ' + c.ended + ' ' + (st.cat === c) + ' ' + evs + ' events, ' + c.ageM + ' months, steps ' + guard + ')'); }
// paused or another window open: Auto waits
$('btnNewLife') && $('btnNewLife').click(); if ($('btnBorn')) $('btnBorn').click(); if ($('btnStartLife')) $('btnStartLife').click();
{ const c2 = st.cat; ok(c2 && !c2.ended && st.screen === 'life', 'second life');
  st.userPaused = true; const m = c2.ageM; G.evClock(T() + 99999); ok(c2.ageM === m && !st.ev, 'Auto waits while paused'); st.userPaused = false;
  $('btnAuto').click(); ok(!st.autoSkip, 'auto off'); const m2 = c2.ageM; G.evClock(T() + 99999); ok(c2.ageM === m2, 'no skipping when Auto is off'); }
// EN labels
st.lang = 'en'; G.Store.data.settings.lang = 'en'; $('btnLang') && $('btnLang').click && null;
// 3) cities: names are clean
{ const th = /[฀-๿]/, C = G.CITIES; let n = 0;
  for (const ci of C) { n++; ok(ci.cityTh && ci.cityEn && ci.countryTh && ci.countryEn, 'missing name ' + ci.key); ok(!th.test(ci.cityEn + ci.countryEn), 'Thai in EN ' + ci.key); ok(!/[A-Za-z]/.test(ci.cityTh + ci.countryTh), 'Latin in TH ' + ci.key);
    ok(ci.cityTh.trim() === ci.cityTh && ci.cityEn.trim() === ci.cityEn && !/  /.test(ci.cityEn + ci.cityTh), 'spaces ' + ci.key);
    for (const L of ['th', 'en']) { const f = G.cityFull(ci, L); ok(f && !/undefined|null/.test(f), 'full ' + f); const parts = f.split(', '); ok(parts.length < 2 || parts[0] !== parts[parts.length - 1], 'repeats ' + f); } }
  const by = k => C.find(x => x.key === k);
  ok(G.cityFull(by('SG:Singapore'), 'en') === 'Singapore', 'Singapore once'); ok(G.cityFull(by('HK:Hong Kong'), 'th') === 'ฮ่องกง (จีน)', 'Hong Kong th');
  ok(G.cityFull(by('TR:Ankara'), 'th') === 'อังการา, ทูร์เคีย', 'Türkiye th'); ok(G.cityFull(by('BR:Rio de Janeiro'), 'en') === 'Rio de Janeiro, Brazil', 'Rio');
  const isos = {}; C.forEach(ci => { const k = ci.iso; isos[k] = isos[k] || new Set(); isos[k].add(ci.countryTh + '|' + ci.countryEn); }); for (const [k, v] of Object.entries(isos)) ok(v.size === 1, 'one country name per code ' + k);
  ok(by('IL:Jerusalem') && G.cityFull(by('IL:Jerusalem'), 'en') === 'Tel Aviv, Israel' && G.cityFull(by('IL:Jerusalem'), 'th') === 'เทลอาวีฟ, อิสราเอล', 'Israel city renamed, old key kept');
  ok(by('GQ:Ciudad de la Paz') && G.cityFull(by('GQ:Ciudad de la Paz'), 'en') === 'Malabo, Equatorial Guinea' && G.cityFull(by('GQ:Ciudad de la Paz'), 'th') === 'มาลาโบ, อิเควทอเรียลกินี', 'Equatorial Guinea city renamed, old key kept');
  ok(!C.some(x => /Jerusalem|Ciudad de la Paz/.test(x.cityEn)), 'old names gone from screen');
  console.log('cities checked', n); }
// 4) fuzz: random buttons for several lives; no errors, no NaN/undefined on screen
{ const ids = ['btnPause', 'spd1', 'spd2', 'spd4', 'btnSkip', 'btnAuto', 'actNuzzle', 'actNap', 'actZoomies', 'actTreat', 'btnAmb'];
  let errs = 0, bad = 0, lives = 0, now = T();
  for (let step = 0; step < 6000 && lives < 8; step++) {
    try {
      if (st.screen !== 'life' || !st.cat || st.cat.ended) { lives++; st.autoSkip = false; $('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); continue; }
      now += 300 + Math.random() * 3000; st.cdUntil = 0;
      const r = Math.random();
      if (st.ev) { if (st.evPhase === 'choose') { if (r < 0.5) G.chooseEvent(Math.floor(Math.random() * 4)); else G.evClock(st.evDeadline + 1); } else if (r < 0.5) G.continueEvent(); else G.evClock(now + 9000); }
      else if (r < 0.15) G.monthTick(); else if (r < 0.3) G.evClock(now); else { const b = $(ids[Math.floor(Math.random() * ids.length)]); b.disabled = false; b.click(); }
      if (step % 25 === 0) G.gfx.drawScene(now, 16);
      for (const id of ['lifeAge', 'lifeCity', 'lifeWeather', 'lifeSpan', 'lifeNeed', 'valHealth', 'valHappy', 'valBond', 'valEnergy', 'evPicked', 'evResText', 'evTimerTxt', 'evAutoNote', 'evTitle', 'evDesc']) { const tx = String($(id).textContent || ''); if (/NaN|undefined|\bnull\b|\{[a-z]+\}/.test(tx)) { bad++; if (bad < 5) console.log('BAD TEXT', id, tx.slice(0, 100)); } }
    } catch (e) { errs++; if (errs < 5) console.log('ERR', e.stack.split('\n').slice(0, 3).join(' | ')); }
  }
  ok(errs === 0, 'fuzz errors ' + errs); ok(bad === 0, 'bad text ' + bad); console.log('fuzz lives', lives); }
console.log(fails ? 'checks_auto FAILED ' + fails : 'AUTO CHECKS PASSED');
process.exit(fails ? 1 : 0);
