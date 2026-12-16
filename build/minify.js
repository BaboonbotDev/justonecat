// Shrinks index.html for publishing without changing what it does:
// drops comments and indentation in the script and styles, keeps every string exactly.
// Usage: node build/minify.js in.html out.html
const fs = require('fs'), vm = require('vm');
const [, , inFile, outFile] = process.argv;
const html = fs.readFileSync(inFile, 'utf8');

function minJS(src) {
  let out = '', i = 0, last = ''; // last significant token (for regex vs divide)
  const isId = ch => /[A-Za-z0-9_$\u0080-￿]/.test(ch);
  const regexOK = () => {
    if (!last) return true;
    if (/^[A-Za-z_$][\w$]*$/.test(last)) return ['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'instanceof', 'yield', 'await'].includes(last);
    if (/^[\d.]/.test(last)) return false;
    return !(last === ')' || last === ']' || last === '}');
  };
  let pendingWS = null; // null | ' ' | '\n'
  const emit = tok => {
    if (pendingWS !== null && out.length) {
      const a = out[out.length - 1], b = tok[0];
      if (pendingWS === '\n') out += '\n';
      else if ((isId(a) && isId(b)) || (a === '+' && b === '+') || (a === '-' && b === '-') || (a === '/' && b === '/')) out += ' ';
    }
    pendingWS = null; out += tok;
  };
  while (i < src.length) {
    const ch = src[i], nx = src[i + 1];
    if (/\s/.test(ch)) { let j = i, nl = false; while (j < src.length && /\s/.test(src[j])) { if (src[j] === '\n') nl = true; j++; } pendingWS = nl || pendingWS === '\n' ? '\n' : ' '; i = j; continue; }
    if (ch === '/' && nx === '/') { while (i < src.length && src[i] !== '\n') i++; pendingWS = '\n'; continue; }
    if (ch === '/' && nx === '*') { const j = src.indexOf('*/', i + 2); if (j < 0) throw new Error('open comment'); const had = src.slice(i, j).includes('\n'); i = j + 2; pendingWS = had || pendingWS === '\n' ? '\n' : (pendingWS || ' '); continue; }
    if (ch === '"' || ch === "'") { let j = i + 1; while (src[j] !== ch) { if (src[j] === '\\') j++; if (src[j] === '\n' || j >= src.length) throw new Error('bad string at ' + i); j++; } emit(src.slice(i, j + 1)); last = 'str'; i = j + 1; continue; }
    if (ch === '`') throw new Error('template literal not handled');
    if (ch === '/' && regexOK()) { let j = i + 1, cls = false; while (true) { const c = src[j]; if (c === '\\') { j += 2; continue; } if (c === '\n' || j >= src.length) throw new Error('bad regex at ' + i + ' ' + src.slice(i - 30, i + 30)); if (c === '[') cls = true; else if (c === ']') cls = false; else if (c === '/' && !cls) break; j++; } j++; while (/[a-z]/.test(src[j])) j++; emit(src.slice(i, j)); last = 'regex'; i = j; continue; }
    if (isId(ch)) { let j = i; while (j < src.length && isId(src[j])) j++; // numbers like 1.5e-3
      if (/\d/.test(ch)) { while (j < src.length && /[\d.eE]/.test(src[j]) || ((src[j] === '-' || src[j] === '+') && /[eE]/.test(src[j - 1]) && /^\d/.test(src.slice(i, j)))) j++; }
      const w = src.slice(i, j); emit(w); last = w; i = j; continue; }
    if (ch === '.' && /\d/.test(nx)) { let j = i + 1; while (/[\d.eE]/.test(src[j])) j++; const w = src.slice(i, j); emit(w); last = w; i = j; continue; }
    emit(ch); last = ch; i++;
  }
  return out.replace(/\n+/g, '\n');
}
function minCSS(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').replace(/[ \t]+/g, ' ').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}').trim();
}
let scripts = 0;
let out = html.replace(/<script>([\s\S]*?)<\/script>/g, (m, js) => { scripts++; const mjs = minJS(js); new vm.Script(mjs); return '<script>' + mjs + '</script>'; })
  .replace(/<style>([\s\S]*?)<\/style>/g, (m, css) => '<style>' + minCSS(css) + '</style>');
// html: drop indentation between tags outside script and style
out = out.split(/(<script>[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>)/).map((part, k) => k % 2 ? part : part.replace(/\n[ \t]+/g, '\n').replace(/\n{2,}/g, '\n')).join('');
fs.writeFileSync(outFile, out);
console.log('scripts', scripts, 'in', Buffer.byteLength(html), 'out', Buffer.byteLength(out));
