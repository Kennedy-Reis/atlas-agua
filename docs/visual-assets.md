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
`godot/src/actors/jimin_builder.gd` and `godot/src/actors/jimin.gd`. The supplied
cat portrait informed the coat, ears and bow tie. It is used as a visual reference.

Adopted 2027-01-02 for three street/fair walkers: Kenney Animated
Characters Protagonists v1.2 (kenney.nl/assets/animated-characters-protagonists),
CC0, walk GLB in `godot/assets/characters/` with the pack License.txt.
Skins in `godot/assets/characters/skins/` are locally repainted from the
pack skin (shirt, bermuda, chinelo and skin-tone variants in regional
açaí/tucumã/festival colours). The protagonist remains procedural.
