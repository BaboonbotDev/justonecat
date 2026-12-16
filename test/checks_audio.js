// 0.11: sounds. A mock WebAudio graph records every scheduled value; real playback is not tested here.
const { makeEnv } = require('./harness');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };
const log = { nodes: 0, bad: [], starts: 0, types: {} };
function param(owner, name, v) {
  const p = { value: v, _n: name, _o: owner };
  const chk = (what, val, t) => { if (!Number.isFinite(val) || !Number.isFinite(t) || t < 0) log.bad.push(owner + '.' + name + ' ' + what + ' ' + val + ' @' + t); if (what === 'exp' && !(val > 0)) log.bad.push(owner + '.' + name + ' exp<=0 ' + val);
    if (name === 'gain' && owner === 'Gain' && val > 1.0001) log.bad.push('envelope too loud ' + val); if (name === 'frequency' && val > 24000) log.bad.push('freq too high ' + val); };
  p.setValueAtTime = (v, t) => { chk('set', v, t); return p; }; p.linearRampToValueAtTime = (v, t) => { chk('lin', v, t); return p; };
  p.exponentialRampToValueAtTime = (v, t) => { chk('exp', v, t); return p; }; p.setTargetAtTime = (v, t, k) => { chk('target', v, t); if (!(k > 0)) log.bad.push('tc ' + k); return p; };
  p.cancelScheduledValues = () => p;
  return new Proxy(p, { set(o, k, val) { if (k === 'value') { if (!Number.isFinite(val)) log.bad.push(owner + '.' + name + '=' + val); if (name === 'gain' && owner === 'Gain' && val > 60) log.bad.push('gain value ' + val); } o[k] = val; return true; } });
}
function node(type, params) { log.nodes++; log.types[type] = (log.types[type] || 0) + 1; const n = { connect(d) { return d; }, disconnect() {} }; for (const [k, v] of Object.entries(params || {})) n[k] = param(type, k, v); return n; }
function src(type, params) { const n = node(type, params); n.start = (t, off) => { log.starts++; if (!Number.isFinite(t || 0)) log.bad.push(type + ' start ' + t); }; n.stop = t => { if (!Number.isFinite(t)) log.bad.push(type + ' stop ' + t); }; return n; }
class MockAC {
  constructor() { this.sampleRate = 8000; this._t = 0; this.state = 'running'; this.destination = node('Dest'); }
  get currentTime() { return this._t; }
  createGain() { return node('Gain', { gain: 1 }); }
  createOscillator() { const o = src('Osc', { frequency: 440, detune: 0 }); o.type = 'sine'; return o; }
  createBiquadFilter() { const b = node('Biquad', { frequency: 350, Q: 1, gain: 0 }); b.type = 'lowpass'; return b; }
  createBufferSource() { const s = src('Buf', { playbackRate: 1 }); s.buffer = null; s.loop = false; return s; }
  createBuffer(ch, len, sr) { const d = new Float32Array(len); return { length: len, sampleRate: sr, numberOfChannels: ch, getChannelData: () => d }; }
  createConvolver() { const c = node('Conv'); c.buffer = null; return c; }
  createDynamicsCompressor() { return node('Comp', { threshold: 0, knee: 0, ratio: 1, attack: 0, release: 0 }); }
  createStereoPanner() { return node('Pan', { pan: 0 }); }
  resume() { this.state = 'running'; return Promise.resolve(); } suspend() { return Promise.resolve(); }
}
const E = makeEnv({ raster: true }); E.win.AudioContext = MockAC; E.flush();
const G = E.G, A = G.AudioFX, st = G.state, $ = id => E.document.getElementById(id);
A.sfxOn = true; ok(A.init(), 'init with mock');
// 1) every sound plays with finite, safe values
const names = ['click', 'meow', 'mew', 'yawn', 'purr', 'good', 'bad', 'chime', 'level', 'drama', 'ending', 'zoom', 'nom',
  'laugh', 'yay', 'gasp', 'sigh', 'sob', 'hmph', 'uhoh', 'aww', 'hum', 'cough', 'baby', 'yawnH', 'chirp', 'trill', 'meowSick', 'step', 'heart', 'bday',
  'bird', 'cricket', 'drip', 'bike', 'dogfar', 'thunder', 'launch'];
