# ERODE: notes for working on it

A single-player extraction shooter in third person. You are a brute robot, the only machine left who cannot hear the song that
took all the others. You go up from the Hollow into a valley run by machines, find what you can carry, and leave whenever you like.
Three.js, everything made in code: models, textures, animation, sound. No other assets.

It ships three ways from the same source:
- `index.html`: one file, Three.js from a CDN. Also what `update/` hands to installed games.
- `desktop/`: an Electron program for Linux (Steam Deck) and Windows, which fetches new versions of the game by itself.
- `web/`: the browser version with everything inside it.

## What the owner wants (keep to this)

- The hero is a **brute robot**: worn metal, big chest, small waist. Not stone.
- **Desktop only. A controller must be able to do everything**, in every menu, and prompts show the buttons of what is in use.
  It is tested on a Steam Deck (1280 × 800), and must look at least as good on a bigger screen.
- **No time limit, no health bar, no game over at zero.** Parts of him wear out instead. The longer a trip, the more dangerous.
- **Scrap and better parts are found in the world, never dropped by enemies.** Scrap mends at home (`mend`, `FIX` percent a piece); a part found makes one of his better for good (`S.lv`, up to `LVN`); tape
  holds until something hits it, over trips too (`S.tapes`), and a taped part breaks in fewer blows than a whole one (`hit` in `02_subs`). `tests/rules.js` guards all of it.
- **Time to look around.** The first minutes are quiet, and he should not be swarmed at the first place he searches. The danger still grows with the length of a trip.
- The world is a **desolate wasteland**. Green is rare: dark, mossy, a glimpse of hope, never bright and never everywhere.
- Every new thing gets its place in the **story** (`11_play.js` holds most of the words). Keep the lore in step.
- Bigger ideas are proposed first and built once picked. Bug fixes, just do.
- Words on screen are short and plain, in the voice of the game.

## Working on it

    bash build.sh                      # src/ -> index.html, with a syntax check
    bash tests/all.sh                  # every check, about fifteen minutes; needs Playwright with Chromium
    node tests/play.js ash,rail,foundry 12 3   # somebody plays, not very well: how a trip goes minute by minute. PG=<page> plays another version. Run it after any change to fights, speed or loot
    node tests/pop.js <folder> 170     # how much of the picture jumps while he runs, and pictures of the worst jumps
    node tests/start.js <folder>       # does what is in that folder start, for real
    bash web/build.sh <out>            # the browser version
    bash desktop/build.sh <out>        # both desktop versions; fetches Electron into <out> the first time (280 MB)
    xvfb-run -a node tests/el.js <out>/out/ERODE-linux <new folder>      # the real program; also elt, el3, el4
    ERODE_APP=<out>/out/ERODE-linux xvfb-run -a node tests/upt.js        # the updater against a stand-in server
    xvfb-run -a node tests/real.js <out>/out/ERODE-linux pause           # a real update; also start, broken
    xvfb-run -a node tests/live.js <out>/out/ERODE-linux same            # the real program and the real address; also fetch
    xvfb-run -a node tests/carry.js <out>/out/ERODE-linux                # a new download in the place of an old one: is everything kept
    bash tests/startfile.sh <out>/out/ERODE-linux                        # ERODE.sh, as an ordinary person on four kinds of computer
    WINE=<wine 11> xvfb-run -a node tests/win.js <out>/out/ERODE-windows # the Windows program, under Wine; also real
    node tests/send.js                 # rehearsal of tools/send.sh

- All of `src/` is **joined in file name order into one module**. Names are shared by every file: a new global must be new
  everywhere, and a `const` has to come before code that uses it while loading. Functions can be used from anywhere.
- `rnd` is the seeded dice that place the world: using it somewhere new moves everything after it. Use `mr()` for anything else.
- Textures and sounds are worked out by helpers (`01b_hands.js`): code between `/*<W*/` and `/*W>*/` runs there too, in the same
  order, so it can only use what is inside those marks.
- Saves are `localStorage` keys that start with `erode.`, through `store.get` and `store.set`. Old saves must keep working.
- Sizes on screen: `--z` (words and menus) and `--y` (marks, never under 1) follow the size of the window; `uiZ`, `uiY` in code.
- **The map** is a hologram his eye throws on the ground (the owner's idea, after the map in The Division's first demo), not a page. It shows
  only land he has walked (`knownMap`, 8 m squares, kept as `erode.known`); relays he silences unveil what they watched. A new place needs
  nothing: its small copy is made from the real building (`shrunk`). `mapD` must stay the same sums as the shaders in `11t`. While it is
  open the world runs at 4 %, and a blow or a grab ends it. `tests/holo.js` guards it (`keys`, `more`, `pad`, `known`, `spots`).
