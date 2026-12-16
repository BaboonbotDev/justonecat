// Minimal fake DOM so the game's script can run in Node (no browser in this session).
const fs = require('fs'), vm = require('vm');
const R = require('./raster.js');
const CANVAS_SIZES = { homeCanvas: [240, 100], sceneCanvas: [240, 120], birthPortrait: [64, 64], endPortrait: [64, 64] };
function makeEnv(opts = {}) {
  const writes = []; // every text written to the page: [id, text]
  const els = {};
  const timers = [];
  const ctxProxy = () => new Proxy({}, { get: (o, k) => k === 'measureText' ? (s => ({ width: String(s).length * 12 })) : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? (() => ({ addColorStop() {} })) : k === 'getImageData' ? (() => ({ data: new Uint8ClampedArray(4) })) : (k in o ? o[k] : (() => {})), set: (o, k, v) => { o[k] = v; return true; } });
  function el(id) {
    if (id && els[id]) return els[id];
    if (opts.raster && id && CANVAS_SIZES[id]) { const c = R.makeCanvas(...CANVAS_SIZES[id]); c.id = id; els[id] = c; return c; }
    const store = { id, dataset: {}, style: {}, children: [], hidden: false, disabled: false, value: '', className: '', _l: {} };
    store.addEventListener = (t, f) => { (store._l[t] = store._l[t] || []).push(f); };
    store.click = () => (store._l.click || []).forEach(f => f({ target: e, preventDefault() {}, stopPropagation() {} }));
    const cls = new Set();
    const e = new Proxy(store, {
      get(o, k) {
        if (k in o) return o[k];
        switch (k) {
          case 'classList': return { add: c => cls.add(c), remove: c => cls.delete(c), toggle: (c, f) => { const on = f === undefined ? !cls.has(c) : !!f; on ? cls.add(c) : cls.delete(c); return on; }, contains: c => cls.has(c) };
          case 'getContext': return () => ctxProxy();
          case 'querySelector': return () => el();
          case 'querySelectorAll': return () => [];
          case 'getBoundingClientRect': return () => ({ left: 0, top: 0, width: 320, height: 200, right: 320, bottom: 200 });
          case 'offsetWidth': case 'clientWidth': return 320;
          case 'offsetHeight': case 'clientHeight': return 200;
          case 'parentElement': return el();
          case 'toBlob': return cb => cb && cb(null);
          case 'toDataURL': return () => 'data:image/png;base64,';
          case 'closest': return () => null;
          default: return () => {};
        }
      },
      set(o, k, v) { o[k] = v; if ((k === 'textContent' || k === 'innerHTML') && typeof v === 'string') writes.push([id, k, v]); return true; }
    });
    if (id) els[id] = e;
    return e;
  }
  const ls = new Map();
  const storage = opts.blockStorage ? { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() {} }
    : { getItem: k => ls.has(k) ? ls.get(k) : null, setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k) };
  const docL = {};
  const document = {
    getElementById: id => el(id), querySelector: sel => sel === '.modal.open' ? (Object.values(els).find(x => /Modal$/.test(x.id) && x.classList.contains('open')) || null) : el(), querySelectorAll: () => [], createElement: t => opts.raster && String(t).toLowerCase() === 'canvas' ? R.makeCanvas(300, 150) : el(),
    addEventListener(t, f) { (docL[t] = docL[t] || []).push(f); }, removeEventListener() {}, documentElement: el('__html'), body: el('__body'), hidden: false, visibilityState: 'visible',
    fonts: { ready: Promise.resolve(), load: () => Promise.resolve([]) }, title: ''
  };
  const win = {
    document, localStorage: storage, navigator: { language: 'th-TH', userAgent: 'node' }, performance: { now: () => Date.now() },
    setTimeout: (f, ms) => { timers.push(f); return timers.length; }, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    addEventListener() {}, removeEventListener() {}, scrollTo() {}, devicePixelRatio: 1, innerWidth: 390, innerHeight: 844, location: { href: 'file:///x', search: '' },
    console, Math, Date, JSON, Promise, Set, Map, Object, Array, String, Number, Boolean, Symbol, Error, RegExp, Uint8ClampedArray, Float32Array, Proxy, isNaN, parseInt, parseFloat, Intl,
    Image: function () { return el(); }, Blob: function () {}, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} }
  };
  win.window = win; win.self = win; win.globalThis = win;
  const html = fs.readFileSync(opts.file || process.env.CATGAME_FILE || require('path').join(__dirname, '..', 'src', 'index.html'), 'utf8');
  const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  const ctx = vm.createContext(win);
  vm.runInContext(code, ctx, { filename: 'game.js' });
  const flush = () => { let n = 0; while (timers.length && n++ < 1000) { const f = timers.shift(); try { typeof f === 'function' && f(); } catch (e) { throw e; } } };
  const key = (k, extra) => (docL.keydown || []).forEach(f => f(Object.assign({ key: k, code: '', target: el('__body'), preventDefault() {} }, extra || {})));
  return { win, G: win.CAT600M, writes, els, flush, storageMap: ls, document, key };
}
module.exports = { makeEnv };
