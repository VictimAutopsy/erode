# ERODE: where the work stands, and how to go on

Written on 23 December 2026 for whoever goes on with it. Read `CLAUDE.md` in the root as well: it holds the rules that always count. Delete this folder
once version 7 is out.

## In short

- **Out there: version 6** (day and night, rain, his lamp). Installed games read only `update/`, so nothing below reaches them until it is sent.
- **Being built: version 7.** Home, the Hollow, as a real place with people in it instead of a bland square room; and a rail cart, like the one in the Metro
  games, that takes him to each part of the valley in place of the lift.
- **The source builds, but does not start yet.** It stops with `PORT is not defined`: `src/11ce_portal.js` has not been written (step 1 below). `index.html` in
  the root is on purpose the last build that starts (commit `43e070b`: the new Hollow, still with the lift, its tunnels empty grey holes).
- **When it is finished and checked, send it out as version 7.** The owner has already asked for that. Not before: half of it must not go out.

The cart, the hall with the turntable (pictures from the last build in which the ride was only a stand-in), and the Hollow with its people:

![The cart from two sides, from the side and from his place on it](cart.jpg)
![The hall: turntable, tunnels, route board](hall.jpg)
![The Hollow: pod 41 in the daylight, the ring of pods, four of the sleepers](hollow.jpg)

## What the owner asked for

1. "I think the home area needs work. It's very square and bland. The trapped Humans could look better as well." (The trapped humans are the 41 sleepers in the pods.)
2. "I think one part of the starting area should be a minecart for transportation and that is how you travel to the different areas of the map when you are first
   shooting as well as travel to different maps later on down the development line." and: "Almost like the one used in the Metro games".
3. "After you are done with this push the update."

What they were told about the cart, and did not object to: it takes the place of the lift. At home it stands on a turntable in the entrance hall, with a tunnel for
each area: pick a line, the table swings round, and you ride into the dark with the headlamp on. In the valley you roll out of a tunnel mouth; the cart waits there,
and you can ride it home again. One more tunnel is there from the start, blocked, for the next map. All of it goes out together as version 7.

Anything the owner reports from testing goes before everything here. For a quick fix to the version people have, start from commit `3848099` ("Version 6 is out").

## What is done

| File | What it is | State |
|---|---|---|
| `01c_shape`, `01d_folk`, `11ba_sleep` | thirteen kinds of people, modelled from sums; pods, water, glass, their light | done; Ilse's hair is wrong (below) |
| `11bb_cave` | the shape of the cave: outline, rock, dome with the air shaft, steps, ribs, floor | done |
| `11c_hollow` | puts it together: pods, gallery, reactor, bench, memory; `HERLIST` holds a name and a memory for each sleeper | list not used yet |
| `11cb_glow` | the light at home: a grid baked at the start, and the beam of daylight on pod 41 | done |
| `11ca_cart` | the cart, made out of the old lift | done, looks very good |
| `11cc_rails` | `LINES` (three lines and the blocked fourth), their tunnels, everything in rows in them, turntable, mouths, signs, route board | done; small fixes below |
| `11cd_ride` | the ride: hop on, turn, drive, brake, back up, look round, skip, get off; camera, pose, headlamp, tunnel lamps, sounds | written, **never run** |
| `13_main`, `12b_pad`, `09_player`, `09c_lamp`, `03_audio`, `12c_screen`, `11j_trip` | the ride hooked into keys, controller, pause, his feet, his lamp, sound and kept trips | written, **never run** |
| `11ce_portal` | the tunnel mouths in the valley, rolling out, riding home | **missing** |

`archStones`, `plateLamp` and `boomAt` were taken out of `buildMouth` (`11cc`) at the very end, so that the mouths in the valley can use them too. Not looked at since.

No test has been run on any of this yet.

## Next, in this order

### 1. Make it start, and drive the first line

- [ ] Write `src/11ce_portal.js`. Other files already use these names from it:
  - `PORT`: the places, by drop (`window.ERODE` in `13_main` hands it to the tests)
  - `portPlace(k, s)`: puts the cart at `s` metres on the track of that drop
  - `portStep(k)` → `[x, y, z, P.yaw, cam.yaw]`: where he stands when he gets off. A trip kept in the middle of a ride also uses it (`tripSave`)
  - `portOut(k)`: runs inside the white fade at the end of the tunnel: `rideEnd(); goOut(k, true); rideStart('out', …)`
  - `stepPort(dt)`: every frame in the valley: boom and lamp
  - `watchCam()` → `{ x, y, z, yaw, pitch, roll, fov }`: the view while he rides home into the tunnel
  - `rideHome()`: what "Ride home" at the cart does
