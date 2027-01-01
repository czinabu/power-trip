#!/bin/bash
# HER JEDI CLOTHES, FROM THE START: the tunic and the plain tunic with its strap and arm wraps, what goes over them (outer robe, hoods), the four armours, and the shoulder guard, the scarf and the veil,
# fitted, cut, sewn, and moving on her live page. Six minutes on 4 cores.
# make.sh <folder> <body-light.npz> <jedi.json> <armours> <takes> <figure.json> <game>          all of it, into <folder>: robe.bin, tunic.bin, plain.bin, armour.bin and prizes.bin for the game, and the page in page/
# make.sh <folder> <body-light.npz> <jedi.json> <armours> <takes> <figure.json> <game> page     only the page again, after a change to veil.py, pack.py or page/
# make.sh <folder> <body-light.npz> <jedi.json> <armours> <takes> <figure.json> <game> files    the files for the game, and no page
# body-light.npz: her light body (../make.sh light). jedi.json: today's clothes; armours: a folder with today's four armours, alone and with the robe on, and guard.json, today's hero with the
# battlemaster's shoulder guard on his tunic (all of them ../../dress/wardrobe.mjs).
# takes: hands.json and djemso.json (../../motion/game/record.mjs). figure.json: her head, hair and skin (../head/make.sh).
# game: a checkout of the game with `npm install` done. PY: Blender's Python. It needs clang with wasm32.
# To look at it: python3 -m http.server 5301 in page/, then page/shots.mjs and page/sheets.py.
set -e; HERE=$(cd "$(dirname "$0")" && pwd); LAB=$(cd "$HERE/../.." && pwd); mkdir -p "$1/page"; W=$(realpath "$1"); BODY=$(realpath "$2"); JEDI=$(realpath "$3"); ARMOURS=$(realpath "$4"); TAKES=$(realpath "$5"); FIG=$(realpath "$6"); export GAME=$(realpath "$7") WEARER=her; PY=${PY:-python3}; cd "$W"
run() { local n=$1; shift; "$@" > "$W/$n.log" 2>&1 || { tail -8 "$W/$n.log"; exit 1; }; echo -n "$n "; }
still() { run veil $PY "$HERE/veil.py" "$FIG" veil.json; run pack $PY "$HERE/pack.py" cut-light.npz "$BODY" dressed.npz.pkl "$TAKES" "$FIG" page wraps.pkl veil.json; }          # (what is no cloth of the game's: the page's own)
kit() { run $1 $PY "$LAB/cloth/live.py" cut-light.npz "$BODY" dressed.npz.pkl "$TAKES" $1 8 $2; }          # (the same cut in another way of wearing it)
over() { run $1 $PY "$LAB/cloth/robe.py" "$BODY" over.npz $1.pkl $2; }
if [ "$8" != page ]; then
  run fit $PY "$LAB/dress/fit.py" "$JEDI" "$BODY" fit.npz; SQUARES=2600 run cut $PY "$LAB/cloth/tailor.py" "$BODY" cut-light.npz & cut=$!; run dress $PY "$LAB/dress/dress.py" "$JEDI" "$BODY" fit.npz dressed.npz; wait $cut; rm -f cut-light.npz*.made
  # side by side: the tunic, then how far she reaches when she is dressed in it and the robe with its hood down; and the clothes of the other ways, with the four armours over the last of them
  ( kit live; run wasm clang --target=wasm32 -O3 -ffast-math -msimd128 -mbulk-memory -nostdlib -Wl,--no-entry $(printf -- '-Wl,--export=%s ' off begin frame draw shift shape tuck give __heap_base) -Wl,--import-memory -Wl,-z,stack-size=131072 -w -o live.wasm "$LAB/cloth/live.c"
    run wraps $PY "$LAB/dress/wraps.py" "$BODY" dressed.npz.pkl wraps.pkl; still; run over $PY "$LAB/cloth/over.py" "$BODY" live page/dress.json over.npz; over down ) & one=$!
  ( kit plain plain; kit ends ends; run armour $PY "$LAB/dress/armour.py" "$ARMOURS" "$BODY" fit.npz dressed.npz.pkl cut-light.npz set.pkl general,clone,siege,half ) & two=$!; wait $one; wait $two
  ( over up up ) & one=$!; ( over alone alone; run scarf $PY "$LAB/dress/scarf.py" "$BODY" fit.npz dressed.npz.pkl cut-light.npz "$FIG" set.pkl live plain ends scarf.pkl ) & two=$!; wait $one; wait $two
  run guard $PY "$LAB/dress/guard.py" "$ARMOURS/guard.json" "$BODY" fit.npz dressed.npz.pkl cut-light.npz set.pkl down.pkl up.pkl alone.pkl live plain ends guard.pkl
  run files $PY "$LAB/game/pack_over.py" down.pkl up.pkl alone.pkl page/dress.json live.wasm robe.bin tunic=live:tunic.bin plain=plain:plain.bin "armour=ends:armour.bin:set.pkl:$BODY:fit.npz" prizes=guard.pkl,scarf.pkl:prizes.bin
  [ "$8" = files ] && { echo; exit; }; run text $PY "$HERE/../head/page/as_text.py" page robe.bin tunic.bin plain.bin armour.bin prizes.bin
else still; fi
OUT="$W/page" run page "$GAME/node_modules/.bin/vite" build --config "$HERE/page/vite.config.mjs"; cp "$HERE/page/index.html" page/; echo; ls -la page | awk '{ s += $5 } END { print "page:", int(s / 1024), "KB" }'
