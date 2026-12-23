/* node tools/manifest.js <folder with the game's files> [commit]  ->  version.json in that folder: the number of this version, what is new, and what it is made of. */
const fs = require('fs'), path = require('path'), { sound, sha } = require('../desktop/update.js'), dir = path.resolve(process.argv[2]), at = process.argv[3];
const { VERSION, SHELL, NEWS } = new Function(fs.readFileSync(path.join(__dirname, '../src/00_version.js'), 'utf8') + '; return { VERSION, SHELL, NEWS };')();
const walk = (d, b = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name), b + e.name + '/') : [b + e.name]), files = {};
for (const k of walk(dir).filter(k => !['version.json', 'latest.json'].includes(k)).sort()) { const b = fs.readFileSync(path.join(dir, k)); files[k] = { bytes: b.length, sha256: sha(b) }; }
const m = { v: 1, n: VERSION, shell: SHELL, notes: NEWS[VERSION] || [], ...(at ? { at } : {}), files }; if (!sound(m) || !m.notes.length) { console.error('This would not be accepted. Look at src/00_version.js and the files in ' + dir); process.exit(1); }
fs.writeFileSync(path.join(dir, at ? 'latest.json' : 'version.json'), JSON.stringify(m, null, 1)); console.log(`version ${m.n}, ${Object.keys(files).length} files, ${Object.values(files).reduce((a, f) => a + f.bytes, 0)} bytes`);
