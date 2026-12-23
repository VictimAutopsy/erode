# Looking at the game

These keep the game running in a headless browser and take pictures of any place in it. Everything they make goes to `out/` here, which git ignores.
They need Playwright with Chromium, and Python with Pillow for the sheets.

    cd tools/look
    HOLLOW=1 ./up.sh 9601                    # start the current build at home (without HOLLOW=1: in Ash Canyon); needs index.html built
    ./hh.sh 9601 a1 hall mouths board m1     # the Hollow from fixed places, on one sheet: out/a1.jpg. The names are in hh.sh
    ./hv.sh a1 nave pod41 ringL reactor      # both in one: start, go home, take these pictures (about 70 seconds)
    ./ct.sh 9601 c1                          # the cart from six sides; first: node l.js 9601 "_c|window.CT=X('CART.rig')"
    ./drops.sh 9601 d1                       # the three places where he comes out
    node l.js 9601 "p1|go(100,40,0);run(1)"  # any code, then a picture (out/pics/p1.jpg). A name that starts with _ takes none; write `return` to see a value
    node hot.js 9601 fn stepRide             # one function from src/ into the running game; hf.js does a whole file
    node l.js 9601 stop
    (cd folk && node view.js 9500 &) ; folk/v.sh f1 "pods([12,0,3,7],8,1)"   # the sleepers by themselves; also heads(), line(). stage.js has them all

In that code: `E` is `window.ERODE`, `X('…')` runs inside the game's own module, `run(seconds)` lets time pass, `go(x, z, yaw)` and `at('garage', dx, dz)` move him, `calm()` sends the machines away,
`hour(minutes)` sets the time of the trip, `ui(true)` shows the display. `TEX=1024` for real textures, `GFX=low` and so on for the setting, third argument of `up.sh` for the size.
Use a new prefix each time, or old pictures end up on the sheet. Never more than two browsers that really draw at once.
`sub.py` makes exact replacements in the long lines and says `!!` when the old text is not there exactly once.
