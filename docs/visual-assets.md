# Visual assets

Characters and scenery are procedural (code-built primitives), in the spirit of
free low-poly character kits. Reference libraries checked 2026-12-29, all CC0
(public domain, commercial use, no credit required) if ready-made models are
adopted later:

- Kenney (kenney.nl) - Mini Characters / Blocky Characters, CC0, GLB for Godot.
- KayKit - Adventurers, free tier CC0, rigged.
- Quaternius - animated character packs, CC0 per pack page.

No third-party model files are bundled yet; proportions, caps, bermuda,
sandals, aprons and festival bunting are original procedural work inspired by
Amazonian street/fair clothing and by Parintins festival colours (red/blue).
Godot MCP was not available in the working environment; the Godot editor/CI
pipeline is used instead. Art direction notes came from Gemini (gemini-helium).

Jimin is original procedural geometry, animation and sound in
`godot/src/actors/jimin_builder.gd` and `godot/src/actors/jimin.gd`, built to
real cat proportions (withers near 0.30 m, slim trunk, small head, red bow
tie, amber eyes). The supplied cat portrait informed the coat, ears and bow
tie. It is used as a visual reference. A ready-made CC0 cat (Vuena free
sample, CC0 1.0) was checked and rejected: its toy head repeats the
oversized-head problem, so the procedural cat was reproportioned instead.

Adopted 2027-01-02, first for three street/fair walkers and then for every
humanoid: Kenney Animated Characters Protagonists v1.2
(kenney.nl/assets/animated-characters-protagonists), CC0, walk and idle
GLBs in `godot/assets/characters/` with the pack License.txt. The idle
clip is retargeted onto the walk model (one shared skeleton), so named
figures stand and breathe instead of freezing mid-step. Skins in
`godot/assets/characters/skins/` are locally repainted from the pack skin:
ten crowd variants plus named ones (market vendor with apron, dotted scarf
and skirt; stall attendants; port guard; fisher; checker; three pirates;
the protagonist in orange shirt and teal bermuda), all with bermuda and
chinelo instead of the pack trousers and sneakers. Straw hats, caps and
the protagonist backpack are original procedural meshes riding the head
and chest bones. Figures pause their animation beyond draw distance and
freeze in a neutral idle pose at the low quality level. The cat remains
original procedural geometry (see above); a ready-made CC0 cat was
rejected for its oversized toy head.
