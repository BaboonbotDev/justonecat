const { makeEnv } = require('./harness');
const E = makeEnv({}); E.flush(); const $ = id => E.document.getElementById(id);
$('btnNewLife').click(); $('btnBorn').click();
const st = E.document.querySelector('#scrBirth .stack');
console.log('stack found', !!st);
console.log('children', st.children && st.children.length);
E.flush(); console.log('flushed ok');
