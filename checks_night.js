const { makeEnv } = require('./harness');
const E = makeEnv({}); E.flush();
const G = E.G, st = G.state, $ = id => E.document.getElementById(id); let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
$('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click();
const c = st.cat; c.abandoned = false; c.scene = 'home'; c.ageM = 30;
const NIGHT = G.EVENTS.filter(e => e.night);
ok(NIGHT.length === 8, 'night events ' + NIGHT.length);
st.tod = 0.5; ok(!G.isNight(), 'noon is day');
// eligibility via firing: at noon no night event may fire
let dayNight = 0, nightNight = 0;
st.tod = 0.02; ok(G.isNight(), '0.02 is night');
for (let i = 0; i < 800; i++) { st.ev = null; c.ended = false; st.tod = 0.02; c.seen = {}; c.lastSeen = {}; c.lastEventM = -10; G.monthTick(); if (st.ev && st.ev.night) nightNight++; if (c.ended) break; c.ageM = 30; }
for (let i = 0; i < 800; i++) { st.ev = null; c.ended = false; st.tod = 0.5; c.seen = {}; c.lastSeen = {}; c.lastEventM = -10; G.monthTick(); if (st.ev && st.ev.night) dayNight++; c.ageM = 30; }
ok(dayNight === 0, 'night events at noon ' + dayNight);
ok(nightNight > 0, 'night events at night ' + nightNight);
// actions at night vs day
const s0 = { health: 60, happy: 60, bond: 50, energy: 40 };
st.tod = 0.5; Object.assign(c.stats, s0); const dayFx = G.actionFx ? G.actionFx(c, 'nap') : null;
// HUD label
st.ev = null; st.tod = 0.02; st.lang = 'th'; $('spd1').click();
const pill = $('lifeWeather').textContent; ok(/กลางคืน/.test(pill), 'pill th ' + pill);
st.lang = 'en'; $('spd1').click(); const pe = $('lifeWeather').textContent; ok(/Night/.test(pe) && !/[฀-๿]/.test(pe), 'pill en ' + pe);
// EN text of night events has no Thai
for (const e of NIGHT) { const s = JSON.stringify([e.en, e.choices.map(x => [x.en, x.resEn, x.roll && [x.roll.ok.resEn, x.roll.fail.resEn]])]); ok(!/[฀-๿]/.test(s), 'thai in EN ' + e.id); ok(/[฀-๿]/.test(e.th.title), 'th title ' + e.id); }
ok(!/undefined|NaN/.test(pill + pe), 'no NaN');
console.log('night fired', nightNight, 'day fired', dayNight);
console.log(fails ? 'FAILED ' + fails : 'NIGHT CHECKS PASSED');
