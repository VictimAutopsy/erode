/* The number of the version being worked on, so that no check has to know it; and the stand-in desktop program (up_init.js) filled in with it. */
const fs = require('fs'), path = require('path'), V = +/const VERSION = (\d+)/.exec(fs.readFileSync(path.join(__dirname, '../src/00_version.js'), 'utf8'))[1];
module.exports = { V, init: s => fs.readFileSync(path.join(__dirname, 'up_init.js'), 'utf8').replaceAll('__STATE__', s).replaceAll('__NOW__', V).replaceAll('__NEXT__', V + 1) };