- **How it looks is made on the graphics chip.** `04d_air` changes the shaders of every built-in material once: haze, the far shadows, how much sky is over a spot. `04e_land`
  bakes the ground's layers and `04f_works` those of walls, floors, metal and bark, into texture arrays while loading (`TEX=256` in a test makes them small and quick).
  A copy of such a material is made with `metal(kind, colour)` or `kin(m)`: `clone()` forgets the shader.
- **Few triangles for the same picture.** Stone comes in three finenesses (`lod`, `FINE()`), what stands inside a building is only drawn from near (`Site.done`, `userData.inside`),
  nobody sees them change places, because a stone turns into its simple twin with the distance before it is swapped (`meet`, `AIR.mo`), and small things grow out of the ground (`GROWS`, `AIR.gr`). Things in rows are split into squares (`makeCells`), and big things far off are swapped for simple ones (`farOff`). `node tests/tri.js` counts them.
- **Picture quality** (`GFX` in `01_core`): Automatic is for the Deck and watches the frame rate. Ultra and "Can it run ERODE?" are for strong computers; their finer textures, stone and
  soft shadows come at the next start. If a start with them does not get as far as the title, or the graphics chip gives up, the game goes back to High by itself (`erode.trying`, `tooMuch`).
- The maps in `07c_light` are drawn from above and from the sun when he has walked some way. The one from above runs from south to north: `z` is turned round when it is read.
- **Day and night** (`04da_clock`, asked for by the owner, who wants the day to be long): a trip starts in the afternoon, 45 minutes later the sun is down, the night is 20.
  Everything follows from `G.t`, the seconds he has been out, so a kept trip needs nothing more. `DAY` holds the lengths, `SKYS` in `06a_sky` the colours for each height of the sun,
  `LITE` how bright it is for things that are not lit by the lamps of three.js (water, smoke, ash). A shader of its own that draws something in the open has to be multiplied by it.
- **Rain** (`07d_rain`) only comes at the end of a storm, or when a Warden falls. `AIR.wt` tells every material how wet it is. The bow stands opposite the light, only while
  the sun shines into the rain, and stays by day once four Wardens are down.
- **His lamp** (`09c_lamp`; `L`, or hold D-pad up) is a light in the shared shader (`airLamp` in `04d_air`), not one of three.js, so it costs nothing while it is off. Shaders of their
  own take `LAMPG` and `LAMPU`. In the dark machines see half as far (`seenFar`), a lamp from further than by day, and hear better (`heardFar`).
- **The Hollow** (`11bb_cave` … `11cf_left`) is one carved cave: `caveD(x, y, z)` says how far the rock is (more than 0: open air), a helper makes the walls from it, and `homeY` is its floor. It lies at
  x, z = 3000, 3000 (`HX`, `HZ`). At home `AIR.sd.w` is -1 and the light comes from a small grid (`11cb_glow`). Forty-one sleepers are made in `01d_folk`, stood up in `11ba_sleep`; their names and memories are `HERLIST`.
- **The rail cart** took the place of the lift. `LINES` in `11cc_rails` holds the lines (which way they leave the hall, how they bend and climb, what they pass), `PORT` in `06b_world` the tracks in the valley, and
  `11ce_portal` builds the mouths. A new place needs one entry in `LINES`, one in `DROPS` and one in the `PORT` tables. The ride (`11cd_ride`) runs in a mode of its own, `G.mode === 'ride'`, where the world waits:
  `hop`, `turn`, `roll`, `out`, `off` on the way there; `hop`, `away`, then `in`, `off` on the way home. `RIDE.on` is true until he stands on his own feet again, and `rideOff()` ends it from anywhere.
  `tests/ride.js` guards it (`keys`, `pad`, `skip`, `trip`, `home`), `tests/before.js` that a save and a kept trip from version 6 go on (`OLD=89de7fc` for version 7).
- `window.ERODE` hands the insides to the tests. `NODRAW=1` runs a test without drawing, which is many times faster.
- **What he stands on is what is drawn.** `groundY` gives the ground as the chunks draw it (flat pieces 2.67 m wide); `rawY` is the finer sum behind it, only for
  corners, far views and what is too steep. Loose stone is solid in its real shape (`addStone`), low stones and floors are stood on (`floorY`, `q.flat`).
  Anything new he could walk on or into needs one of these. `tests/stand.js` guards it (`valley`, `stones`, `places`, `walk`).
- Lines are long, so a `//` in the middle of one silently swallows the rest: `build.sh` refuses code after such a comment. Use `/* */`.
- A captured mouse makes the headless browser flood itself with mouse moves, so `tests/shot.js` only pretends to capture it. At the lake every step also draws the mirror: skip
  ahead in time somewhere else, or a picture takes minutes.
- Look at pictures of what you changed, at Deck size and at 3840 × 2160: `tests/pair.js` draws the same view at both.
- `tools/look/` keeps the game running and takes pictures from any place in it in a second or two; its README says how.

## Things that cost time to find out

