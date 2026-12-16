// 0.16: secret off-world mode (0.17: teaser, rocket scenes, station pod, more risk)
const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/, BADTXT = /\bNaN\b|\bundefined\b|\bnull\b|\{[a-z]+\}/;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };
const E = makeEnv(); E.flush(); E.document.querySelector = () => null;
const G = E.G, st = G.state, $ = id => E.document.getElementById(id);
const SP = G.SPACE_CITIES;

// 1) data
ok(SP.length === 8, 'space cities ' + SP.length);
ok(G.CITIES.length === 235 && !G.CITIES.some(c => c.space), 'Earth list untouched');
{ const keys = new Set(); for (const c of SP) {
  ok(!keys.has(c.key) && !G.CITIES.some(x => x.key === c.key), 'unique key ' + c.key); keys.add(c.key);
  ok(c.space && c.body && c.climate === 'space', 'shape ' + c.key);
  ok(THAI.test(c.cityTh) && THAI.test(c.countryTh) && !/[A-Za-z]/.test(c.cityTh + c.countryTh), 'th names ' + c.key);
  ok(!THAI.test(c.cityEn + c.countryEn), 'en names ' + c.key);
  ok(/^(🌕|🔴|🧊|🪐|🛰️)$/.test(G.flagOf(c.iso)), 'flag ' + G.flagOf(c.iso));
  for (const L of ['th', 'en']) { const f = G.cityFull(c, L); ok(f && !BADTXT.test(f) && (L === 'th' || !THAI.test(f)), 'full ' + f); }
  ok(G.cityByKey(c.key) === c, 'lookup ' + c.key); } }
ok(new Set(SP.map(c => c.body)).size === 5, 'five worlds');

// 2) locked at first
ok(!G.spaceOpen(), 'locked at start');
$('btnNewLife').click(); G.renderOrigin(); ok($('modeSpace').hidden === true, 'button hidden while locked');
$('modeSpace').click(); ok(st.originMode !== 'space', 'click while locked does nothing');
st.originMode = 'space'; G.renderOrigin(); ok(st.originMode === 'random', 'saved space mode falls back while locked');
// a normal birth is always on Earth
for (let i = 0; i < 20; i++) { $('btnNewLife').click(); $('btnBorn').click(); ok(!st.cat.city.space, 'earth birth'); }

// 3) unlock one world at a time (1.0: at 30, 50 and 120 cities)
const fill = (D, list, n) => { D.dex.cities = {}; for (const c of list.slice(0, n)) D.dex.cities[c.key] = true; };
ok(G.SPACE_STAGES.map(x => x.n).join() === '30,50,120', 'stages ' + G.SPACE_STAGES.map(x => x.n));
fill(G.Store.data, G.CITIES, 29); ok(!G.spaceOpen() && G.openBodies().length === 0, '29 cities still locked');
fill(G.Store.data, G.CITIES, 30); ok(G.spaceOpen() && G.openBodies().join() === 'moon,orbit', 'stage 1 ' + G.openBodies());
fill(G.Store.data, G.CITIES, 49); ok(G.openBodies().join() === 'moon,orbit', '49 has no Mars');
fill(G.Store.data, G.CITIES, 50); ok(G.openBodies().join() === 'moon,orbit,mars', 'stage 2 ' + G.openBodies());
fill(G.Store.data, G.CITIES, 119); ok(G.openBodies().length === 3, '119 has three worlds');
fill(G.Store.data, G.CITIES, 120); ok(G.openBodies().length === 5 && G.openSpaceCities().length === 8, 'stage 3 every world');
fill(G.Store.data, G.CITIES, 29); ok(!G.spaceOpen(), 'locked again');
st.originMode = 'choose'; st.originCity = G.CITIES[29]; $('btnBorn').click(); E.flush();
ok(G.Store.data.ach.got.space, 'secret unlocked on the 30th city');
ok(G.dexCounts().cities === 30, 'dex 30 ' + G.dexCounts().cities);
ok(G.openSpaceCities().every(c => c.body === 'moon' || c.body === 'orbit'), 'only Moon and orbit cities open');
$('btnNewLife').click(); G.renderOrigin(); ok($('modeSpace').hidden === false, 'button shown after unlock');
// dex shows the off-world shelf only once open
st.dexTab = 'cities'; G.renderDex(); ok(/นอกโลก/.test($('dexBody').innerHTML) && /0\/8/.test($('dexBody').innerHTML), 'dex space shelf');
ok(/🔒 50/.test($('dexBody').innerHTML) && /🔒 120/.test($('dexBody').innerHTML), 'dex shows when each locked world opens');

