// Tiny software Canvas2D (enough for this game's pixel art) so drawings can be checked as PNGs without a browser.
function parseColor(s) {
  if (!s || typeof s !== 'string') return [0, 0, 0, 1];
  s = s.trim();
  if (s[0] === '#') {
    let h = s.slice(1); if (h.length === 3 || h.length === 4) h = [...h].map(c => c + c).join('');
    const n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1];
  }
  const m = s.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
  const named = { white: [255, 255, 255, 1], black: [0, 0, 0, 1], transparent: [0, 0, 0, 0] }; return named[s] || [255, 0, 255, 1];
}
function makeGrad(x0, y0, x1, y1, r0, r1, radial) {
  const stops = []; return { _grad: true, addColorStop(o, c) { stops.push([o, parseColor(c)]); stops.sort((a, b) => a[0] - b[0]); },
    at(x, y) { let t; if (radial) { t = (Math.hypot(x - x1, y - y1) - r0) / Math.max(1e-6, r1 - r0); } else { const dx = x1 - x0, dy = y1 - y0; t = ((x - x0) * dx + (y - y0) * dy) / Math.max(1e-6, dx * dx + dy * dy); }
      t = Math.max(0, Math.min(1, t)); if (!stops.length) return [0, 0, 0, 0]; if (t <= stops[0][0]) return stops[0][1]; for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const [o0, c0] = stops[i - 1], [o1, c1] = stops[i], k = (t - o0) / Math.max(1e-6, o1 - o0); return c0.map((v, j) => v + (c1[j] - v) * k); } return stops[stops.length - 1][1]; } };
}
function makeCanvas(w, h) {
  const cv = { width: w || 300, height: h || 150, _buf: null, _w: 0, _h: 0, style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, getBoundingClientRect() { return { left: 0, top: 0, width: cv.width, height: cv.height }; }, toDataURL() { return 'data:image/png;base64,'; }, toBlob(cb) { cb && cb(null); } };
  const buf = () => { if (!cv._buf || cv._w !== cv.width || cv._h !== cv.height) { cv._w = cv.width; cv._h = cv.height; cv._buf = new Uint8ClampedArray(cv._w * cv._h * 4); } return cv._buf; };
  cv._ensure = buf;
  let ctx = null;
  cv.getContext = () => ctx || (ctx = makeCtx(cv));
  return cv;
}
function makeCtx(cv) {
  const st = { fill: '#000', stroke: '#000', alpha: 1, lw: 1, m: [1, 0, 0, 1, 0, 0], clip: null, font: '10px sans-serif', align: 'start', base: 'alphabetic', comp: 'source-over' };
  const stack = []; let path = [], cur = null;
  const B = () => cv._ensure();
  const T = (x, y) => [st.m[0] * x + st.m[2] * y + st.m[4], st.m[1] * x + st.m[3] * y + st.m[5]];
  function blend(ix, iy, col) {
    B(); const W = cv._w, H = cv._h; if (ix < 0 || iy < 0 || ix >= W || iy >= H) return;
    if (st.clip && (ix < st.clip[0] || iy < st.clip[1] || ix >= st.clip[2] || iy >= st.clip[3])) return;
    const b = B(), i = (iy * W + ix) * 4, a = col[3] * st.alpha; if (a <= 0) return;
    if (st.comp === 'destination-out') { b[i + 3] = b[i + 3] * (1 - a); return; }
    const da = b[i + 3] / 255, oa = a + da * (1 - a);
    for (let k = 0; k < 3; k++) b[i + k] = oa ? (col[k] * a + b[i + k] * da * (1 - a)) / oa : 0;
    b[i + 3] = oa * 255;
  }
  const colAt = (style, x, y) => style && style._grad ? style.at(x, y) : parseColor(style);
  function fillDevRect(x0, y0, x1, y1, style) {
    B(); const inv = invert(st.m);
    const xa = Math.round(Math.min(x0, x1)), xb = Math.round(Math.max(x0, x1)), ya = Math.round(Math.min(y0, y1)), yb = Math.round(Math.max(y0, y1));
    const solid = !(style && style._grad) ? parseColor(style) : null;
    for (let y = Math.max(0, ya); y < Math.min(cv._h, yb); y++) for (let x = Math.max(0, xa); x < Math.min(cv._w, xb); x++) {
      if (solid) blend(x, y, solid); else { const [ux, uy] = apply(inv, x + 0.5, y + 0.5); blend(x, y, style.at(ux, uy)); }
    }
  }
  function apply(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  function invert(m) { const [a, b, c, d, e, f] = m, det = a * d - b * c || 1e-9; return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det]; }
  function fillPoly(polys, style, rule) {
    B(); let ymin = Infinity, ymax = -Infinity; for (const p of polys) for (const [, y] of p) { ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); }
    if (!isFinite(ymin)) return; const inv = invert(st.m);
    for (let y = Math.max(0, Math.floor(ymin)); y <= Math.min(cv._h - 1, Math.ceil(ymax)); y++) {
      const sy = y + 0.5, xs = [];
      for (const p of polys) for (let i = 0; i < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length]; if ((y0 <= sy && y1 > sy) || (y1 <= sy && y0 > sy)) xs.push([x0 + (sy - y0) * (x1 - x0) / (y1 - y0), y1 > y0 ? 1 : -1]); }
      xs.sort((a, b) => a[0] - b[0]); let wn = 0;
      for (let i = 0; i < xs.length - 1; i++) { wn += xs[i][1]; const inside = rule === 'evenodd' ? (i % 2 === 0) : wn !== 0; if (!inside) continue;
        for (let x = Math.max(0, Math.round(xs[i][0])); x < Math.min(cv._w, Math.round(xs[i + 1][0])); x++) { const c = style && style._grad ? style.at(...apply(inv, x + 0.5, sy)) : parseColor(style); blend(x, y, c); } }
    }
  }
  const sub = () => { if (!path.length || path[path.length - 1].length) path.push([]); };
  const addPt = (x, y) => { if (!path.length) path.push([]); const p = T(x, y); path[path.length - 1].push(p); cur = [x, y]; };
  const ctx = {
    canvas: cv, imageSmoothingEnabled: false,
    get fillStyle() { return st.fill; }, set fillStyle(v) { st.fill = v; },
    get strokeStyle() { return st.stroke; }, set strokeStyle(v) { st.stroke = v; },
    get globalAlpha() { return st.alpha; }, set globalAlpha(v) { st.alpha = v; },
    get lineWidth() { return st.lw; }, set lineWidth(v) { st.lw = v; },
    get font() { return st.font; }, set font(v) { st.font = v; },
    get textAlign() { return st.align; }, set textAlign(v) { st.align = v; },
    get textBaseline() { return st.base; }, set textBaseline(v) { st.base = v; },
    get globalCompositeOperation() { return st.comp; }, set globalCompositeOperation(v) { st.comp = v; },
    lineCap: 'butt', lineJoin: 'miter', shadowColor: '', shadowBlur: 0, filter: 'none', letterSpacing: '0px',
    save() { stack.push(JSON.parse(JSON.stringify({ ...st, fill: st.fill && st.fill._grad ? null : st.fill, stroke: st.stroke && st.stroke._grad ? null : st.stroke })) ); stack[stack.length - 1]._f = st.fill; stack[stack.length - 1]._s = st.stroke; },
    restore() { const s = stack.pop(); if (!s) return; Object.assign(st, s); st.fill = s._f; st.stroke = s._s; },
    translate(x, y) { const m = st.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; },
    scale(x, y) { const m = st.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; },
    rotate(a) { const m = st.m, c = Math.cos(a), s = Math.sin(a); const [a0, b0, c0, d0] = m; m[0] = a0 * c + c0 * s; m[1] = b0 * c + d0 * s; m[2] = c0 * c - a0 * s; m[3] = d0 * c - b0 * s; },
    setTransform(a, b, c, d, e, f) { if (typeof a === 'object') st.m = [a.a, a.b, a.c, a.d, a.e, a.f]; else st.m = [a, b, c, d, e, f]; }, resetTransform() { st.m = [1, 0, 0, 1, 0, 0]; },
    fillRect(x, y, w, h) { const [ax, ay] = T(x, y), [bx, by] = T(x + w, y + h); fillDevRect(ax, ay, bx, by, st.fill); },
    strokeRect(x, y, w, h) { const l = st.lw; ctx.fillRect(x - l / 2, y - l / 2, w + l, l); ctx.fillRect(x - l / 2, y + h - l / 2, w + l, l); ctx.fillRect(x - l / 2, y, l, h); ctx.fillRect(x + w - l / 2, y, l, h); const f = st.fill; },
    clearRect(x, y, w, h) { const [ax, ay] = T(x, y), [bx, by] = T(x + w, y + h); const b = B(); for (let yy = Math.max(0, Math.round(Math.min(ay, by))); yy < Math.min(cv._h, Math.round(Math.max(ay, by))); yy++) for (let xx = Math.max(0, Math.round(Math.min(ax, bx))); xx < Math.min(cv._w, Math.round(Math.max(ax, bx))); xx++) b.fill(0, (yy * cv._w + xx) * 4, (yy * cv._w + xx) * 4 + 4); },
    beginPath() { path = []; cur = null; }, moveTo(x, y) { sub(); addPt(x, y); }, lineTo(x, y) { addPt(x, y); }, closePath() { if (path.length && path[path.length - 1].length) { const p0 = path[path.length - 1][0]; } },
    rect(x, y, w, h) { sub(); addPt(x, y); addPt(x + w, y); addPt(x + w, y + h); addPt(x, y + h); sub(); },
    roundRect(x, y, w, h, r) { ctx.rect(x, y, w, h); },
    arc(x, y, r, a0, a1, ccw) { let d = a1 - a0; if (ccw) { if (d > 0) d -= Math.PI * 2; } else if (d < 0) d += Math.PI * 2; if (Math.abs(a1 - a0) >= Math.PI * 2) d = Math.PI * 2 * (ccw ? -1 : 1); const n = Math.max(8, Math.ceil(Math.abs(d) * r)); for (let i = 0; i <= n; i++) { const a = a0 + d * i / n; addPt(x + Math.cos(a) * r, y + Math.sin(a) * r); } },
    ellipse(x, y, rx, ry, rot, a0, a1, ccw) { const n = Math.max(12, Math.ceil((rx + ry) * 2)); let d = a1 - a0; if (Math.abs(d) >= Math.PI * 2) d = Math.PI * 2; for (let i = 0; i <= n; i++) { const a = a0 + d * i / n; addPt(x + Math.cos(a) * rx, y + Math.sin(a) * ry); } },
    arcTo(x1, y1, x2, y2, r) { addPt(x1, y1); },
    quadraticCurveTo(cx, cy, x, y) { const [sx, sy] = cur || [x, y]; for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; addPt(u * u * sx + 2 * u * t * cx + t * t * x, u * u * sy + 2 * u * t * cy + t * t * y); } },
    bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { const [sx, sy] = cur || [x, y]; for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; addPt(u * u * u * sx + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x, u * u * u * sy + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y); } },
    fill(rule) { fillPoly(path.filter(p => p.length > 2), st.fill, rule); },
    stroke() { const l = Math.max(1, st.lw * Math.abs(st.m[0])), col = parseColor(st.stroke && st.stroke._grad ? '#888' : st.stroke); for (const p of path) for (let i = 0; i < p.length - 1; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1; for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; for (let dy = -l / 2; dy < l / 2; dy++) for (let dx = -l / 2; dx < l / 2; dx++) blend(Math.round(x + dx), Math.round(y + dy), col); } } },
    clip() { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of path) for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } const c = [Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1)]; st.clip = st.clip ? [Math.max(c[0], st.clip[0]), Math.max(c[1], st.clip[1]), Math.min(c[2], st.clip[2]), Math.min(c[3], st.clip[3])] : c; },
    measureText(s) { const fs = +(String(st.font).match(/(\d+(?:\.\d+)?)px/) || [0, 10])[1]; return { width: String(s).length * fs * 0.55, actualBoundingBoxAscent: fs * 0.8, actualBoundingBoxDescent: fs * 0.2 }; },
    fillText(s, x, y) { const fs = +(String(st.font).match(/(\d+(?:\.\d+)?)px/) || [0, 10])[1]; const w = ctx.measureText(s).width; let x0 = st.align === 'center' ? x - w / 2 : (st.align === 'right' || st.align === 'end') ? x - w : x; const top = st.base === 'top' ? y : st.base === 'middle' ? y - fs / 2 : y - fs * 0.8; const f = st.fill; const a = st.alpha; st.alpha = a * 0.55; for (let i = 0; i < String(s).length; i++) if (String(s)[i] !== ' ') ctx.fillRect(x0 + i * fs * 0.55 + fs * 0.05, top + fs * 0.15, fs * 0.45, fs * 0.7); st.alpha = a; },
    strokeText() {},
    drawImage(src, ...a) {
      if (!src || !src._ensure) return; const sb = src._ensure(), SW = src._w, SH = src._h;
      let sx = 0, sy = 0, sw = SW, sh = SH, dx, dy, dw, dh;
      if (a.length === 2) [dx, dy] = a, dw = SW, dh = SH; else if (a.length === 4) [dx, dy, dw, dh] = a; else [sx, sy, sw, sh, dx, dy, dw, dh] = a;
      { const m = st.m; if (Math.abs(m[1]) > 1e-9 || Math.abs(m[2]) > 1e-9) { // rotated: map each canvas pixel back into the image
        const cs = [T(dx, dy), T(dx + dw, dy), T(dx, dy + dh), T(dx + dw, dy + dh)], det = m[0] * m[3] - m[1] * m[2];
        const X0 = Math.floor(Math.min(...cs.map(p => p[0]))), X1 = Math.ceil(Math.max(...cs.map(p => p[0]))), Y0 = Math.floor(Math.min(...cs.map(p => p[1]))), Y1 = Math.ceil(Math.max(...cs.map(p => p[1])));
        for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
          const px = x + 0.5 - m[4], py = y + 0.5 - m[5], lx = (m[3] * px - m[2] * py) / det, ly = (-m[1] * px + m[0] * py) / det;
          const u = (lx - dx) / dw, v = (ly - dy) / dh; if (u < 0 || v < 0 || u >= 1 || v >= 1) continue;
          const ix = Math.floor(sx + u * sw), iy = Math.floor(sy + v * sh); if (ix < 0 || iy < 0 || ix >= SW || iy >= SH) continue;
          const i = (iy * SW + ix) * 4; if (sb[i + 3] === 0) continue; blend(x, y, [sb[i], sb[i + 1], sb[i + 2], sb[i + 3] / 255]);
        } return; } }
      const [ax, ay] = T(dx, dy), [bx, by] = T(dx + dw, dy + dh), flipX = bx < ax, flipY = by < ay;
      const X0 = Math.round(Math.min(ax, bx)), X1 = Math.round(Math.max(ax, bx)), Y0 = Math.round(Math.min(ay, by)), Y1 = Math.round(Math.max(ay, by));
      for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
        let u = (x + 0.5 - X0) / (X1 - X0), v = (y + 0.5 - Y0) / (Y1 - Y0); if (flipX) u = 1 - u; if (flipY) v = 1 - v;
        const ix = Math.floor(sx + u * sw), iy = Math.floor(sy + v * sh); if (ix < 0 || iy < 0 || ix >= SW || iy >= SH) continue;
        const i = (iy * SW + ix) * 4; if (sb[i + 3] === 0) continue; blend(x, y, [sb[i], sb[i + 1], sb[i + 2], sb[i + 3] / 255]);
      }
    },
    getImageData(x, y, w, h) { const b = B(), out = new Uint8ClampedArray(w * h * 4); for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const sx = x + xx, sy = y + yy; if (sx < 0 || sy < 0 || sx >= cv._w || sy >= cv._h) continue; const i = (sy * cv._w + sx) * 4, o = (yy * w + xx) * 4; for (let k = 0; k < 4; k++) out[o + k] = b[i + k]; } return { width: w, height: h, data: out }; },
    putImageData(d, x, y) { const b = B(); for (let yy = 0; yy < d.height; yy++) for (let xx = 0; xx < d.width; xx++) { const sx = x + xx, sy = y + yy; if (sx < 0 || sy < 0 || sx >= cv._w || sy >= cv._h) continue; const i = (sy * cv._w + sx) * 4, o = (yy * d.width + xx) * 4; for (let k = 0; k < 4; k++) b[i + k] = d.data[o + k]; } },
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    createLinearGradient(x0, y0, x1, y1) { const [a, b] = T(x0, y0), [c, d] = T(x1, y1); return makeGrad(x0, y0, x1, y1); },
    createRadialGradient(x0, y0, r0, x1, y1, r1) { return makeGrad(x0, y0, x1, y1, r0, r1, true); },
    createPattern() { return '#888'; }, setLineDash() {}, getLineDash() { return []; }, isPointInPath() { return false; }
  };
  return ctx;
}
function savePNG(cv, file, scale) {
  const fs = require('fs'), cp = require('child_process'); const b = cv._ensure();
  fs.writeFileSync(file + '.raw', Buffer.from(b.buffer, b.byteOffset, b.byteLength));
  cp.execFileSync('python3', ['-I', '-c', `import sys\nfrom PIL import Image\nw,h,s=int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4])\nim=Image.frombytes('RGBA',(w,h),open(sys.argv[1]+'.raw','rb').read())\nbg=Image.new('RGBA',(w,h),(255,255,255,255));bg.alpha_composite(im)\nbg=bg.resize((w*s,h*s),Image.NEAREST);bg.convert('RGB').save(sys.argv[1])`, file, String(cv._w), String(cv._h), String(scale || 1)]);
  fs.unlinkSync(file + '.raw');
}
module.exports = { makeCanvas, savePNG, parseColor };
