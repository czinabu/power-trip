#!/bin/bash
# HER JEDI CLOTHES, FROM THE START: fitted, cut, sewn, and moving on her live page. Two minutes on 4 cores.
# make.sh <folder> <body-light.npz> <jedi.json> <takes> <figure.json> <game>          all of it, into <folder>: fit.npz, cut-light.npz, dressed.npz.pkl, live/ and the page in page/
# make.sh <folder> <body-light.npz> <jedi.json> <takes> <figure.json> <game> page     only the page again, after a change to pack.py or page/
# body-light.npz: her light body (../make.sh light). jedi.json: today's clothes (../../dress/wardrobe.mjs). takes: hands.json and djemso.json (../../motion/game/record.mjs).
# figure.json: her head, hair and skin (../head/make.sh). game: a checkout of the game with `npm install` done. PY: Blender's Python. It needs clang with wasm32.
# To look at it: python3 -m http.server 5301 in page/, then page/shots.mjs and page/sheets.py.
set -e; HERE=$(cd "$(dirname "$0")" && pwd); LAB=$(cd "$HERE/../.." && pwd); mkdir -p "$1/live" "$1/page"; W=$(realpath "$1"); BODY=$(realpath "$2"); JEDI=$(realpath "$3"); TAKES=$(realpath "$4"); FIG=$(realpath "$5"); export GAME=$(realpath "$6") WEARER=her; PY=${PY:-python3}; cd "$W"
run() { local n=$1; shift; "$@" > "$W/$n.log" 2>&1 || { tail -8 "$W/$n.log"; exit 1; }; echo -n "$n "; }
if [ "$7" != page ]; then
  run fit $PY "$LAB/dress/fit.py" "$JEDI" "$BODY" fit.npz; SQUARES=2600 run cut $PY "$LAB/cloth/tailor.py" "$BODY" cut-light.npz & cut=$!; run dress $PY "$LAB/dress/dress.py" "$JEDI" "$BODY" fit.npz dressed.npz; wait $cut; rm -f cut-light.npz.made
  run live $PY "$LAB/cloth/live.py" cut-light.npz "$BODY" dressed.npz.pkl "$TAKES" live 8; run wasm node --input-type=module -e "import { build } from '$LAB/cloth/live.mjs'; build('$W/live/live.wasm')"
fi
run pack $PY "$HERE/pack.py" cut-light.npz "$BODY" dressed.npz.pkl "$TAKES" live "$FIG" page; OUT="$W/page" run page "$GAME/node_modules/.bin/vite" build --config "$HERE/page/vite.config.mjs"; cp "$HERE/page/index.html" page/; echo; ls -la page | awk '{ s += $5 } END { print "page:", int(s / 1024), "KB" }'