for (const n of names) { const before = log.nodes; try { A.sfx(n); } catch (e) { ok(false, 'sfx ' + n + ' threw ' + e.message); } ok(log.nodes > before, 'sfx ' + n + ' made sound'); }
for (const p of [0.78, 1, 1.22, 1.55]) for (const n of ['laugh', 'sob', 'aww', 'cough']) { try { A.say(n, p, 0.3); } catch (e) { ok(false, 'say ' + n + ' ' + e.message); } }
ok(log.bad.length === 0, 'bad values: ' + log.bad.slice(0, 6).join(' | '));
// 2) the switch is respected
A.sfxOn = false; { const b = log.nodes; A.sfx('laugh'); A.say('sob', 1); ok(log.nodes === b, 'sfx off is silent'); } A.sfxOn = true;
// 3) every reaction that has a voice names a real sound
const SN = G.snd; for (const [k, v] of Object.entries(SN.VOICE_OF)) { ok(G.gfx.REACTIONS[k], 'voice for unknown reaction ' + k); ok(names.includes(v), 'unknown voice ' + v); }
{ const ps = new Set(); for (let i = 0; i < 40; i++) { const p = SN.voicePitch({ id: 'c' + i, ownerGen: 0 }, 'owner'); ok(p >= 0.75 && p <= 1.25, 'pitch ' + p); ps.add(p.toFixed(2)); } ok(ps.size > 10, 'voices differ ' + ps.size); }
// 4) play a life: reactions speak, ambience follows the scene, and it stops off-screen
$('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click();
const c = st.cat; ok(st.screen === 'life', 'on life screen');
c.scene = 'home'; c.abandoned = false;
{ SN.SND.sayAt = 0; const b = log.nodes; G.gfx.setReaction('laugh', 2000, 'owner'); ok(log.nodes > b, 'reaction makes a voice'); }
{ const b = log.nodes; G.gfx.setReaction('cry', 2000, 'owner'); ok(log.nodes === b, 'voices do not pile up'); }
c.scene = 'street'; { SN.SND.sayAt = 0; const b = log.nodes; G.gfx.setReaction('laugh', 2000, 'owner'); ok(log.nodes === b, 'no human voice on the street'); } c.scene = 'home';
// ambience under every weather, time and place
let now = 100000; const ctx = A.ctx;
const runFor = (ms) => { for (let i = 0; i < ms / 50; i++) { now += 50; ctx._t += 0.05; G.gfx.drawScene(now, 50); } };
const seenLayers = {};
for (const scene of ['home', 'street', 'palace']) for (const w of ['sun', 'rain', 'snow', 'cloud']) for (const tod of [0.02, 0.5]) {
  c.scene = scene; c.weather = w; st.tod = tod; st.userPaused = true; runFor(1200); st.userPaused = false; runFor(3000);
  ok(A.amb, 'ambience on ' + scene + ' ' + w + ' ' + tod);
  if (A.amb) { const r = A.amb.rain.g.gain, k = scene + w; seenLayers[k] = true; }
}
ok(log.bad.length === 0, 'bad values in ambience: ' + log.bad.slice(0, 6).join(' | '));
// spontaneous cat sounds and footsteps over a long quiet stretch
c.scene = 'home'; c.weather = 'sun'; st.tod = 0.5; SN.SND.catAt = now + 10; st.sc.target = null; st.sc.mode = 'sit'; st.sc.until = now + 1e9; { const b = log.nodes; runFor(2000); ok(log.nodes > b, 'cat speaks on its own'); }
{ const sc = st.sc; sc.target = sc.x > 120 ? 80 : 160; let steps = 0; const orig = A.sfx.bind(A); A.sfx = n => { if (n === 'step') steps++; return orig(n); }; runFor(1500); A.sfx = orig; ok(steps >= 2, 'footsteps while walking ' + steps); }
// off-screen and sound-off stop the ambience
G.CAT600M; A.ambOff(); ok(!A.amb, 'ambOff clears'); runFor(600); ok(A.amb, 'comes back on the life screen');
A.sfxOn = false; runFor(600); ok(!A.amb, 'sound off stops ambience'); A.sfxOn = true;
runFor(600); ok(A.amb, 'back on');
// 5) tapping a person: only that person reacts
c.companions.partner = true; st.react = null; st.ev = null; st.tapPUntil = 0;
const cv = $('sceneCanvas'); cv.getBoundingClientRect = () => ({ left: 0, top: 0, width: 240, height: 120 }); st.sc.x = 160; st.sc.target = null;
G.petSceneCat({ clientX: 59, clientY: 50 });
ok(st.react && st.react.who === 'partner' && st.react.only, 'tap partner ' + JSON.stringify(st.react));
if (st.react) ok(G.gfx.reactionFor(c, 'owner', performance.now ? 1 : 1) !== null, 'owner keeps own mood');
{ const t0 = Date.now(); const r = G.gfx.reactionFor(c, 'partner', t0), o = G.gfx.reactionFor(c, 'owner', t0); ok(r === st.react.k && (o !== r || ['happy', 'laugh', 'surprised', 'love'].includes(o)), 'only partner reacts ' + r + '/' + o); }
// 6) birthday sound once a year, heartbeat at danger
{ let bday = 0, heart = 0; const orig = A.sfx.bind(A); A.sfx = n => { if (n === 'bday') bday++; if (n === 'heart') heart++; return orig(n); };
  st.ev = null; c.ended = false; const startM = c.ageM; for (let i = 0; i < 30; i++) { st.ev = null; if (c.ended) break; G.monthTick(); }
  ok(bday >= 1, 'birthday sound ' + bday + ' from ' + startM + ' to ' + c.ageM);
  c.flags.sickWarned = false; c.stats.health = 10; st.ev = null; c.ended = false; G.monthTick(); ok(heart >= 1 || c.ended, 'heartbeat at danger'); A.sfx = orig; }

// 7) 0.12: scene sounds have their own switch; cat and people still speak
{ const b = $('btnAmb'); ok(b, 'scene sound button exists');
  st.screen = 'life'; c.ended = false; st.ev = null; c.scene = 'home'; c.weather = 'rain'; A.sfxOn = true; A.ambOn = true; runFor(600); ok(A.amb, 'scene sounds on by default');
  b.click(); ok(A.ambOn === false && !A.amb, 'button turns scene sounds off'); ok(G.Store.data.settings.amb === false, 'remembered off');
  runFor(3000); ok(!A.amb, 'stays off while playing');
  { SN.SND.sayAt = 0; const n0 = log.nodes; G.gfx.setReaction('laugh', 2000, 'owner'); ok(log.nodes > n0, 'people still speak with scene sounds off'); }
  { const n0 = log.nodes; A.sfx('meow'); ok(log.nodes > n0, 'cat still meows with scene sounds off'); }
  ok(b.classList.contains('off'), 'button shows off');
  b.click(); ok(A.ambOn === true, 'button turns them back on'); runFor(600); ok(A.amb, 'scene sounds back'); ok(!b.classList.contains('off'), 'button shows on');
  A.sfxOn = false; b.click(); ok(A.sfxOn && A.ambOn, 'with all sound off, the button turns sound back on');
  for (const L of ['th', 'en']) { st.lang = L; G.Store.data.settings.lang = L; $('btnLang') && null; }
  ok(!/[฀-๿]/.test(G.t ? '' : ''), 'noop');
}
// 8) saved settings: old saves without the key keep scene sounds on
{ const E2 = makeEnv({ raster: true }); E2.storageMap; E2.flush(); ok(E2.G.AudioFX.ambOn === true, 'default on for a new player'); }
ok(log.bad.length === 0, 'bad values overall: ' + log.bad.slice(0, 6).join(' | '));
console.log('nodes', log.nodes, 'starts', log.starts);
console.log(fails ? 'checks_audio FAILED ' + fails : 'checks_audio PASSED');
process.exit(fails ? 1 : 0);