- [ ] In `11_play.js` split `deploy(k)`: `goOut(k, byRail)` is what it does now, without the words when he comes by rail; `goneOut(k)` is the words (`hint(14)`, `say`, the first
  time's `tell`, plus a line that the cart waits where he left it and takes him home too). `deploy(k) = fade(() => { goOut(k); … })` must keep working: most tests start with it.
- [ ] `rideOff()`: ends a ride at once and tidily. The restart button calls it already; `clearRun` and `toHollow` should too.
- [ ] In `11cd_ride.js` replace the state `'gone'` by a flag `R.gone` (a fade is running): the cart keeps rolling and he keeps his pose while the picture fades. Reset
  `home, told, rev, acc, press, bellT, skip, gone, v0` in `rideStart`.
- [ ] The panel: `PANEL.lift` becomes the cart (title, words), its `go` buttons call `rideOut(k)`. Having a line in mind (hover or focus) sets `RAIL.pick`, which lights its bulb on
  the board and turns its boom's lamp amber; closing the panel sets it to -1.
- [ ] Every "lift" that means going out: `11_play.js` ("The shelves by the lift", "Take the lift", `openLoad(null, 'lift')`), `11q_loadui.js` (`from`), `11r_shelves.js` line 1,
  `11u_map.js` ("The lift can come up here"), `tests/ldtest.js` 61, `tests/holo.js` 68. Leave alone: the Borehole's own lift, the sound and the animation called `lift`, `Stalker.lift()`.
- [ ] Build, start, drive line 1, look at pictures of every part of it: hop, turn, roll, bends, the end, rolling out. Commit.

### 2. The tunnel mouths in the valley

At a drop: `d = DROPS[k]`, `u = d / |d|` points out to the storm, `p = (u.z, -u.x)`. He starts at `d` facing the middle of the valley, so along `p` is to his right.
Places are (u, p) in metres from `d`; heights of the ground around are in `ground.txt`.

| Drop | dark end | mouth | cart at rest | track bed |
|---|---|---|---|---|
| ash | 22, -4.4 | 12.5, -3.4 | 0.3, -2.7 | 3.5 at the mouth, 3.1 at rest |
| rail | 21, 5.5 | 12, 4.2 | 0.3, 2.7 | -3.3 at the mouth, -1.9 at rest |
| foundry | 21.5, -3 | 12, -3 | 0.3, -2.9 | 2.1 at the mouth, 1.45 at rest |

- At ash and rail the cliff's foot is about 24 m out, so a gallery 9.5 m long fits in front of it and the ground need not be cut. The foundry has no cliff within 45 m: the rock round
  its gallery is a small hill of its own, 18 to 24 columns (`colGeo`, `addStone`). The same heap of columns and boulders round the other two makes them part of the cliff.
- **He gets off exactly at `DROPS[k]`** and faces the valley, as now: tests and kept trips count on it. The cart stands beside him, nose to the middle, a buffer stop in front of it.
- Track: a soft curve, sampled every half metre into the same table as `railPath`, so that `railAt` and `cartPlace(i, s, T, 0, 0, 0)` work. `s = 0` at the dark end, about 21.5 m to the rest.
- **Level the ground instead of building a bank**: in `rawY` (`06b_world`) pull the height to that of the bed within 2.2 m of the track and let go of it at 4.5 m. Then feet, camera, map and
  the drawn ground are right by themselves. For that the path and its heights must be known before `rawY` is first called: next to `DROPS`, or in a new file `06aa_…`. Heights are written down, not read from `groundY`.
- What it is made of: front wall with parapet, `archStones`, `lineSign(L)` with `plateLamp`, `boomAt`, two wing walls that slope down, a concrete barrel that gets darker inward, a black unlit
  disc at its end that is only seen from outside (the camera starts behind it), sleepers, rails, small stones, buffer stop, one lamp. Own dice (`r0 = rnd; rnd = mulberry(n); … rnd = r0`), `farOff` for distance.
- Collisions: `q.solid` only does boxes along the axes, and these are turned. Use circles (`addCol`) along the walls, and a row with `hc = 0` across the mouth so that nobody walks in.
- Keep clear: a test like `portNear(x, z, m)` in `makeChunk` for cliff stones, rocks, trees, wall columns and fallen debris, **after** the dice are thrown, so that nothing else moves. Giants: `navInit` must refuse cells within about 14 m.
- Rolling out: start about 6.4 m from the dark end at 9 m/s; `stepRide` ('out', `R.v0`) brakes it to the rest.
- The cart stands only at the mouth he came out of (`G.region`), after `tripLoad` too.
- "Ride home": `addThing({ kind: 'cart', label: 'Ride home', dur: 1.6, use: rideHome })` in `siteThings()`, so that kept trips have it as well, with some noise. He hops on, the cart backs into the
  tunnel (state 'away'), `watchCam` looks at it from 5.5 m in front, 1.6 m aside, 2.2 m up, its headlamp shining back; the cart is hidden once it is behind the black disc; then `finish('cart')`.
- `finish('cart')`: "You rode the cart home with …", `G.byCart = true`; the camera stays. The report's button then calls `rideIn(region)`: he rolls into the hall, tail first (`13_main` does this already).
- Marks for the cart on the small map (`drawMap`) and the hologram (`mapList` in `11u_map`).

### 3. The rest of the ride

- [ ] `RAIL.rock` into layer 5 (`layers.enable(5)`), or the headlamp shines through the rock in bends (`lampShade`, `castMap` in `07c_light`).
- [ ] The tunnel's ends: a black disc where the shown stretch ends, a very bright one (about 9, 8.2, 6.8, no fog) at the end of the line. Concrete collars where the lined parts begin and end.
- [ ] While riding, hide map, bars, cross and body diagram, as `body.home` does. Turning at the edge of the screen without a captured mouse → `rideLook`.
- [ ] Hops about 1.35 m high (on) and 1.3 m (off), so that he clears the motor and the rail.
- [ ] One sight on each line, still to be furnished: line 1 "Open sky" (`hole`: ash falling through a broken roof in a pale beam, a little real green), line 2 "Halt 5" (`halt`: a platform on the left,
  rows of suitcases, a dark train, a stopped clock), line 3 "Slag gallery" (`melt`: pipes and the glow of molten metal).
- [ ] Words on the first rides and at the sights (story, below).
- [ ] Tune from pictures and by driving: speed, springs, lamps coming on ahead and going out behind, brightness.

### 4. The rest of the Hollow

- [ ] Take the hall's pictures again with him standing in it (`E.P.z = 3000 + 14; run(1)`): only then does the lamp over the table burn. Judge the brightness; the floor near the tunnels looked nearly black.
- [ ] Route board and signs: rust covers the numbers and part of the handwriting. Less wear or another seed, larger handwriting. The far end of the tunnels is lighter and bluer than the rest.
- [ ] Ilse's hair (person 12) stands up like a fountain. The ground inside the kerb round pod 41 is nearly black. The reactor tints too much of the dome orange. No soft shadow under the cart yet.
- [ ] A garden in the light round pod 41: wire flowers, one real seedling, a little more real green with each fallen Warden (`S.wardens.length`).
- [ ] "Look at …" for the lower pods, with the names and memories of `HERLIST`. Five scratches the size of his fingers on the glass of pod 41.
- [ ] Things people left: forty pairs of shoes sorted by size, chalk hopscotch, a swing, drawings by children, small furniture, drips; tally marks (`tally(w, h)` is written, not placed) on the hall wall.
- [ ] Lamps for bench and memory, sounds that fit, `titleCam` so that the beam and pod 41 are behind him. The endings (`S.woke` 1 and 2, `S.power`, `S.sleepers`) must still look right.
- [ ] Load screen and map opened at home, and the Low setting, have not been looked at with the new cave.

### 5. Checks

- [ ] `bash tests/all.sh` (38 checks). Several stand in the Hollow and may need new places: `books, day, holo, ldtest, same, one, carry`.
- [ ] New ones: the ride by keyboard and by controller; pause and skip in every part of it; home by cart; a trip kept in the middle of a ride; every station at home reachable; camera in every corner; his feet on the floor.
- [ ] A save from version 6, and a trip kept by version 6, must go on working.
- [ ] Cost. The old Hollow took 177 draw calls and 452k triangles; the valley takes about 760 and 2.9 million on the Deck's setting. Up to about 1.5 million at home is safe. Compare loading times too.
- [ ] While loading, the game must say something at least every 45 seconds (`stillAt`).
- [ ] Pictures at 1280 × 800 and 3840 × 2160 with `TEX=1024`.
- [ ] `CLAUDE.md`: the new files, the cart, how to add a line (one entry in `LINES`, one place in the valley).

### 6. Send version 7

Raise `VERSION` and write `NEWS[7]` in `src/00_version.js` (short, plain lines), build, commit, then `tools/send.sh` as `CLAUDE.md` says. Leave `SHELL` at 1 and don't touch
`desktop/main.js`, `preload.js` or `update.js`: the owner must not have to download the whole game again. `ERODE_APP` needs a desktop build first (`bash desktop/build.sh <out>`; it fetches
Electron, 280 MB). Afterwards `tests/live.js … fetch` shows that a game really gets it. Then send the owner a few pictures and a short, plain message.

## The story, to keep in step

What is told already: forty-one people sleep here. He carried them down one at a time ("The stairs were made for people"). Ilse Maren is in pod 41; she taught the machines to sing. "There was one pod
left and one person left. She did not want it. I am very strong. I am still not sorry." The labels are in her handwriting. The children knew him: "07 IS IT", "GOOD NIGHT 07".

New, not in the game yet:
- People dug for coal here; later others laid a railway through the old galleries. The cart is made of the old lift. Its plate says "LIFT 2, MAX. 8 PERSONS". "Eight. You have never had to count."
- "Put your hand on the rail. If it hums, wait." "The lamps come on ahead of you." (He wired them to the rails.) Two small benches: "Nobody has sat there yet."
- The fourth tunnel's plate is turned round: "not yet". The cart finds its own way back when he comes home another way.
- To the machines the cart has no voice, so it is not there. "The rails hum a little. To them that is weather."
- The shoes: "… Hers are still on." The air shaft: "There are mirrors in the old air shaft. Somebody set them one by one, until the sun reached the floor."

## Looking at it

`tools/look/` keeps the game running in a headless browser and takes pictures of any place in it, the Hollow, the cart, the drops and the sleepers included.
How is in `tools/look/README.md`.

## Things that cost time to find out

- Files are joined in C order: `11_play` < `11b…` < `11ba_` < `11bb_` < `11c_` < `11ca_` … `11ce_` < `11d_`. Search for a new global name over all of `src/` first; taken, among others: `_r1 _ra _rb _ka … _ke _v1 _v2 ibeam NAMES laid bulbs hop seat ding`.
- `bash build.sh` writes `index.html` before it checks the syntax.
- Anything that moves needs a material that does not read its place in the world: `ironMat`, `armorMat`, or `worked()` without `alt` and without `dusty` (`cartWood`, `cartCloth`, `tieMat`). Otherwise its rust swims.
- At home `AIR.sd.w` is -1, and the small texture that holds the map from above in the valley holds the grid of light instead (`11cb`). `airVol` (`04d`) covers z -31 to 43 of it and fades to a constant beyond.
- `NODRAW=1` answers helpers with empty meshes: the game must cope, and nothing solid may depend on a helper's result.
- Ground under a roof needs `rd = (1, 0, 0, 1)`: then it is trodden earth and gravel, without sand.
- Local x is to the left when looking along z. `spun(x, z, a, lx, lz)` turns a place. The Hollow lies at x, z = 3000, 3000.
- `deploy`, `tripLoad`, `toHollow` and `rideIn` all set where he is; `RIDE.on` is true from the hop until he stands on his own feet again.
- The Windows program needs Wine 11 to be tested (Ubuntu's Wine 9 fails); it came from the Nix cache, package `wine-wow64-11.0`.

## Still open with the owner

- How many frames a second at Cinder Row, by day and at night with the lamp on ("Show frame rate" on the pause screen)? Asked with version 6, not answered yet.
- Whether to let people choose the hour when they leave (afternoon, evening, night), now at the cart. Asked, not answered. Don't build it without a yes.
- There is an old copy of the game as an artifact in the owner's Claude account. Only bring it up to date when they say they are done testing.
- OpenGame: a browser build exists (`web/build.sh`) and passed its checker (`@opengamehq/cli`, `check game`). Nothing is uploaded there without asking.

Later, once the cart is in: new maps at the end of the fourth tunnel. That is the owner's own idea ("travel to different maps later on"); propose what the first one could be before building it.
