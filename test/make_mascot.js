// Renders the game's own sitting orange tabby (frame 0) for the logo mascot; build/make_mascot.py adds the little world.
const { makeEnv } = require('./harness'); const R = require('./raster.js');
const E = makeEnv({ raster: true }); E.flush(); const G = E.G;
const k = G.COATS.find(x => x.id === 'dsh_orange') || G.COATS[0];
const s = G.gfx.getSprite(k, 'sit', 0, false, false);
R.savePNG(s, process.argv[2] || '/tmp/cat_sit.png', 1);
console.log('sprite', s.width, s.height);
