// Stamps real-city.html with a hash of the city's modules and data, so that a browser never mixes a cached old part with a new one (as stamp-town2.cjs does for the toy town).
// Run this after editing anything under assets/real-city, or the few modules it shares with the toy town. The logic test fails if the stamp is stale.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.join(__dirname, '..'), page = path.join(root, 'real-city.html'), shared = ['sun.mjs', 'places.mjs', 'eye.mjs', 'clip.mjs'];
const mods = [...fs.readdirSync(path.join(root, 'assets/real-city')).filter(f => f.endsWith('.mjs')).sort().map(f => 'assets/real-city/' + f), ...shared.map(f => 'assets/town2/' + f)], data = fs.readdirSync(path.join(root, 'assets/real-city'), {withFileTypes: true}).filter(d => d.isDirectory()).map(d => d.name).sort().flatMap(p => fs.readdirSync(path.join(root, 'assets/real-city', p)).sort().map(f => `assets/real-city/${p}/${f}`));
const hash = () => { const h = crypto.createHash('sha1'); for (const f of [...mods, ...data]) { h.update(f); h.update(fs.readFileSync(path.join(root, f))); } return h.digest('hex').slice(0, 10); };
function stamp() {
  const v = hash(), map = mods.filter(f => !f.endsWith('real-city/main.mjs')).map(f => `  "./${f}":"./${f}?v=${v}"`).join(',\n'); let html = fs.readFileSync(page, 'utf8');
  html = html.replace(/<script type="importmap"[^>]*>[\s\S]*?<\/script>/, `<script type="importmap" data-stamp="${v}">\n{"imports":{\n  "three":"https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js",\n  "three/addons/":"https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/",\n${map}\n}}\n</script>`).replace(/main\.mjs\?v=[^']*'/, `main.mjs?v=${v}'`);
  fs.writeFileSync(page, html); return v;
}
if (require.main === module) console.log('stamped real-city.html with', stamp());
module.exports = {hash, stamp};
