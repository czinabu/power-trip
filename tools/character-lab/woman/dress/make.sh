#!/bin/bash
# HER JEDI CLOTHES, FROM THE START: the tunic, what goes over it (outer robe, hoods) and the four armours, fitted, cut, sewn, and moving on her live page. Four minutes on 4 cores.
# make.sh <folder> <body-light.npz> <jedi.json> <armours> <takes> <figure.json> <game>          all of it, into <folder>: robe.bin, tunic.bin and armour.bin for the game, and the page in page/
# make.sh <folder> <body-light.npz> <jedi.json> <armours> <takes> <figure.json> <game> page     only the page again, after a change to pack.py or page/
# body-light.npz: her light body (../make.sh light). jedi.json: today's clothes; armours: a folder with today's four armours, alone and with the robe on (both ../../dress/wardrobe.mjs).
# takes: hands.json and djemso.json (../../motion/game/record.mjs). figure.json: her head, hair and skin (../head/make.sh).
# game: a checkout of the game with `npm install` done. PY: Blender's Python. It needs clang with wasm32.
# To look at it: python3 -m http.server 5301 in page/, then page/shots.mjs and page/sheets.py.
set -e; HERE=$(cd "$(dirname "$0")" && pwd); LAB=$(cd "$HERE/../.." && pwd); mkdir -p "$1/page"; W=$(realpath "$1"); BODY=$(realpath "$2"); JEDI=$(realpath "$3"); ARMOURS=$(realpath "$4"); TAKES=$(realpath "$5"); FIG=$(realpath "$6"); export GAME=$(realpath "$7") WEARER=her; PY=${PY:-python3}; cd "$W"
run() { local n=$1; shift; "$@" > "$W/$n.log" 2>&1 || { tail -8 "$W/$n.log"; exit 1; }; echo -n "$n "; }
if [ "$8" != page ]; then
  run fit $PY "$LAB/dress/fit.py" "$JEDI" "$BODY" fit.npz; SQUARES=2600 run cut $PY "$LAB/cloth/tailor.py" "$BODY" cut-light.npz & cut=$!; run dress $PY "$LAB/dress/dress.py" "$JEDI" "$BODY" fit.npz dressed.npz; wait $cut; rm -f cut-light.npz*.made
  run live $PY "$LAB/cloth/live.py" cut-light.npz "$BODY" dressed.npz.pkl "$TAKES" live 8; run wasm clang --target=wasm32 -O3 -ffast-math -msimd128 -mbulk-memory -nostdlib -Wl,--no-entry $(printf -- '-Wl,--export=%s ' off begin frame draw shift shape tuck give __heap_base) -Wl,--import-memory -Wl,-z,stack-size=131072 -w -o live.wasm "$LAB/cloth/live.c"; run pack $PY "$HERE/pack.py" cut-light.npz "$BODY" dressed.npz.pkl "$TAKES" "$FIG" page
  # side by side: the clothes as they are beneath armour with the four armours on them, and what goes over all of it (how far she reaches when she is dressed, then the robe with its hood down, raised, and the hood by itself)
  ( run ends $PY "$LAB/cloth/live.py" cut-light.npz "$BODY" dressed.npz.pkl "$TAKES" ends 8 ends; run armour $PY "$LAB/dress/armour.py" "$ARMOURS" "$BODY" fit.npz dressed.npz.pkl cut-light.npz set.pkl general,clone,siege,half; run up $PY "$LAB/cloth/robe.py" "$BODY" over.npz up.pkl up ) & one=$!
  ( run over $PY "$LAB/cloth/over.py" "$BODY" live page/dress.json over.npz; run down $PY "$LAB/cloth/robe.py" "$BODY" over.npz down.pkl; run alone $PY "$LAB/cloth/robe.py" "$BODY" over.npz alone.pkl alone ) & two=$!
  wait $one; wait $two; run files $PY "$LAB/game/pack_over.py" down.pkl up.pkl alone.pkl page/dress.json live.wasm robe.bin tunic=live:tunic.bin "armour=ends:armour.bin:set.pkl:$BODY:fit.npz"; run text $PY "$HERE/../head/page/as_text.py" page robe.bin tunic.bin armour.bin
else run pack $PY "$HERE/pack.py" cut-light.npz "$BODY" dressed.npz.pkl "$TAKES" "$FIG" page; fi
OUT="$W/page" run page "$GAME/node_modules/.bin/vite" build --config "$HERE/page/vite.config.mjs"; cp "$HERE/page/index.html" page/; echo; ls -la page | awk '{ s += $5 } END { print "page:", int(s / 1024), "KB" }'
