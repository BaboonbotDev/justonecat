const fs = require('fs'); const src = fs.readFileSync(require('path').join(__dirname, '..', 'src', 'index.html'), 'utf8');
const a = src.indexOf('let revealToken = 0;'), b = src.indexOf('function renderBirth()');
const code = src.slice(a, b);
const mk = (id, kids) => { const cls = new Set(); return { id, children: kids || [], classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c) }, scrollIntoView() {} }; };
const facts = mk('facts', [mk('f1'), mk('f2'), mk('f3'), mk('f4')]); facts.classList.add('facts');
const stack = mk('stack', [mk('top'), mk('name'), mk('persona'), mk('origin'), facts, mk('note'), mk('btnStartLife'), mk('row2')]);
const timers = []; const sounds = [];
const document = { querySelector: () => stack };
const window = { matchMedia: () => ({ matches: false }) };
const state = { screen: 'birth' }; const AudioFX = { sfx: n => sounds.push(n) };
const setTimeout = (f, ms) => timers.push([f, ms]);
eval(code + '; globalThis.R = { startBirthReveal, finishBirthReveal, birthRevealItems };');
R.startBirthReveal(); const items = R.birthRevealItems();
console.log('items', items.length, 'all rv', items.every(e => e.classList.contains('rv')), 'none in', items.every(e => !e.classList.contains('in')));
let steps = 0, delays = []; while (timers.length) { const [f, ms] = timers.shift(); delays.push(ms); f(); steps++; }
console.log('all in', items.every(e => e.classList.contains('in')), 'delays', delays.join(','), 'sounds', sounds.length);
R.startBirthReveal(); timers.shift()[0](); R.finishBirthReveal(); console.log('skip shows all', items.every(e => e.classList.contains('in')));
