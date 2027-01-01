# Her files for the game

`pack_her.py <figure.json> <dress.json> <veil.json> <body-light.npz> <out>` packs her body, head and hair (`her.bin`). `figure.json` lies in the project's files under
`character-lab/woman/head-round-1/model/`, `dress.json` and `veil.json` come out of `woman/dress/make.sh` (`cloth/page/`, `cloth/`), and `body-light.npz` out of `woman/light/`.
Her clothes are packed by the man's own scripts with `WEARER=her` (`game/pack_game.py`, `game/pack_over.py`). All of it goes to `public/newwoman/` in the game.
