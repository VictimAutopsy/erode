#!/bin/bash
# tests/all.sh : every check of the game's rules, screens and pictures, three at a time (about five minutes). Needs index.html built. Results in tests/out/
cd "$(dirname "$0")"; mkdir -p out gal; rm -f out/a_*.txt
L=("a_world|ldtest.js world" "a_home|ldtest.js home" "a_pad|ldtest.js pad" "a_same|same.js" "a_padmenu|padmenu.js" "a_gear|gear.js" "a_trip|trip.js" "a_books|books.js" "a_dish|dish.js" "a_two|two.js" "a_lore|lore.js" "a_old|old.js logic" "a_aim|aim.js" "a_tri|tri.js" "a_stept|stept.js" "a_crk|crk.js" "a_res|res.js" "a_pace|pacesim.js" "a_map_keys|holo.js keys" "a_map_more|holo.js more" "a_map_pad|holo.js pad" "a_map_known|holo.js known" "a_map_spots|holo.js spots" "a_feet1|stand.js valley" "a_feet2|stand.js stones" "a_feet3|stand.js walk" "a_feet4|stand.js places" "a_fit1|up3.js ready" "a_fit2|up3.js none" "a_fit3|up3.js news" "a_day1|day.js clock" "a_day2|day.js rain" "a_day3|day.js lamp" "a_ride1|ride.js keys" "a_ride2|ride.js pad" "a_ride3|ride.js skip" "a_ride4|ride.js trip" "a_ride5|ride.js home" "a_before|before.js")
for s in ready none new news back; do L+=("a_new_$s|up4.js $s"); done
bash suite.sh "${L[@]}"; n=0
for f in out/a_*.txt; do if grep -qE "FAIL|BAD$|^[0-9]+ BAD|PAGEERR|^TEST |NOBOOT|BROKEN" "$f" || ! grep -q "^exit 0" "$f" || grep "off: " "$f" | grep -qv "off: nothing\( scroll 0\)\?$"; then n=$((n+1)); echo "LOOK AT $f"; grep -E "FAIL|BAD|PAGEERR|^TEST |NOBOOT|BROKEN|off: |^exit" "$f" | grep -v "off: nothing\( scroll 0\)\?$" | head -5 | cut -c1-200; fi; done
echo "$(ls out/a_*.txt | wc -l) checks, $n to look at"; [ $n = 0 ]
