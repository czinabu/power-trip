#!/bin/bash
# HER OWN FACE AND HAIR on her light body, from the start in half a minute; and her figure for the stage (figure.json).
# make.sh <work folder>                 everything
# make.sh <work folder> hair            only the hairstyles and the figure; `figure`: only the figure
# make.sh <work folder> stage <game>    opens the stage: the game's own page with her in it. <game>: a checkout of the game with `npm install` done. The numbers of its two programs are left in vite.pid and stage.pid: stop them with those. CHROME: the browser to use, where Playwright's own is not there
# make.sh <work folder> shots <name>    runs a list of pictures (shots/<name>.js) on the open stage, into <work folder>/head/p/; `film`: the film, half a second at a time
# Before it: ../make.sh <work folder> light <folder>, her light-body.glb with its moves (motion/moves.py) in <work folder>/head/, and once: jaw.py <human_base_meshes_bundle.blend>, run in that folder.
set -e; HERE=$(cd "$(dirname "$0")" && pwd); cd "$1/head"; do=${2:-all}; PY=${PY:-python3}; STYLES="tied bob curls"; mkdir -p p
run() { $PY "$HERE/$1.py" "${@:2}" > $1.log 2>&1 || { tail -5 $1.log; exit 1; }; echo -n "$1 "; }
hair() { run curlpic & for h in $STYLES; do run $h & done; wait; }
case $do in
all) run cut & run loops & wait; run light_head; run ao 1024 32; run teeth; run joints; run paint 1024; run folds; hair; run figure $STYLES; echo;;
hair) hair; run figure $STYLES; echo;;
figure) run figure $STYLES; echo;;
stage) PORT=${PORT:-5190}; export GAME=$(realpath "$3"); node "$GAME/node_modules/.bin/vite" --config "$HERE/../../dress/vite.config.mjs" --port $((PORT + 1)) --strictPort > vite.log 2>&1 & echo $! > vite.pid
  sleep 4; node "$HERE/serve.mjs" http://localhost:$((PORT + 1)) $PORT "$PWD" > stage.log 2>&1 & echo $! > stage.pid; for i in $(seq 90); do grep -q open stage.log && break; kill -0 $(cat stage.pid) 2>/dev/null || break; sleep 1; done; cat stage.log;;
shots) if [ "$3" = film ]; then node "$HERE/serve.mjs" run "$HERE/shots/film.js"; until node "$HERE/serve.mjs" run <(echo 'return await window.__film.go(24);') | tee /dev/stderr | grep -q 'done=\|FAILED'; do :; done; else node "$HERE/serve.mjs" run "$HERE/shots/$3.js"; fi;;
esac