// 4) space mode births: first only the open worlds, then every world
$('modeSpace').click(); ok(st.originMode === 'space', 'space mode on');
{ const seen = new Set(); for (let i = 0; i < 40; i++) { $('btnBorn').click(); seen.add(st.cat.city.body); } ok([...seen].every(b => b === 'moon' || b === 'orbit') && seen.size === 2, 'stage 1 births ' + [...seen]);
  st.originCity = G.cityByKey('SP:Jezero Colony'); $('btnBorn').click(); ok(st.cat.city.body !== 'mars', 'a locked world cannot be chosen'); st.originCity = null;
  const cards = st.cat; ok(cards, 'cat'); }
for (const c of G.CITIES.slice(0, 120)) G.Store.data.dex.cities[c.key] = true;
{ const fresh = G.spaceStageCheck(); ok(fresh && fresh.join() === 'mars,europa,titan', 'new worlds ' + fresh); E.flush(); ok(!G.spaceStageCheck(), 'each stage plays once'); }
G.renderOrigin();
ok(/นอกโลก/.test($('btnBorn').textContent), 'go button ' + $('btnBorn').textContent);
ok($('regionChips').hidden === true, 'region chips hidden');
ok(/Shackleton|แชกเคิลตัน/.test($('cityList').innerHTML) && !/กรุงเทพ/.test($('cityList').innerHTML), 'list shows only space cities');
const bodies = new Set(), origins = new Set();
for (let i = 0; i < 80; i++) { $('btnBorn').click(); const c = st.cat; ok(c.city.space, 'born off-world'); bodies.add(c.city.body); origins.add(c.origin || 'home');
  ok(!c.abandoned && c.scene === 'home', 'never born on the street'); ok(c.profile.space && c.weather === 'dome', 'profile/weather'); }
ok(bodies.size === 5, 'random reaches every world ' + [...bodies]); ok([...origins].every(o => o === 'home' || o === 'bought'), 'origins ' + [...origins]);
// pick one city
st.originCity = G.cityByKey('SP:Jezero Colony'); G.renderOrigin(); ok(/เจซีโร/.test($('btnBorn').textContent), 'chosen ' + $('btnBorn').textContent);
$('btnBorn').click(); ok(st.cat.city.key === 'SP:Jezero Colony', 'born where chosen');
ok(/เดิม|same/i.test($('btnReroll').textContent) || $('btnReroll').textContent.length > 0, 'reroll label');
$('btnStartLife').click(); $('btnPause').click(); E.flush();
ok(/🔴/.test($('lifeCity').textContent) && /ห้องพักในโดม/.test($('lifeCity').textContent), 'life city ' + $('lifeCity').textContent);
ok(/อากาศในโดม/.test($('lifeWeather').textContent), 'weather ' + $('lifeWeather').textContent);
// switching back to Earth modes
$('modeRandom').click(); $('btnBorn').click(); ok(!st.cat.city.space, 'random mode back on Earth');
$('modeSpace').click(); ok(st.originCity === null || st.originCity.space, 'earth pick cleared in space mode');

