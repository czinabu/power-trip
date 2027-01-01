# The woman

The customizer's other body for the Jedi and the Sith: the BODY row on the FACE tab (`body` in `src/data/customize.js`, `him` or `her`). Each hero has a pick of their own, saved with the rest of
the look and sent to whoever plays along, so a co-op partner sees her too. RANDOM and RESET leave it alone. Nobody's game fetches her files until a look asks for her.

She is the same kind of figure as he is (`README.md`), put on by the same code (`src/player/model/newman/`), from files of the same kind. What is hers alone is in
`src/player/model/newwoman/`:

- `frame.js`: **the hero under her is her size.** Her legs are as long as the hero's, her trunk and arms are shorter. The game works out every blade, throw and hold on the hero, unseen, so while
  she is the one who is seen his trunk and arms are drawn in to hers. Then her hands land where the game holds things. As soon as she is hidden (the Mandalorian, the trooper) he is his own size again.
- `head.js`, `face.js`, `look.js`: her own head, with joints for her brows, lids, lips and jaw, which follow the hero's face as the game moves it; her skin and hair, lit as his are.
- `tail.js`, `press.js`: her tied hair swings on a few joints; under a raised hood her hair lies flat.

In the code they share, `size` in `pose.js` is not 1 for her, and for him it is. With it go the room her hand keeps from a hilt on her belt (`pastHilt`), and her hand on a speeder's handle (`_gripL`).

**Her files** (10 MB in all, 3.6 MB with the tunic) lie in `src/player/model/newwoman/bin/`: `her.bin` (her body, head and hair), then `tunic`, `plain`, `robe`, `armour` and `prizes` as his. On the web they
stay beside the page as his do, in any other build they are part of it. They need his `cloth.bin`, so when the cloth program changes they are packed anew with it. Wherever one of hers can't be had the man stands in.

**What the customizer's picks do on her**: skin, hair colour, eyes, clothes, colours, build, finishes and prizes as on him. Her hairstyles are a row of their own (`herhair`): tied back, a bob, curls. Beards and face
markings are left out for now, so those rows (and his hairstyles) are only listed for him (`needs`). The story's people have two things more, which the customizer doesn't offer: a knot of hair
(`herhair: 'bun'`, `newwoman/bun.js`) and marks on the face (`marks`: `mirialan`, `scar`; `MARKS` in `newwoman/look.js`).

**Where she is made**: her body, face, hair, clothes and the packing of them (`woman/`, and the man's own scripts with `WEARER=her`) are in `tools/character-lab/` as of commit `209f32c9`
of the branch this came from (`claude/project-thread-50bpgy`); its README says how to go on, `woman/game/README.md` how `her.bin` is packed.

## To take her out again

Remove `src/player/model/newwoman/`, this page; then `HERS` in `newman/files.js` with what asks for it, the rows `body` and `herhair` with every `needs: HIS` in `src/data/customize.js` and `customize-six.js`, and `size` in `pose.js`.
