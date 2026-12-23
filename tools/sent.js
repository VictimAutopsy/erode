/* node tools/sent.js <number> : looks for a new version just as an installed game does, fetches it into an empty folder, and checks that it is that one and whole. */
const fs = require('fs'), os = require('os'), path = require('path'), updater = require('../desktop/update.js'), want = +process.argv[2], tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'erode-sent-')), nap = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const source = JSON.parse(fs.readFileSync(path.join(__dirname, '../desktop/source.json'), 'utf8')); let last = ''; fs.mkdirSync(tmp + '/game');
  for (let i = 0; i < 10; i++) { // what GitHub shows can be a few minutes behind
    const u = updater({ game: tmp + '/game', dir: tmp + '/versions', source, fetch, log: m => { last = m; } }), r = await u.look(), w = u.waiting(); if (r === 'ready' && w.n === want) { console.log(`Yes: version ${w.n}, whole. "${w.notes.join('" "')}"`); fs.rmSync(tmp, { recursive: true }); return; }
    if (r === 'ready' || r === 'shell') last = 'it found version ' + w.n; console.log('not yet: ' + r + ' ' + last); await nap(30000);
  } fs.rmSync(tmp, { recursive: true }); process.exit(1);
})();