// 5) which events can happen where
{ const earth = G.CITIES.find(c => c.iso === 'TH'); $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click();
  const c = st.cat; const spaceEvs = G.EVENTS.filter(e => e.space);
  ok(spaceEvs.filter(e => !e.fate).length >= 12 && spaceEvs.filter(e => e.fate).length === 4, 'space events ' + spaceEvs.length);
  G.setCity(c, earth); c.ageM = 60;
  for (const e of spaceEvs) ok(!G.evEligible(c, e), 'space event on Earth ' + e.id);
  ok(!G.fateEvents(c).some(e => e.space), 'no space fate on Earth');
  for (const sc of SP) { G.setCity(c, sc); ok(G.fateEvents(c).every(e => e.space), 'only space fate in ' + sc.key);
    for (const e of G.EVENTS) if (G.evEligible(c, e)) ok(!G.spaceBlocked(e), 'blocked event eligible ' + e.id); }
  for (const e of spaceEvs) { for (const L of ['th', 'en']) { const T = e[L]; ok(T && T.title && T.desc, 'text ' + e.id); if (L === 'en') ok(!THAI.test(T.title + T.desc), 'thai en ' + e.id); else ok(THAI.test(T.title + T.desc), 'th ' + e.id); }
    for (const ch of e.choices) { const outs = ch.roll ? [ch.roll.ok, ch.roll.fail, ch.roll.hurt].filter(Boolean) : [ch]; ok(!THAI.test(ch.en) && THAI.test(ch.th), 'choice ' + e.id);
      for (const o of outs) ok(o.resTh && o.resEn && THAI.test(o.resTh) && !THAI.test(o.resEn), 'result ' + e.id); } } }

