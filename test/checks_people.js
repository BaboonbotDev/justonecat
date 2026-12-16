// 0.10: people sprites and reactions.
const { makeEnv } = require('./harness');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const E = makeEnv({ raster: true }); E.flush();
const G = E.G, st = G.state, gfx = G.gfx, $ = id => E.document.getElementById(id);
$('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click();
const R = gfx.REACTIONS, keys = Object.keys(R);
ok(keys.length >= 20, 'reaction count ' + keys.length);
// 1) every reaction draws for many looks, ages and the palace outfit, and faces really differ
const c = st.cat; c.scene = 'home'; c.abandoned = false;
const sig = {}; let draws = 0, errs = 0;
for (let i = 0; i < 6; i++) {
  c.ownerGen = i; const look = gfx.personLook(c, i % 2 ? 'partner' : 'owner');
  ok(look.top >= 0 && look.top < 4 && look.hv >= 0 && look.hv < 3, 'look fields ' + JSON.stringify(look));
  for (const age of [22, 45, 57, 66, 74]) for (const gold of [false, true]) for (const k of keys) for (const fr of [0, 1]) {
    try { const cv = gfx.personSprite(look, age, k, fr, false, gold); draws++; if (!cv || cv.width !== 60 || cv.height !== 80) ok(false, 'size ' + k);
      if (i === 0 && age === 22 && !gold && fr === 0) { const d = cv.getContext('2d').getImageData(0, 0, 60, 80).data; let h = 0; for (let q = 0; q < d.length; q += 7) h = (h * 31 + d[q]) >>> 0; sig[k] = h; }
    } catch (e) { errs++; if (errs < 5) console.log('ERR', k, age, e.message); }
  }
}
ok(errs === 0, 'sprite errors ' + errs); console.log('sprites drawn', draws);
const faces = {}; for (const k of keys) { const f = R[k].face + '|' + R[k].pose; if (faces[f]) continue; faces[f] = k; }
const fk = Object.values(faces); for (let a = 0; a < fk.length; a++) for (let b = a + 1; b < fk.length; b++) ok(sig[fk[a]] !== sig[fk[b]], 'same picture ' + fk[a] + ' / ' + fk[b]);
// blink changes the picture for open-eyed faces only
{ const L = gfx.personLook(c, 'owner'); const p = (k, bl) => { const d = gfx.personSprite(L, 30, k, 0, bl, false).getContext('2d').getImageData(0, 0, 60, 80).data; let h = 0; for (let q = 0; q < d.length; q += 3) h = (h * 31 + d[q]) >>> 0; return h; };
  ok(p('idle', true) !== p('idle', false), 'idle blinks'); ok(p('happy', true) === p('happy', false), 'happy eyes stay arcs'); }
// 2) mood tables only name real reactions
for (const [k, v] of Object.entries(gfx.OWNER_MOODS)) { ok(G.OWNER_STATES[k], 'mood for unknown state ' + k); v.forEach(r => ok(R[r], 'bad mood ' + r)); }
for (const k of Object.keys(G.OWNER_STATES)) ok(gfx.OWNER_MOODS[k], 'no mood for state ' + k);
// 3) reactionFor: day / night / states / transient / pet target
function setTod(t) { st.tod = t; st.userPaused = true; gfx.drawScene(1000, 0); st.userPaused = false; }
st.react = null; c.ownerState = null;
setTod(0.5); { const seen = new Set(); for (let t = 0; t < 120000; t += 3500) seen.add(gfx.reactionFor(c, 'owner', t)); ok(seen.size >= 3, 'idle habits vary ' + [...seen]); for (const s of seen) ok(R[s], 'idle gives ' + s); }
setTod(0.02); ok(gfx.reactionFor(c, 'owner', 5000) === 'sleep', 'sleeps at night'); ok(gfx.reactionFor(c, 'partner', 5000) === 'sleep', 'partner sleeps at night');
c.ownerState = { k: 'busy', until: c.ageM + 5 }; ok(gfx.reactionFor(c, 'owner', 5000) === 'work', 'busy works late');
c.ownerState = { k: 'nightshift', until: c.ageM + 5 }; ok(gfx.reactionFor(c, 'owner', 5000) === 'tired', 'night shift tired at night');
setTod(0.5); ok(gfx.reactionFor(c, 'owner', 5000) === 'sleep', 'night shift sleeps by day');
for (const k of Object.keys(G.OWNER_STATES)) { c.ownerState = { k, until: c.ageM + 5 }; for (const t of [1000, 8000]) { const r = gfx.reactionFor(c, 'owner', t); ok(gfx.OWNER_MOODS[k].includes(r), k + ' gives ' + r); } }
c.ownerState = { k: 'busy', until: c.ageM + 5 }; ok(!['work', 'worried'].includes(gfx.reactionFor(c, 'partner', 1000)), 'partner free of owner work');
c.ownerState = { k: 'love', until: c.ageM + 5 }; ok(['love', 'phone'].includes(gfx.reactionFor(c, 'partner', 1000)), 'partner shares love');
c.ownerState = { k: 'sick', until: c.ageM + 5 }; c.abandoned = true; ok(gfx.reactionFor(c, 'owner', 1000) !== 'sick', 'no state on the street'); c.abandoned = false; c.ownerState = null;
st.react = { k: 'laugh', until: 1e15, who: 'owner' }; ok(gfx.reactionFor(c, 'owner', 10) === 'laugh' && gfx.reactionFor(c, 'partner', 10) === 'laugh', 'shared transient');
st.react = { k: 'pet', until: 1e15, who: 'partner' }; ok(gfx.reactionFor(c, 'partner', 10) === 'pet' && gfx.reactionFor(c, 'owner', 10) === 'happy', 'only the petter pets');
st.react = { k: 'laugh', until: 5, who: 'owner' }; ok(gfx.reactionFor(c, 'owner', 10) !== 'laugh', 'transient expires'); st.react = null;
// 4) cat actions set reactions; nuzzle sends the cat to the petter
function act(id, setup) { st.cdUntil = 0; setup && setup(); $(id).disabled = false; $(id).click(); return st.react && st.react.k; }
c.stats = { health: 70, happy: 55, bond: 55, energy: 70 }; c.fatigue = {}; c.treatLoad = 0; c.companions.partner = false; c.scene = 'home';
setTod(0.5);
ok(act('actNuzzle') === 'pet' && st.react.who === 'owner', 'nuzzle pets'); ok(st.sc && st.sc.target === gfx.petSpotX(c), 'cat walks to owner');
c.companions.partner = true; ok(act('actNuzzle') === 'pet' && st.react.who === 'partner' && st.sc.target === gfx.petSpotX(c), 'partner pets when there');
// the cat really gets there and sits facing the human
{ const sc = st.sc; sc.x = 150; for (let i = 0; i < 400 && sc.target != null; i++) gfx.drawScene(20000 + i * 16, 16); ok(sc.target == null && Math.abs(sc.x - gfx.petSpotX(c)) < 2 && sc.mode === 'sit' && sc.dir === -1, 'cat arrived ' + sc.x + ' ' + sc.mode); }
c.companions.partner = false;
ok(act('actZoomies') === 'laugh', 'zoomies by day laughs');
setTod(0.02); ok(act('actZoomies', () => { c.stats.energy = 80; }) === 'angry', 'zoomies at night angers'); setTod(0.5);
c.treatLoad = 0; ok(act('actTreat') === 'cheer', 'treat cheers'); c.treatLoad = 3; ok(act('actTreat') === 'worried', 'too many treats worry');
c.stats.energy = 40; ok(act('actNap') === 'happy', 'nap content');
c.scene = 'street'; st.react = null; act('actNuzzle'); ok(!st.react && !(st.sc && st.sc.target != null), 'no people on the street'); c.scene = 'home';
// 5) event results
const er = gfx.eventReaction;
ok(er({}, -8) === 'cry' && er({}, -3) === 'sad' && er({}, 8) === 'cheer' && er({}, 3) === 'happy' && er({}, 0) === null, 'event sums');
ok(er({ megaDrama: true }, -4) === 'shocked' && er({ big: true }, 0) === 'surprised', 'big events');
{ const ev = G.EVENTS.find(e => !e.variants && e.choices && e.choices.length && !e.choices[0].roll && !e.choices[0].outcomes && e.choices[0].fx && Object.values(e.choices[0].fx).reduce((a, b) => a + b, 0) > 3 && !e.choices[0].act);
  st.ev = null; G.fireEvent(ev); G.chooseEvent(0); ok(st.react && st.react.pending && st.react.until === Infinity, 'held while card is open ' + ev.id);
  G.continueEvent(); ok(st.react && !st.react.pending && isFinite(st.react.until), 'shown after the card closes'); }
// 6) whole scenes with every state, day and night, partner and kid, palace; no NaN particles
let sceneErr = 0;
for (const k of [null, ...Object.keys(G.OWNER_STATES)]) for (const tod of [0.5, 0.02, 0.76]) for (const comp of [{}, { partner: true, baby: true }]) {
  c.ownerState = k ? { k, until: c.ageM + 5 } : null; Object.assign(c.companions, { partner: false, baby: false, dog: false, cat2: false }, comp); c.flags.babyAt = c.ageM - 60; c.scene = 'home'; st.tod = tod; st.react = null;
  try { for (let t = 0; t < 30000; t += 1300) gfx.drawScene(t, 16); } catch (e) { sceneErr++; console.log('scene', k, e.message); }
}
c.scene = 'palace'; try { for (const r of keys) { st.react = { k: r, until: 1e15, who: 'owner' }; gfx.drawScene(5000, 16); } } catch (e) { sceneErr++; console.log('palace', e.message); }
ok(sceneErr === 0, 'scene errors ' + sceneErr);
c.scene = 'home'; st.particles = []; for (const r of keys) gfx.setReaction(r, 1000, 'owner');
ok(st.particles.every(p => isFinite(p.x) && isFinite(p.y) && typeof p.txt === 'string' && p.txt), 'particles clean');
for (const f of ['laugh', 'happy', 'sad', 'sleep', 'shocked', 'idle']) ok(['open', 'happy', 'laugh', 'sad', 'sleep', 'wow'].includes(gfx.childFace(f)), 'child face ' + f);
console.log(fails ? 'FAILED ' + fails : 'PEOPLE CHECKS PASSED');
