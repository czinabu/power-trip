# The woman

On trial beside the new man since 2027-01-01: open the game with `?body=her` in the address and the player's own Jedi or Sith is she. Without it nobody fetches or sees anything of hers,
and whoever plays beside her in co-op sees the man. Six keeps her own look.

She is the same kind of figure as he is (`README.md`), put on by the same code (`src/player/model/newman/`), from files of the same kind. What is hers alone is in
`src/player/model/newwoman/`:

- `frame.js`: **the hero under her is her size.** Her legs are as long as the hero's, her trunk and arms are shorter. The game works out every blade, throw and hold on the hero, unseen, so while
  she is the one who is seen his trunk and arms are drawn in to hers. Then her hands land where the game holds things. As soon as she is hidden (the Mandalorian, the trooper, Six) he is his own size again.
- `head.js`, `face.js`, `look.js`: her own head, with joints for her brows, lids, lips and jaw, which follow the hero's face as the game moves it; her skin and hair, lit as his are.
- `tail.js`, `press.js`: her tied hair swings on a few joints; under a raised hood her hair lies flat.

In the code they share, `size` in `pose.js` is not 1 for her, and for him it is. With it go the room her hand keeps from a hilt on her belt (`pastHilt`), and her hand on a speeder's handle (`_gripL`).

**Her files** (10 MB in all, 3.6 MB with the tunic) lie in `public/newwoman/`: `her.bin` (her body, head and hair), then `tunic`, `plain`, `robe`, `armour` and `prizes` as his. They need his `cloth.bin`, so when the cloth
program changes they are packed anew with it. A page opened from disk may not fetch them; there she can't be had and the man stands in, as he does wherever `her.bin` fails.

**What the customizer's picks do on her**: skin, hair colour, eyes, clothes, colours, finishes and prizes as on him. She has three hairstyles: short and waves are her bob, coils and locs her curls,
everything else is tied back. Beards and face markings are left out for now.

**Where she is made**: her body, face, hair, clothes and the packing of them (`woman/`, and the man's own scripts with `WEARER=her`) are in `tools/character-lab/` as of commit `209f32c9`
of the branch this came from (`claude/project-thread-50bpgy`); its README says how to go on, `woman/game/README.md` how `her.bin` is packed.

## To take her out again

Remove `src/player/model/newwoman/`, `public/newwoman/` and this page; then `HERS` in `newman/files.js` with what asks for it, `heroLook` in `src/player/mesh.js`, and `size` in `pose.js`.