// 6) many off-world lives with random choices
{ let lives = 0, fired = {}, errs = 0, bad = 0, leftSpace = 0, now = Date.now();
  st.originMode = 'space'; st.originCity = null; st.autoSkip = false;
  for (let step = 0; step < 60000 && lives < 40; step++) {
    try {
      if (st.screen !== 'life' || !st.cat || st.cat.ended) { lives++; const want = lives % 2 ? 'en' : 'th'; if (st.lang !== want) $('btnLang').click(); $('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click(); E.writes.length = 0; continue; }
      const c = st.cat;
      if (st.ev) { const ev = st.ev; fired[ev.id] = (fired[ev.id] || 0) + 1;
        if (c.city.space) ok(!G.spaceBlocked(ev) || ev.fate, 'blocked event fired off-world ' + ev.id);
        if (st.evPhase === 'choose') G.chooseEvent(Math.floor(Math.random() * 3)); else G.continueEvent(); }
      else G.monthTick();
      if (c.city.space) { ok(c.scene === 'home' && !c.abandoned, 'no street off-world ' + c.scene); ok(c.weather === 'dome', 'dome weather'); }
      else if (c.flags.backToEarth) leftSpace++;
      if (step % 50 === 0) { now += 1000; G.gfx.drawScene(now, 16); }
      for (const [id, k, v] of E.writes) { if (!['lifeAge', 'lifeCity', 'lifeWeather', 'evTitle', 'evDesc', 'evResText', 'evPicked'].includes(id)) continue; const tx = String(v).replace(/<[^>]+>/g, ''); if (BADTXT.test(tx)) { bad++; if (bad < 4) console.log('BAD', id, tx); } if (st.lang === 'en' && THAI.test(tx)) { bad++; if (bad < 4) console.log('THAI', id, tx); } }
      E.writes.length = 0;
    } catch (e) { errs++; if (errs < 4) console.log('ERR', e.stack.split('\n').slice(0, 3).join(' | ')); }
  }
  const sp = Object.keys(fired).filter(k => /^space_/.test(k));
  const col = Object.keys(fired).filter(k => /^col_/.test(k)); console.log('colony stories seen', col.length, col.join(' ')); ok(col.length >= 6, 'colony stories happen ' + col.length);
  console.log('space lives', lives, 'space events seen', sp.length, sp.join(' '), 'back on Earth steps', leftSpace);
  ok(errs === 0, 'errors ' + errs); ok(bad === 0, 'bad text ' + bad); ok(sp.length >= 8, 'variety of space events ' + sp.length); }

// 7) fate off-world: 0.99 gives every danger a choice, with a way to live and a way to die
{ $('btnNewLife').click(); st.originCity = G.cityByKey('SP:Jezero Colony'); st.originMode = 'space'; $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click();
  const realRandom = Math.random;
  for (const id of ['fate_airlock', 'fate_meteor', 'fate_dust', 'fate_solar']) {
    const e = G.EVENTS.find(x => x.id === id);
    ok(e.choices.length >= 2 && e.choices.every(ch => ch.roll && ch.roll.ok && ch.roll.fail && ch.roll.fail.act === 'fate' && ch.roll.fail.cause && !ch.roll.ok.act), 'choices ' + id);
    for (const ch of e.choices) { ok(THAI.test(ch.th) && !THAI.test(ch.en), 'choice text ' + id); for (const o of [ch.roll.ok, ch.roll.fail]) ok(THAI.test(o.resTh) && !THAI.test(o.resEn) && !BADTXT.test(o.resEn), 'result text ' + id); }
    // the lucky roll: the cat lives and keeps a memory
    { const c = st.cat; c.ended = false; c.pendingDeath = null; const mem0 = c.memories.length; c.flags.fateDayOne = true;
      Math.random = () => 0; G.fireEvent(e); G.chooseEvent(0); Math.random = realRandom; G.continueEvent(); E.flush();
      ok(!c.ended && !c.pendingDeath, 'lived through ' + id); ok(c.memories.length > mem0, 'memory after ' + id); ok(!c.flags.fateDayOne, 'day-one flag cleared ' + id); }
    // 1.0: the in-between roll: alive, badly hurt, with a memory
    { const c = st.cat; c.ended = false; c.pendingDeath = null; c.stats.health = 90; const h0 = c.stats.health; let k = 0;
      ok(e.choices.every(ch => ch.roll.hurt && THAI.test(ch.roll.hurt.resTh) && !THAI.test(ch.roll.hurt.resEn) && !BADTXT.test(ch.roll.hurt.resEn.replace(/\{(name|city)\}/g, ''))), 'hurt outcome ' + id);
      Math.random = () => (k++ === 0 ? 0 : 0.9999); G.fireEvent(e); G.chooseEvent(0); Math.random = realRandom;
      ok(st.evOut.out === e.choices[0].roll.hurt && st.evOut.rolled === false, 'hurt picked ' + id); G.continueEvent(); E.flush();
      ok(!c.ended && c.stats.health < h0 && c.flags.spaceScar, 'hurt but alive ' + id); }
    { const c = st.cat; const o = G.choiceOdds(c, e.choices[0]); const raw = typeof e.choices[0].roll.p === 'function' ? e.choices[0].roll.p(c) : e.choices[0].roll.p; ok(o.base > raw, 'shown odds include surviving hurt ' + id); }
    const c = st.cat; c.ended = false; c.pendingDeath = null; ok(G.fateHz(c, e) > 0, 'hz on Mars ' + id);
    Math.random = () => 0.9999; G.fireEvent(e); G.chooseEvent(0); Math.random = realRandom; G.continueEvent(); E.flush(); ok(c.ended, 'ended by ' + id);
    ok(c.cause === e.choices[0].roll.fail.cause, 'cause ' + c.cause); const s = G.Store.data.lives[0]; ok(s && s.cityKey === 'SP:Jezero Colony', 'summary city ' + (s && s.cityKey));
    const V = G.viewOf(s); ok(V.city.space, 'memorial keeps the space city'); const eu = G.eulogy(V, 'en'); ok(eu && !THAI.test(eu) && !BADTXT.test(eu), 'eulogy en ' + eu);
    const eth = G.eulogy(V, 'th'); ok(eth && THAI.test(eth) && !BADTXT.test(eth), 'eulogy th');
    $('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click(); }
  { const kinds = [{ ageM: 6, stats: { health: 80, happy: 70, bond: 35, energy: 85 } }, { ageM: 48, stats: { health: 80, happy: 70, bond: 75, energy: 70 } }, { ageM: 60, stats: { health: 70, happy: 60, bond: 50, energy: 30 } }, { ageM: 150, stats: { health: 60, happy: 60, bond: 70, energy: 35 } }];
    for (const id of ['fate_airlock', 'fate_meteor', 'fate_dust', 'fate_solar']) { const e = G.EVENTS.find(x => x.id === id), best = new Set();
      for (const k of kinds) { k.persona = 'shy'; const ps = e.choices.map(ch => G.choiceOdds(k, ch).p); best.add(ps.indexOf(Math.max(...ps))); }
      ok(best.size === 2, 'the best choice depends on the cat ' + id); } }
  const titan = G.cityByKey('SP:Titan Harbor'); const c = st.cat; G.setCity(c, titan); ok(G.fateHz(c, G.EVENTS.find(x => x.id === 'fate_meteor')) === 0, 'thick air stops meteors on Titan'); }

// 8) back to Earth, and the two new secrets
{ const c = st.cat; c.ended = false; G.setCity(c, G.cityByKey('SP:Shackleton Base')); G.doAct(c, 'toEarth');
  ok(!c.city.space && c.flags.backToEarth && c.scene === 'home', 'toEarth ' + c.city.key); G.achCheck('month', c); ok(G.Store.data.ach.got.homecoming, 'homecoming');
  G.setCity(c, G.cityByKey('SP:Orbit Station One')); c.ageM = 150; G.achCheck('end', c); ok(G.Store.data.ach.got.astronaut, 'astronaut'); }

// 9) save and resume a space life
{ $('btnNewLife').click(); st.originCity = G.cityByKey('SP:Europa Ice Station'); st.originMode = 'space'; $('btnBorn').click(); $('btnStartLife').click(); $('btnPause').click();
  G.saveCurrent(); const back = G.loadCurrent(); ok(back && back.cat.city.key === 'SP:Europa Ice Station' && back.cat.city.space && back.cat.birthCity.space, 'resume keeps the space city'); }

// 10) drawing the five skies
{ const R = require('./raster.js'); const cv = R.makeCanvas(60, 40), g = cv.getContext('2d');
  for (const b of ['moon', 'mars', 'europa', 'titan', 'orbit']) { try { G.drawSpaceSky(g, 0, 0, 60, 40, 12345, b); ok(true); } catch (e) { ok(false, 'sky ' + b + ' ' + e.message); } } }

// 11) secrets text, and blocked storage
{ for (const id of ['space', 'astronaut', 'homecoming']) { const a = G.ACH.find(x => x.id === id); ok(a && a.en.every(x => !THAI.test(x)) && a.th.every(x => THAI.test(x)), 'ach text ' + id); }
  const B = makeEnv({ blockStorage: true }); B.flush(); B.document.querySelector = () => null; let crashed = false;
  try { B.G.spaceOpen(); B.document.getElementById('btnNewLife').click(); B.G.renderOrigin(); B.document.getElementById('btnBorn').click(); } catch (e) { crashed = true; console.log(e.stack); }
  ok(!crashed, 'blocked storage'); }

// 12) 0.17: home teaser, rocket scenes, the station pod, risk
{ const W = makeEnv({ raster: true }); W.flush(); W.document.querySelector = () => null; const H = W.G, hs = H.state, el = id => W.document.getElementById(id);
  const txt = id => String(el(id).textContent || '');
  // 0.17.2: the hint is not on the home screen; it sits at the end of the credits on the memorial
  const showEnd = () => { const sum = H.Store.data.lives[0] || { name: 'X' }; hs.viewing = sum; hs.viewingPast = true; H.renderMemorial(); };
  H.renderHome(); ok(!W.writes.some(w => w[0] === 'spaceTease'), 'no hint written by the home screen');
  el('btnNewLife').click(); el('btnBorn').click(); el('btnStartLife').click(); el('btnPause').click(); hs.cat.ageM = 30; H.fireEvent(H.EVENTS.find(x => x.fate && !x.space)); H.chooseEvent(0); H.continueEvent(); W.flush(); ok(hs.cat.ended && H.Store.data.lives.length === 1, 'a life ended');
  showEnd(); ok(/[01]\/30/.test(txt('spaceTease')) && THAI.test(txt('spaceTease')) && !BADTXT.test(txt('spaceTease')), 'credits hint th ' + txt('spaceTease'));
  ok(/จบ/.test(txt('creditsEnd')) && /Built by SR/.test(txt('creditsVer')) && /Master 1\.\d/.test(txt('creditsVer')), 'credits ' + txt('creditsVer'));
  el('btnLang').click(); showEnd(); ok(/\/30/.test(txt('spaceTease')) && !THAI.test(txt('spaceTease') + txt('creditsEnd') + txt('creditsVer')), 'credits en ' + txt('spaceTease') + ' | ' + txt('creditsVer')); el('btnLang').click();
  const others = H.CITIES.filter(c => !H.Store.data.dex.cities[c.key]);
  for (const c of others.slice(0, 29 - H.dexCounts().cities)) H.Store.data.dex.cities[c.key] = true;
  showEnd(); ok(/29\/30/.test(txt('spaceTease')), 'credits hint counts ' + txt('spaceTease'));
  // the 30th birth plays the unlock scene first, then the birth cards
  const next = H.CITIES.find(c => !H.Store.data.dex.cities[c.key]);
  el('btnNewLife').click(); hs.originMode = 'choose'; hs.originCity = next; W.writes.length = 0; el('btnBorn').click();
  ok(el('rocketFx').hidden === false, 'unlock scene shown'); ok(/ปลดล็อก/.test(txt('rocketTitle')) && /30/.test(txt('rocketSub')) && /ดวงจันทร์/.test(txt('rocketSub')), 'unlock text ' + txt('rocketTitle') + ' | ' + txt('rocketSub'));
  ok(hs.screen === 'birth' && !hs.spaceUnlockPending, 'birth screen waits under the scene');
  W.flush(); ok(el('rocketFx').hidden === true, 'unlock scene ends by itself'); showEnd(); ok(/30\/50/.test(txt('spaceTease')) && THAI.test(txt('spaceTease')), 'credits after unlock ' + txt('spaceTease'));
  // reaching 50 opens Mars with its own scene, in English
  el('btnLang').click();
  for (const c of H.CITIES.filter(c => !H.Store.data.dex.cities[c.key]).slice(0, 50 - H.dexCounts().cities)) H.Store.data.dex.cities[c.key] = true;
  W.writes.length = 0; ok(H.spaceStageCheck().join() === 'mars', 'Mars opens at 50');
  W.flush(); { const tt = W.writes.filter(w => w[0] === 'rocketTitle' || w[0] === 'rocketSub').map(w => String(w[2]));
    ok(tt.some(x => /new world/i.test(x)) && tt.some(x => /Mars/.test(x)) && tt.every(x => !THAI.test(x) && !BADTXT.test(x)), 'Mars scene ' + tt.join(' | ')); }
  showEnd(); ok(/50\/120/.test(txt('spaceTease')) && !THAI.test(txt('spaceTease')), 'credits next world en ' + txt('spaceTease'));
  // an off-world birth counts down and lifts off, in English with no Thai left
  el('btnNewLife').click(); el('modeSpace').click(); hs.originCity = H.cityByKey('SP:Jezero Colony'); W.writes.length = 0; el('btnBorn').click();
  ok(el('rocketFx').hidden === false && txt('rocketTitle') === '3', 'countdown starts at 3 ' + txt('rocketTitle')); ok(/Jezero/.test(txt('rocketSub')) && !THAI.test(txt('rocketSub') + txt('rocketSkip')), 'launch sub en ' + txt('rocketSub'));
  W.flush(); const titles = W.writes.filter(w => w[0] === 'rocketTitle').map(w => String(w[2]));
  ok(['3', '2', '1'].every(n => titles.includes(n)) && titles.some(x => /Liftoff/.test(x)) && titles.some(x => /Arrived/.test(x)) && titles.some(x => /booster landed/i.test(x)), 'countdown ' + titles.join(','));
  ok(hs.cat.city.key === 'SP:Jezero Colony', 'born on Mars once open');
  { const sh = H.shareText({ ...H.viewOf({ ...(H.Store.data.lives[0]), birthCityKey: 'SP:Jezero Colony', cityKey: 'SP:Jezero Colony' }) }, 'en'); ok(/born on Mars/.test(sh) && !THAI.test(sh), 'space share en ' + sh.split('\n')[0]);
    const sth = H.shareText(H.viewOf({ ...(H.Store.data.lives[0]), birthCityKey: 'SP:Jezero Colony', cityKey: 'SP:Jezero Colony' }), 'th'); ok(/เกิดบนดาวอังคาร/.test(sth), 'space share th ' + sth.split('\n')[0]); }
  ok(titles.every(x => !THAI.test(x) && !BADTXT.test(x)), 'scene text en'); ok(el('rocketFx').hidden === true, 'launch scene ends');
  // 1.0: the next launch to Mars is short: no countdown, straight to the arrival
  W.writes.length = 0; el('btnBorn').click(); ok(el('rocketFx').hidden === false, 'scene again');
  { const tt = W.writes.filter(w => w[0] === 'rocketTitle').map(w => String(w[2])); ok(/Arrived/.test(tt[0] || '') && !tt.includes('3'), 'short scene ' + tt.join(',')); }
  ok(H.Store.data.rocketSeen && H.Store.data.rocketSeen.mars, 'Mars launch remembered');
  // a tap skips it straight to the birth cards
  el('rocketFx').click(); ok(el('rocketFx').hidden === true, 'tap skips'); W.flush();
  // a world never launched to still gets the full countdown
  hs.originCity = H.cityByKey('SP:Shackleton Base'); W.writes.length = 0; el('btnBorn').click(); ok(txt('rocketTitle') === '3', 'first Moon launch is full ' + txt('rocketTitle')); el('rocketFx').click(); W.flush();
  // an Earth birth has no scene
  el('modeRandom').click(); el('btnBorn').click(); ok(el('rocketFx').hidden === true, 'no scene for an Earth birth');
  // frames draw at every moment without errors
  const R = require('./raster.js'); const cv = R.makeCanvas(120, 160), g = cv.getContext('2d');
  for (let ms = 0; ms < 5200; ms += 130) for (const b of [['mars'], ['moon', 'mars'], ['orbit'], ['europa'], ['titan']]) { try { H.drawRocketFrame(g, ms, { liftAt: 1400, bodies: b }); } catch (e) { ok(false, 'frame ' + ms + ' ' + e.message); break; } }
  // the station pod is home off-world and goes away back on Earth
  el('btnLang').click(); el('modeSpace').click(); hs.originCity = H.cityByKey('SP:Orbit Station One'); el('btnBorn').click(); W.flush(); el('btnStartLife').click(); el('btnPause').click();
  const c = hs.cat; H.gfx.drawScene(9000, 16); ok(c.home === 'pod', 'pod home ' + c.home); ok(/ห้องพักในโดม/.test(txt('lifeCity')), 'pod label ' + txt('lifeCity'));
  H.doAct(c, 'toEarth'); H.gfx.drawScene(9100, 16); ok(c.home !== 'pod' && !c.city.space, 'pod left behind on Earth ' + c.home);
  c.home = 'pod'; H.gfx.drawScene(9200, 16); ok(c.home !== 'pod', 'old pod on Earth repicked');
  // risk: off-world is now more dangerous than a calm rich home on Earth, not a death sentence (0.99: weighted by the chance a random pick fails)
  const avgCat = { ageM: 48, persona: 'shy', stats: { health: 70, happy: 65, bond: 55, energy: 60 } };
  const failP = e => e.choices.every(ch => ch.roll) ? e.choices.reduce((a, ch) => a + 1 - H.choiceOdds(avgCat, ch).p, 0) / e.choices.length : 1;
  const life = (city) => { const k = { city, abandoned: false, scene: 'home', flags: {}, ageM: 2, calMonth: 0, weather: 'dome' }; k.profile = H.getCityProfile(city); let surv = 1;
    for (let m = 2; m < 152; m++) { k.ageM = m; surv *= 1 - H.fateEvents(k).reduce((a, e) => a + H.fateHz(k, e) * failP(e), 0) * (m < 6 ? 2.5 : 1); } return 1 - surv; };
  const de = life(H.CITIES.find(x => x.iso === 'DE')); const rows = H.SPACE_CITIES.map(sc => [sc.cityEn, life(sc)]);
  console.log('fate over a life: DE ' + (de * 100).toFixed(1) + '% | ' + rows.map(([n, v]) => n + ' ' + (v * 100).toFixed(1) + '%').join(' | '));
  for (const [n, v] of rows) ok(v > de && v < 0.25, 'space risk ' + n + ' ' + v);
  ok(H.EVENTS.find(e => e.id === 'fate_solar').space && H.getCityProfile(H.SPACE_CITIES[0]).risk > 0.1, 'solar storm and higher risk'); }

console.log(fails ? 'SPACE CHECKS FAILED ' + fails : 'SPACE CHECKS PASSED');
process.exit(fails ? 1 : 0);
