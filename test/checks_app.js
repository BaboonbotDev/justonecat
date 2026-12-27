// 1.2: play as an app (manifest, icons, offline worker) and the save backup in Options
const fs = require('fs');
const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const file = process.env.CATGAME_FILE || (__dirname + '/../src/index.html');
const html = fs.readFileSync(file, 'utf8');
ok(/<link rel="?manifest"? href="?manifest\.webmanifest"?>/.test(html), 'manifest linked');
ok(/apple-touch-icon/.test(html), 'apple icon linked');
ok(/serviceWorker\.register\('sw\.js'\)/.test(html) && /!appFramed\(\)/.test(html), 'offline worker only on its own page');
const E = makeEnv(); E.flush(); const G = E.G, $ = id => E.document.getElementById(id);
const txt = id => { const w = E.writes.filter(x => x[0] === id && x[1] === 'textContent'); return w.length ? String(w[w.length - 1][2]) : ''; };
// export bundle reads back
G.Store.data.lives.push({ coatId: G.COATS[0].id, name: 'Mochi' }); G.Store.data.dex.cities = { a: 1, b: 1, c: 1 }; G.Store.save();
const b = G.saveBundle(); ok(b.kind === 'just-one-cat-save' && b.store === G.Store.data, 'bundle');
const r = G.readSave(JSON.stringify(b)); ok(r && r.lives === 1 && r.cities === 3, 'read back ' + JSON.stringify(r && [r.lives, r.cities]));
ok(G.readSave('not json') === null && G.readSave('{"kind":"other","store":{}}') === null && G.readSave('{"kind":"just-one-cat-save","store":[]}') === null, 'bad files refused');
// import asks first, with counts, then writes
$('btnOpt').click();
const other = JSON.stringify({ kind: 'just-one-cat-save', v: 1, store: { lives: [{ coatId: 'x' }, { coatId: 'y' }], dex: { cities: { q: 1 } } }, cur: null });
G.askImport(other); ok($('saveConfirm').hidden === false, 'confirm shown');
const ask = txt('saveConfirmTxt'); ok(new RegExp('1 ชาติ, ' + G.dexCounts().cities + ' เมือง').test(ask) && /2 ชาติ, 1 เมือง/.test(ask) && !/NaN|undefined/.test(ask), 'ask ' + ask);
G.applyImport(); const kept = JSON.parse(E.storageMap.get('cat600m.v1') || 'null');
ok(kept && kept.lives.length === 2, 'import written');
// 1.3: the replaced save can be restored once
ok(!!G.readUndo(), 'undo kept after import');
G.renderUndo(); ok($('btnSaveUndo').hidden === false && /↩️/.test(txt('btnSaveUndo')), 'undo button ' + txt('btnSaveUndo'));
G.askUndo(); ok($('saveConfirm').hidden === false && !/NaN|undefined|\{d\}/.test(txt('saveConfirmTxt')), 'undo ask ' + txt('saveConfirmTxt'));
G.applyImport(); const back = JSON.parse(E.storageMap.get('cat600m.v1') || 'null'); ok(back && back.lives.length === 1 && !G.readUndo(), 'undo restored ' + (back && back.lives.length));
G.askImport('garbage'); ok($('saveConfirm').hidden === true, 'bad file shows no confirm');
// blocked storage: import refused politely, nothing crashes
{ const B = makeEnv({ blockStorage: true }); B.flush(); B.G.askImport(other); B.G.applyImport(); const w = B.writes.filter(x => x[0] === 'toast' && x[1] === 'textContent').map(x => x[2]); ok(w.some(x => /เก็บข้อมูล/.test(x)), 'blocked storage message ' + w.slice(-1)); B.G.exportSave(); }
// app hint: inside a frame (Claude viewer) it says to open the game's own page; never empty text with NaN
G.renderApp(); ok(!/NaN|undefined/.test(txt('appHint')), 'app hint ' + txt('appHint'));
// English has no Thai in the new strings
G.state.lang = 'en'; G.askImport(other); const en = txt('saveConfirmTxt'); ok(!THAI.test(en) && /2 lives, 1 cities/.test(en), 'en ' + en);
const keys = ['appHintIOSNew', 'appNudge', 'undoBtn', 'undoAsk', 'undoDone', 'bentLog', 'bentToast', 'bentNone', 'bentGrow', 'appLabel', 'appInstall', 'appHintMenu', 'appHintIOS', 'appHintFramed', 'appHintOn', 'appInstalledToast', 'saveLabel', 'saveOut', 'saveIn', 'saveHint', 'saveAsk', 'saveYes', 'saveNo', 'saveBad', 'saveDone', 'saveOutDone', 'saveBlocked'];
const enBlock = html.slice(html.search(/optBtn: ?'⚙️ Options'/)); keys.forEach(k => { const m = enBlock.match(new RegExp(k + ": ?'([^']*)'")); ok(m && !THAI.test(m[1]), 'en key ' + k); });
console.log(fails ? 'APP CHECKS FAILED ' + fails : 'APP CHECKS PASSED');
process.exit(fails ? 1 : 0);
