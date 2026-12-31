#!/bin/bash
# HER, FROM THE START.
# make.sh <work folder>                       the body: from the two pictures to the Blender file with her joints and her size table (7 minutes on 4 cores)
# make.sh <work folder> again                 the same without the fit: after a change of the recipe or of a script that comes later (5 minutes)
# make.sh <work folder> pictures              every studio picture of her, two at a time (25 minutes)
# make.sh <work folder> film                  72 pictures all the way round and the film of them (15 minutes; needs ffmpeg)
# make.sh <work folder> out <folder>          the sheets, the table, the model, two GLB files and the page's files
# make.sh <work folder> light <folder>        her light version for a game, with joints, and its studio pictures laid beside those of the full one (7 minutes; `pictures` comes first)
# In the work folder before the first run: sculpt.png, coloured.png, w_source.blend, c_source.blend, man.blend and him/ (work.py says what each is).
# PY: Blender's Python 3.11 with bpy, numpy, scipy, pillow and scikit-image. WOMAN_RECIPE: another recipe than her-round-1.
set -e; W=$(realpath "$1"); do=${2:-body}; [ -n "$3" ] && out=$(realpath "$3"); cd "$(dirname "$0")"; export WOMAN_WORK=$W; PY=${PY:-python3}; NAME=${WOMAN_RECIPE:-her-round-1}; P=$W/pictures
shoot() { OMP_NUM_THREADS=2 $PY -I ../studio.py $W/$1.blend $P $2 --views $3 "${@:4}" > /dev/null; }
case $do in
body)
  $PY -I dump_base.py $W/w_source.blend female 1.75 $W/her_base.npz; $PY -I dump_base.py $W/c_source.blend male 1.85 $W/man_base.npz; $PY -I him.py; $PY pictures.py; $PY fit.py;&
again)
  $PY shape.py; $PY muscles.py; $PY volume.py; rm -f $W/own.npy $W/bare.npy
  for _ in 1 2; do $PY settle.py; $PY drawing.py; done          # twice: with the fine form on her the cameras settle a little differently
  $PY finish.py; $PY sizes.py $W/measurements.md; $PY -I model.py;;
pictures)
  mkdir -p $P; for n in dressed as-g34 as-gfront as-gback as-cside; do $PY -I show.py $W/$n.npz $W/$n.blend > /dev/null; done; close=$($PY sheets.py views set)
  (shoot dressed w front,left,front34 --w 840 --h 1490 --samples 20; shoot dressed w $(cut -d, -f1-10 <<< $close) --h 1200 --samples 16) & (shoot dressed w back,right,back34 --w 840 --h 1490 --samples 20; shoot dressed w $(cut -d, -f11- <<< $close) --h 1200 --samples 16) & wait
  as() { for v in $*; do shoot as-$v as-$v front --w 960 --h 1700 --samples 20; shoot as-$v as-$v $($PY sheets.py views $v) --h 1000 --samples 16; done; }; as g34 cside & as gfront gback & wait;;
film)
  mkdir -p $P; [ -f $W/dressed.blend ] || $PY -I show.py $W/dressed.npz $W/dressed.blend > /dev/null; shoot dressed film $(seq -f turn%g -s, 0 10 350) --w 560 --h 1000 --samples 20 & shoot dressed film $(seq -f turn%g -s, 5 10 355) --w 560 --h 1000 --samples 20 & wait
  for i in $(seq 0 71); do echo "file '$P/film-turn$((i * 5)).png'"; echo "duration 0.083333"; done > $W/film.txt; ffmpeg -y -loglevel error -stream_loop 1 -f concat -safe 0 -i $W/film.txt -r 24 -pix_fmt yuv420p -crf 18 $W/turning.mp4;;
light)
  L=$W/light; mkdir -p $L/p $out/views; N="--normal $L/light-normal.png"; chest=$($PY -c "print('at0_%.4f_%.4f_0.0000' % (1.24 * 1.75 / 1.85, .74 * 1.75 / 1.85))"); close=$($PY sheets.py views set); P=$L/p
  $PY ../light.py $W/$NAME.blend $L --sleeves; $PY ../motion/dump_c.py $W/$NAME.blend $L/full.npz > /dev/null; $PY ../motion/dump_light.py $L/full.npz $L $L/body-light.npz; $PY jointed.py $L/body-light.npz
  $PY ../motion/stood.py $L/body-light.npz $L/light.blend $L/stood.blend $L/stance.json          # on the joints a game would draw her with
  (shoot light/stood w front,left,front34 $N --w 840 --h 1490 --samples 20; shoot light/stood w $(cut -d, -f1-10 <<< $close) $N --h 1200 --samples 16; shoot light/stood wire $chest $N --wire --h 1200 --samples 16) &
  (shoot light/stood w back,right,back34 $N --w 840 --h 1490 --samples 20; shoot light/stood w $(cut -d, -f11- <<< $close) $N --h 1200 --samples 16; shoot light/stood plain $chest --h 1200 --samples 16) & wait
  $PY light_sheets.py $W/pictures $P $L/light-normal.png $out 1354880 $($PY -c "import numpy; print(len(numpy.load('$L/sheet.npz')['T']))"); cp $L/light.blend $L/light-normal.png $L/body-light.npz $out/;;
out)
  mkdir -p $out/page; $PY sheets.py $out; cp $W/measurements.md $W/$NAME.blend $out/; $PY -I ../export_glb.py $W/$NAME.blend $out/$NAME.glb 2 > /dev/null; $PY -I ../export_glb.py $W/$NAME.blend $out/$NAME-light.glb 1 > /dev/null
  $PY -I ../viewer/pack.py $W/$NAME.blend $out/page/her.json 3; $PY -I ../viewer/pack.py $W/$NAME.blend $out/page/her-light.json 2; $PY -I ../viewer/pack.py $W/man.blend $out/page/him.json 2; $PY page.py ../viewer/index.html $out/page/index.html;;
esac