- Files are joined in C order: `11_play` < `11b…` < `11ba_` < `11bb_` < `11c_` < `11ca_` … `11cf_` < `11d_`. Search for a new global name over all of `src/` first.
- Anything that moves needs a material that does not read its place in the world: `ironMat`, `armorMat`, or `worked()` without `alt` and without `dusty`. Otherwise its rust swims.
- `NODRAW=1` answers helpers with empty meshes: the game must cope, and nothing solid may depend on a helper's result.
- Ground under a roof needs `rd = (1, 0, 0, 1)`: then it is trodden earth and gravel, without sand. Local x is to the left when looking along z.
- A collider with `hc = .01` is not seen by the camera; 0 counts as not set.
- Inside `makeChunk` the name `P` is a list of points, not the player: ask `chunkD` how far off he is.
- A hurt eye may dim, blur and narrow the picture. It must not shift lines of it or flicker: the owner took that for a fault of the screen.
- A page opened as a file (`file://`) finds its `localStorage` empty about one time in five when it is loaded again. By an address, and in the real program, never. So the checks open the game by an address (`tests/shot.js`).
- More than three games at once do not start in time on four processors: those failures are not the game's.

## Still open with the owner

- How many frames a second at Cinder Row, by day and at night with the lamp on? Asked with version 6.
- Whether to let people choose the hour when they leave, at the cart. Don't build it without a yes.
- New maps at the end of the fourth tunnel, the owner's own idea: propose what the first one could be before building it.
- There is an old copy of the game as an artifact in the owner's Claude account. Only bring it up to date when they say they are done testing.
- OpenGame: a browser build exists (`web/build.sh`) and passed its checker. Nothing is uploaded there without asking.

## Sending a new version to installed games

1. Raise `VERSION` in `src/00_version.js` and add a few plain lines about what is new to `NEWS`.
2. Build, run the checks, commit.
3. `ERODE_APP=<out>/out/ERODE-linux bash tools/send.sh`, with a program that has an **older** game inside (build it from a clone at `59c770f`, the download people have): with the new one
   inside there is nothing to fetch and it says no. It refuses anything that is not committed, not newer, or does not start, in a browser and in the real program;
   then it puts the files in `update/` on `main`, and checks that a game can really fetch them.

While it loads, the game has to say something at least every 45 seconds (`breathe`, `stillAt`), or the program takes it for broken and goes back a version. Version 4 made
that mistake: in software, its textures took longer than that without a word. Anything new that takes long at the start calls `stillAt()` in between.

Installed games look at `update/latest.json` each time they start, fetch what changed, check every file's fingerprint, and go back to
the version before if a new one does not start twice. Only the game is replaced, never the program around it. A version that needs a
newer program (`main.js`, `preload.js`, `update.js`) raises `SHELL` in both `src/00_version.js` and `desktop/update.js`: people then
have to download the whole thing once more, so avoid it. The download people have is the program of commit `59c770f` with version 1 of the
game inside, so the first start fetches the newest: a screen that stays on version 1 means that updates do not arrive there.

The game says so itself (`12d_update.js`, asked for by the owner): a panel over the title after an update (`upFresh`, `upTold`), once, also for a download that fetched the newest before anybody played; and a question,
start it now or later, when one arrives while the title is up. While he is out it is one line and a button on the pause screen. `tests/up4.js` guards it. One found while the game opens is started without asking: that is the program's doing, not the game's.

The program asks in two ways (`ways` in `desktop/main.js`): Node's first on Linux, Chromium's first elsewhere, because too old a copy of a
system library on Linux ends the whole program at Chromium's first secure connection. What it did is in `erode.log`, next to the saves.

This repository can be read by anyone. Nothing private goes in it: no names, addresses, keys or passwords.

## Where things are

| | |
|---|---|
| `00`–`03` | version, loading, maths, settings, the subsystems that replace health, sound |
| `04`–`05` | renderer, textures, geometry helpers, all the models, animation |
| `04d`, `04e`, `04f` | light and air in every material; the ground's layers; walls, floors, metal, bark |
| `04da`, `07d`, `09c` | the clock; rain; his lamp and what the hour says |
| `06` | sky, ground, places, what grows, the five far places |
| `06ab`, `06ac`, `06da` | cliffs and stones; cars; the small things people left in the rooms |
| `07c` | what the light reads: the wide shadow, the shadow of the land, what is overhead |
| `07`–`08` | particles, automatic resolution, the picture after it is drawn (glow, grade, sharpening) |
| `09`–`10` | the player, aiming, the common machines, warnings before an attack |
| `11` | what can be found and carried, the big machines, Tally, saved trips, the load screen, shelves |
| `01d`, `11ba` | the people asleep, and their pods |
| `11bb`–`11cf` | the cave and its light, the cart, the rails, what a line passes, the ride, the tunnel mouths, what people left at home |
| `11s`, `11t`, `11u` | the map: what he has seen, the picture made of light, how it is thrown and used |
| `12` | HUD, controllers, full screen, new versions |
| `13` | input, the flow of a run, the main loop |
