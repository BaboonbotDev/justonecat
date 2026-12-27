// 1.3: the player's actions and deliberate choices shape the cat's nature; humans follow different life paths
const fs = require('fs');
const { makeEnv } = require('./harness');
const THAI = /[฀-๿]/;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const E = makeEnv(); E.flush(); const G = E.G, st = G.state, $ = id => E.document.getElementById(id);
$('btnNewLife').click(); $('btnBorn').click(); $('btnStartLife').click(); E.flush();
const c = st.cat;
ok(['solo', 'couple', 'family'].includes(c.ownerPath) && ['none', 'cat', 'dog', 'both'].includes(c.pets), 'paths ' + c.ownerPath + ' ' + c.pets);
ok(c.bent && c.shaped === null, 'bent starts empty');
// mapping of choices to leanings
ok(G.choiceBent({ roll: { p: 0.5 } }) === 'brave', 'chance -> brave');
ok(G.choiceBent({ th: 'แอบกินขนม', fx: { happy: 4 } }) === 'foodie', 'food -> foodie');
ok(G.choiceBent({ th: 'นอนตัก', fx: { bond: 6, happy: 2 } }) === 'sweet', 'bond -> sweet');
ok(G.choiceBent({ th: 'นอน', fx: { energy: 6 } }) === 'chill', 'rest -> chill');
ok(G.choiceBent({ th: 'แกล้ง', fx: { happy: 8, bond: -4 } }) === 'brave', 'fun -> brave');
// actions add a point while the cat is not bored of them
st.ev = null; st.cdUntil = 0; G.doCatAction('nuzzle'); ok(c.bent.sweet === 1, 'nuzzle adds sweet ' + c.bent.sweet);
st.cdUntil = 0; G.doCatAction('treat'); ok(c.bent.foodie === 2, 'treat adds foodie');
// pill shows progress, never NaN
const pill = G.bentPill(c); ok(/🌱/.test(pill) && /\/16/.test(pill) && !/NaN|undefined/.test(pill), 'pill ' + pill);
// a timed-out pick adds nothing, a deliberate pick adds 2
const ev = G.EVENTS.find(e => e.id === 'owner_partner');
const before = JSON.stringify(c.bent);
G.fireEvent(ev); G.chooseEvent(0, true); ok(JSON.stringify(c.bent) === before, 'timed-out pick adds nothing');
G.continueEvent && G.continueEvent(); st.ev = null;
G.fireEvent(ev); G.chooseEvent(1); ok(c.bent.sweet === 3, 'deliberate pick adds 2 (sweet ' + c.bent.sweet + ')');
ok(st.evOut && st.evOut.bentGot && st.evOut.bentGot.k === 'sweet', 'result shows the leaning'); { const fxw = E.writes.filter(x => x[0] === 'evFx' && x[1] === 'innerHTML'); ok(fxw.length && /🥰 นิสัยขี้อ้อน \+2/.test(fxw[fxw.length - 1][2]), 'chip ' + (fxw.length && fxw[fxw.length - 1][2].slice(0, 160))); }
G.continueEvent && G.continueEvent(); st.ev = null;
// reaching the mark fixes the nature for this life
G.addBent(c, 'sweet', 20); ok(c.shaped === 'sweet', 'shaped');
const mem = c.memories[c.memories.length - 1]; ok(mem && /ขี้อ้อน/.test(mem.th) && /sweetheart/.test(mem.en), 'memory');
const lg = c.log[c.log.length - 1]; ok(lg && !/\{|\}|undefined/.test(lg.th + lg.en) && /ขี้อ้อน/.test(lg.th), 'log ' + (lg && lg.th));
G.addBent(c, 'brave', 50); ok(c.shaped === 'sweet', 'only one nature per life');
ok(/^🥰 ขี้อ้อน Lv1 · \d+\/40$/.test(G.bentPill(c)), 'pill shaped ' + G.bentPill(c));
// it keeps growing: level 2 and 3, with a better nuzzle
const fx1 = G.actionFx ? null : null;
G.addBent(c, 'sweet', 40 - c.bent.sweet); ok(/Lv2/.test(G.bentPill(c)) && /Lv2/.test(c.log[c.log.length - 1].th), 'level 2 ' + G.bentPill(c));
G.addBent(c, 'sweet', 80); ok(/Lv3$/.test(G.bentPill(c)) && c.memories.some(m => /ระดับตำนาน/.test(m.th)), 'level 3 ' + G.bentPill(c));
ok(G.addBent(c, 'brave', 5) === 0, 'other leanings stop counting once shaped');
// the nature's own events open only for that nature
const bents = G.EVENTS.filter(e => /^bent_/.test(e.id)); ok(bents.length === 12, 'bent events ' + bents.length);
for (const e of bents) {
  ok(e.th.title && e.en.title && !THAI.test(e.en.title + e.en.desc + e.choices.map(x => x.en + x.resEn).join('')), 'en ' + e.id);
  ok(e.choices.every(x => x.th && x.resTh && x.fx), 'choices ' + e.id);
}
c.ageM = 40; const sweetOpen = bents.filter(e => e.id.startsWith('bent_sweet') && G.evEligible(c, e)).length;
const braveOpen = bents.filter(e => e.id.startsWith('bent_brave') && G.evEligible(c, e)).length;
ok(sweetOpen >= 1 && braveOpen === 0, 'eligibility sweet ' + sweetOpen + ' brave ' + braveOpen);
// life paths: solo humans never get the partner event; distribution looks right
c.ownerPath = 'solo'; c.companions.partner = false; ok(!G.evEligible(c, ev), 'solo: no partner');
c.ownerPath = 'family'; ok(G.pathOk(c, 'baby') && G.pathOk(c, 'partner'), 'family ok');
c.ownerPath = undefined; ok(G.pathOk(c, 'baby'), 'old saves: no gate');
let n = { solo: 0, couple: 0, family: 0 }; for (let i = 0; i < 4000; i++) n[G.rollOwnerPath({ ownerAge0: 30 })]++;
ok(n.solo > 1100 && n.solo < 1600 && n.family > 1200 && n.family < 1600, 'path mix ' + JSON.stringify(n));
// English HUD
st.lang = 'en'; ok(!THAI.test(G.bentPill(c)), 'en pill ' + G.bentPill(c));
console.log(fails ? 'BENT CHECKS FAILED ' + fails : 'BENT CHECKS PASSED');
process.exit(fails ? 1 : 0);
