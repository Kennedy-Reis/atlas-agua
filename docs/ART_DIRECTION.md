# Atlas das Águas — Art Direction and Asset Standards

**Version 1.0 · Godot edition · Visual production guide**

This document establishes the visual standard for every new or modified 3D asset, environment, character, material, texture, animation, lighting setup, shader, and relevant visual effect in Atlas das Águas.

Its audience includes human artists, developers, and autonomous coding agents. It is intended to be read before beginning visual work and used as a review checklist before submitting a change.

## 1. The visual target

![Visual target for the Manaus market and Erick](art-direction/market-reference.png)

*Original concept mockup prepared for Atlas das Águas. This is the artistic target, not an implemented gameplay capture. Keep this image alongside the guide when installing it in the repository.*

### Art direction

**A handcrafted, stylized 3D adventure in a lived-in Brazilian Amazon.**

The game combines readable low-poly and selectively more detailed geometry with convincing materials, warm tropical light, soft atmospheric depth, expressive characters, and recognizable regional architecture.

The world should feel welcoming, adventurous, colorful, tangible, and culturally specific. It should have the visual confidence of a polished independent game suitable for young players.

The reference sets the quality direction for the whole game. It represents the Manaus market in particular. Other locations should retain their own environmental identity.

### Five visual pillars

| Pillar | What it means in practice |
|---|---|
| Amazonian identity | Regional architecture, rivers, boats, vegetation, clothes, food, crafts, and everyday activity are recognizable and respectfully represented. |
| Crafted forms | Clear silhouettes, intentional proportions, softened edges, and selective detail give each asset character. |
| Tangible surfaces | Wood resembles wood, plaster resembles plaster, and cloth resembles cloth when seen at normal gameplay distance. |
| Coherent light | Warm sunlight, cooler ambient fill, plausible shadows, and contact with the environment create visual depth. |
| Playable clarity | Navigation, interaction points, readable characters, and educational tasks remain clear across mobile and desktop viewpoints. |

### Visual anti-patterns

Reject or rework assets that exhibit any of the following:

- Primitive-looking cubes, cylinders, or cones used as finished hero assets without deliberate shaping.
- Unnecessary angularity, intersections, floating objects, or mismatched proportions.
- Fully uniform surfaces where lighting and materials cannot distinguish depth or construction.
- Photographic textures pasted onto simple shapes without style adaptation.
- Glossy plastic appearance on wood, plaster, skin, canvas, or soil.
- Repetitive props in perfectly regular rows when the scene represents a naturally inhabited space.
- Overly saturated rainbow palettes, arbitrary colors, excessive outlines, or distracting visual effects.
- Details too small to read at gameplay distance that consume resources.
- Generic tropical or fantasy imagery that erases the specificity of the Amazon.
- A screenshot that looks good only because gameplay controls or collision were disabled.

A simple silhouette can be excellent. Complexity must serve recognition, material quality, and gameplay.

## 2. Scope and authority

- **MUST** identifies a requirement for an asset to be considered complete.
- **SHOULD** identifies the normal production approach, with a documented tradeoff when another approach is preferable.
- **MAY** identifies an optional technique.

This guide governs the Godot game. The independent TypeScript/Three.js game has its own implementation and should remain unaffected unless a task explicitly includes it.

Inspect the current repository and its instructions before changing assets. Keep this guide current when the rendering pipeline or artistic standard genuinely changes.

A visual asset task does not authorize changes to story, educational rules, economy, saved-game semantics, progression, input, or level dimensions. Necessary integration changes within the task should be deliberate, tested, and explained.

## 3. Color and surface language

### Palette anchors

Use the shared palette as the source of truth. At the time this guide was written, the Godot project defines `Palette` in `godot/src/world/palette.gd`. The following values are existing anchors, suitable as starting albedo colors.

| Role | Color | Hex |
|---|---|---|
| Heritage plaster | Market ochre | #E0A83A |
| Architectural trim and cloth | Warm ivory | #F7F2E6 |
| Roof and fired clay | Terracotta | #B4532F |
| Shaded roof tile | Deep clay | #A8452F |
| Primary timber | Warm wood | #8B5A34 |
| Recessed timber | Dark wood | #56351C |
| Stone paving | Natural stone | #C9BFAE |
| Stone variation | Cobblestone | #8F8474 |
| Foliage | Leaf green | #4C9A3F |
| Shaded foliage | Deep green | #2F7A3A |
| Regional boat trim | Riverboat blue | #1F5FAE |
| Sign and deep green accent | Forest green | #143329 |
| Festival accent | Red | #C93A2B |
| Regional produce | Açaí | #3B1E4A |
| Regional produce | Tucumã | #F28C0F |
| Regional produce | Banana | #F5D033 |

These are material inputs, not final rendered pixel colors. Lighting, roughness, occlusion, color variation, and scene context determine the final appearance.

**Color rules**

- Large surfaces SHOULD use a coherent family of warm earth tones, natural neutrals, or regional greens and blues. Strong accents should occupy smaller focal areas.
- Preserve landmark-specific and character-specific colors.
- Color variation SHOULD be subtle on a single natural or painted surface.
- Use darker recesses and lighter exposed edges where this presents the material convincingly.
- Use existing palette constants where appropriate. Add semantic, reusable tokens when justified rather than scattering unrelated hard-coded colors throughout builders.
- Preserve natural variation in skin tones and individual clothing. Do not use the environment palette to homogenize people.

### Material recipes

These are artistic and physically plausible starting ranges for roughness. Tune them with the actual lighting and renderer.

| Material | Typical roughness | Visual treatment |
|---|---:|---|
| Painted plaster | 0.75–0.95 | Warm, subtle mottling, occasional aged patches and richer recesses. |
| Rough wood | 0.70–0.95 | Grain follows the construction, slight edge wear and alternating board shades. |
| Painted wood | 0.55–0.85 | Muted paint, visible seams and sparse wear at handles or corners. |
| Terracotta | 0.70–0.95 | Broad tile color variation, readable tile profiles and darker overlapping edges. |
| Stone and pavement | 0.75–1.00 | Irregular but legible joints, restrained color and texture variation, slight surface relief. |
| Canvas and clothing | 0.80–1.00 | Broad folds, subtle weave, quiet surface highlights. |
| Skin | 0.55–0.85 | Warm tonal variation with restrained highlights and natural facial shading. |
| Painted metal | 0.45–0.80 | Broad highlights, plausible paint finish and selectively exposed edges. |
| Bare metal | 0.25–0.65 | Metallic response when appropriate, without uniform mirror finish. |
| Leaves | 0.65–0.95 | Varied face colors, restrained shine, readable clusters. |
| Glass | Scene-specific | Dark green-blue tone and controlled highlights. Use inexpensive opaque treatment when transparency adds little. |

Most materials are nonmetallic. Surface details should be visible without appearing heavily weathered or dirty.

A new asset MUST have an intentional material treatment at its intended viewing distance. A simple shared material with appropriate color, normals, roughness, and shape can meet this requirement. Texture maps are valuable when their visual contribution is meaningful.

## 4. Geometry and modeling

### Scale and orientation

- The Godot scene uses Y-up and world distances expressed in approximately metre-based units. Geography is compressed for gameplay.
- Use existing character height, door dimensions, deck dimensions, and collision boundaries as scale references.
- Facades made with the existing `MeshBuilder` face local +Z. Existing vessels and imported models may use different local forward axes. Check their transforms and document any required conversion.
- Grounded props SHOULD use a pivot at the center of their ground contact or at a meaningful attachment point. Hinges, wheels, doors, and moving components require functional pivots.
- Apply transforms before export when suitable. Avoid unexpected negative scale and non-uniform scaling artifacts.
- Maintain the existing world-layout coordinates and collision volumes unless a task explicitly calls for changes.

### Modeling priorities

Work from large shapes to small details.

1. Establish a recognizable silhouette and believable proportions.
2. Add secondary forms that explain construction and function.
3. Use bevels, transitions, or carefully chosen normals to catch light.
4. Add small details only where they improve recognition or material richness.
5. Inspect normals, winding, mirrored geometry, pivots, and intersections.

Prefer visibly built structures. A market crate can have a rim, slats, fasteners or an inset interior. A roof has an edge, overlapping tiles and a ridge. A window has depth, trim and a sill.

Use faceted surfaces intentionally for stylization. Smooth or weighted normals may be appropriate on living forms, curved hulls, and rounded props. Preserve planar shading on architectural surfaces where appropriate.

### Starting complexity targets

The following are planning ranges for a typical visible asset, measured in rendered triangles at its highest normal gameplay detail. They are guidance rather than hard limits. Repeated instances, draw calls, shadow cost, and projected screen size matter more than isolated triangle totals.

| Asset type | Suggested triangles | Material approach |
|---|---:|---|
| Small common prop | 50–600 | Shared material or atlas |
| Medium prop, stall furnishing | 300–2,000 | 1–2 shared materials |
| Modular architectural section | 500–5,000 | Shared surfaces or trim sheet |
| Tree or foliage group | 200–2,000 | Shared foliage and trunk materials |
| Background NPC | 1,000–5,000 | Shared character atlas or materials |
| Main character | 5,000–15,000 | Carefully authored reusable materials |
| Boat or complex landmark | Profile individually | Shared materials, batched static geometry and separate moving parts |

If a procedural asset has fewer triangles and meets the visual standard, preserve its efficiency. Higher-detail assets need justification at a real gameplay distance and measured scene cost.

## 5. Asset-specific standards

### Characters

Preserve character identity. Erick must remain recognizable as the established teenage protagonist, with his clothing, straw hat, skin tone, and personality retained.

- Stylized but coherent anatomy. Hands, feet, shoulders, neck, and limbs should connect naturally.
- A clear, expressive face with legible eyes, brows, nose, and mouth.
- A distinct hair silhouette and natural clothing fit.
- Character-specific proportions and variation in age, height, skin tone, dress, and hairstyle.
- Natural foot placement, stable poses, and no floating, sinking, or exaggerated sliding.
- Consistent animation style, with smooth transitions for movement and interactions.
- Where rigged meshes are introduced, use a consistent reusable skeleton and document animation mappings.
- Keep NPC behavior and interaction geometry separate from the visual model.

Prefer original characters influenced by everyday local clothing. Avoid stereotyped representations of Indigenous, rural, or regional communities. Use specific, respectful references for cultural attire.

### Buildings and landmarks

Use real regional references for recognizable landmarks, with controlled stylization.

- Preserve distinctive roof forms, architectural rhythm, color, arched openings, cornices, and landmark silhouettes.
- Modulate facade color with weathering and material variation, keeping the overall architecture legible.
- Add window and door depth, simple trim, roof edges, and construction joints.
- Keep signs legible in Portuguese. Reserve regional colloquial expressions for appropriate dialogue and narrative contexts.
- Maintain entrances, traversable paths, mission locations, exterior walls, and collision boundaries.
- Reuse modular elements across scenes wherever stylistically appropriate.

### Market props and furnishings

Use practical forms, meaningful scale, and evidence of everyday use. Crates, stalls, baskets, tables, fabrics, and fruit should feel constructed and arranged for their purpose.

Regional produce should be identifiable from shape and color. Prefer grouped fruit geometry or efficient instancing for small repeated objects. Avoid creating individual collision bodies for each decorative fruit.

Place accessories according to the activity represented. Preserve clear walking routes and interaction points.

### Pavement, soil, and surfaces

Ground surfaces occupy a large part of a third-person camera's field of view.

- Select surface materials appropriate to each location.
- Use restrained stone, soil, or tile variation with readable joints and scale.
- Break obvious tiling with tint variation, secondary texture, UV offsets, or lightweight decals.
- Keep the visual terrain and walkable surface aligned.
- Use textures, shaders, or efficient mesh relief for paving where individual stones would add excessive cost.
- Avoid excessively noisy normal maps, overly regular grid patterns, or mismatched transitions.

### Vegetation

Use silhouettes and growth patterns appropriate to the Amazon.

- Vary tree height, trunk shape, canopy profile, leaf cluster shape, and foliage color.
- Distinguish palms from broadleaf trees, vegetation along riverbanks, island forest, and urban planted vegetation.
- Ground trunks, roots, bushes, and grasses at the actual surface elevation.
- Favor readable forms and clustered foliage. Consider alpha-tested cards or efficient opaque leaf geometry depending on measured rendering cost.
- Use subtle wind movement where supported and inexpensive.
- Ensure plants do not obstruct intended routes, dialogue, or mission markers.

Avoid stamping identical trees across long stretches of river. Variation should remain deterministic where the world layout depends on a seed.

### Regional vessels and waterfront

The passenger riverboat is a signature asset.

- Preserve the recognizable white-and-blue Amazonian boat style, with its hull, two decks, railings, wheelhouse, roof, and regional details.
- Ensure hammocks are attached plausibly to the structure.
- Keep waterline, hull dimensions, boarding surfaces, gameplay collision, and steering orientation aligned.
- Separate visual components where camera occlusion, animation, transparency, or customization requires independent control.
- Use visible ropes, fenders, wood trim, life buoys, passengers, and navigation details where relevant.
- Coordinate wake and water effects with actual vessel movement.
- Maintain the elevated three-quarter sailing composition and clear navigational view.

Docks, gangways, and stilt structures need plausible support points, contact with water or terrain, and coherent scale.

### Folklore and distinctive creatures

Guardians should have a deliberately authored silhouette, expressive movement, and a consistent stylized material treatment. Their visual identity should be informed by regional storytelling and the game's established respectful narrative. Avoid indiscriminate horror styling or threatening caricature.

Preserve the creature's gameplay state, interaction points, accessibility, and educational role.

### Visual effects

Effects should communicate a gameplay event or physical interaction.

- Water foam disperses and fades rather than remaining as rigid stripes.
- Dust, sparks, glow, and particles should be bounded by context and quality profile.
- Lighthouse glow should remain readable at distance without obscuring the scene.
- Use subdued contact effects and avoid decorative particles that compete with objective feedback.

## 6. Lighting and presentation

The default visual target is **warm tropical daylight with cool ambient fill and legible shadows**, as shown in the market reference.

Asset authors SHOULD test under the shared environment lighting rather than inventing asset-local lights to improve an isolated screenshot.

- Preserve a coherent sun direction within a scene.
- Use soft or appropriately filtered directional shadows.
- Ensure characters, architecture, and props have convincing contact with the ground.
- Retain detail in shade. Avoid solid black recesses and flat illumination.
- Use subtle atmospheric perspective to separate the foreground, middle ground, and distant scenery.
- Keep sky and water colors coherent with time of day and location.
- Use vertex color, baked occlusion, authored textures, or affordable material techniques where advanced renderer effects are unavailable.
- Avoid baking a strong directional highlight into a base-color texture if the same surface can be lit from other directions.

Check the asset from the actual gameplay camera at normal viewing distance, from an oblique angle, and under relevant lighting conditions. Avoid designing an asset for only one flattering viewpoint.

Global changes to light, exposure, shadows, and fog should be evaluated across the existing world. An improvement at the market must not damage night scenes, river scenes, navigation visibility, or other landmarks.

## 7. Asset pipeline and repository integration

### Select the simplest effective production method

| Method | Suitable use |
|---|---|
| Procedural GDScript geometry | Modular structures, repeated props, landscape elements, simple variants |
| Authored GLB | Expressive characters, curved hero assets, unusual geometry, rigged objects |
| Shared texture or atlas | Repeated surface details, paving, cloth, timber, modular architecture |
| Lightweight shader | Water, animated foliage, material or procedural detail |
| Licensed reusable asset | A verified, stylistically adaptable asset that saves meaningful effort |

Choose the method that reaches the target quality with reasonable maintenance and runtime cost. A procedural solution is acceptable when it meets the standard. Use authored meshes for shapes that benefit materially from modeling, rigging, UVs, or controlled surface normals.

### Technical conventions

- Read `godot/README.md`, `godot/project.godot`, the relevant builders, the shared palette, and `docs/visual-assets.md` before adding a new asset category.
- The current Godot project uses GDScript, Compatibility rendering, and separate world, actor, rules, and UI code. Confirm the current configuration before implementation.
- Keep runtime-importable models and textures under the Godot project, following existing asset organization. Introduce new directories only when they improve discoverability.
- Use descriptive lowercase snake_case for filenames and meaningful node names for components.
- Prefer GLB/glTF for authored 3D geometry and keep editable source files or reproducible generation scripts when feasible.
- Keep dependencies, textures, and material references portable. Avoid absolute workstation paths or missing external references.
- Retain the project's existing Godot import and UID conventions.
- Preserve the existing vertex-color batching approach for suitable procedural geometry. `MeshBuilder.paint()` currently shares a per-vertex shaded material with full roughness. New surfaces that benefit from UVs, normal maps, per-pixel shading, or varied roughness can use appropriately specialized shared materials.
- Do not mutate a shared material to change a single instance. Use a controlled variant, per-instance settings, or a deliberate unique material.
- Use base color textures in the correct color space and treat normal and roughness data as data maps. Check import settings and normal orientation.
- Aim for 256–512 px textures for small props, 512–1024 px for shared materials or atlases, and 1024–2048 px only where visible hero detail warrants it. These are starting ranges, not fixed requirements.
- Reuse textures and material slots. Include mipmaps and suitable compression for 3D textures where supported.
- Keep collision, navigation, interaction points, and gameplay rules independent from visual complexity. Use simple collision shapes or existing layout data for decorative geometry.
- Keep references and high-resolution authoring sources outside runtime export paths unless required during gameplay.

### Provenance and licensing

Every non-original model, texture, image, sound used by a visual effect, or animation MUST have documented provenance and a license that permits its intended use and redistribution.

Maintain the existing asset documentation or an appropriate manifest with the source URL, creator, license, asset name, and modifications. Verify the license of the specific asset rather than assuming an entire vendor catalog has a uniform license.

For original procedural or authored assets, record the source builder, source scene, or generation script when this is useful for maintenance. The concept image attached to this specification is a reference only and should remain in documentation.

## 8. Mobile and Web performance

Visual quality must coexist with the device constraints of the game.

- Preserve the current renderer, Web and Android exports, and quality-management architecture unless a separate task explicitly changes them.
- Prefer instancing, static batching, shared materials, and reusable modular geometry for repeated content.
- Limit transparency and overlapping alpha surfaces, particularly dense foliage, because fill-rate can dominate mobile rendering cost.
- Limit the number of shadow-casting lights and unnecessary shadow casters.
- Use distance-based simplification or existing chunk streaming where beneficial.
- Make costly effects respect the current low/medium/high or automatic quality settings.
- Keep texture memory, download size, build size, and shader cost proportionate to the visual benefit.
- Test assets in the populated scene, including nearby animated characters and other repeated assets.

The proposed baseline performance goal is stable 30 FPS on agreed representative mobile hardware, with higher quality where supported. Establish a real device baseline and refine the target once representative measurements are available.

Do not present emulator, desktop, headless, or CI results as measurements from a physical Android device. If mobile hardware is unavailable, document that limitation and provide the available comparable measurements.

For an asset expected to materially influence rendering cost, record before/after scene frame time, FPS, visible draw calls, geometry, and texture or build size where measurable. Use the same resolution, quality profile, camera, device, and scene state.

## 9. Standard workflow for every asset task

Follow these steps for any new asset or visual modification.

1. **Understand the function.** Identify its location, gameplay purpose, scale, intended camera distance, ownership, animation, and collision or interaction requirements.
2. **Inspect the reference.** Review this guide, the concept mockup, adjacent production assets, and real regional references when relevant.
3. **Plan the representation.** Choose geometry, material, palette, texture, source format, placement, and integration approach based on visual impact and runtime cost.
4. **Create the asset.** Establish its silhouette and scale first, then secondary forms, materials, and small details.
5. **Integrate into the real game.** Match transforms, lighting, collision, and existing placement conventions. Keep gameplay state independent of visual implementation.
6. **Capture and compare.** Render the asset inside its intended scene using the real game, at normal gameplay distance and a useful closer view.
7. **Iterate.** Fix visible proportion, silhouette, material, grounding, lighting, or clipping defects.
8. **Verify.** Run relevant tests and check the affected scene, platforms, quality profiles, and performance.
9. **Document.** Record provenance and significant design or technical decisions. Submit the asset with actual gameplay evidence.

### One practical example — A new market fruit crate

| Decision | Implementation direction |
|---|---|
| Purpose | A decorative produce crate in a stall, with no independent interaction or collision required. Preserve the existing stall boundary. |
| Form | A shallow wooden box with recognizable boards, a rim, corner joinery, and a grouped pile of fruit. |
| Material | Reuse the shared warm timber and dark wood, using subtle board variation and darker gaps. Use the regional produce palette. |
| Scale and placement | Match the existing table and nearby character dimensions. Place its pivot on the supporting surface and inspect ground or table contact. |
| Geometry | Batch or instance the crate and grouped produce where repeated. Spend detail on the visible silhouette and rim. |
| Verification | Capture the actual stall with the crate at gameplay distance and check for clipping, excessive repetition, color inconsistency, or obstruction. |

This is the level of intent expected from even modest assets.

## 10. Asset acceptance checklist

Before calling an asset complete, answer every applicable item. Mark genuinely inapplicable items and explain material exceptions.

### Artistic quality

- [ ] Matches the art reference and adjacent production-quality assets.
- [ ] Has a clear, intentionally designed silhouette and convincing proportions.
- [ ] Reads correctly at actual gameplay distance.
- [ ] Uses appropriate, coherent colors and materials.
- [ ] Exhibits believable construction and surface detail.
- [ ] Is grounded without floating, obvious intersections, or lighting discontinuities.
- [ ] Reflects the region and context where cultural specificity matters.

### Technical quality

- [ ] Correct scale, axis, origin, pivot, normals, UVs, and import settings.
- [ ] No missing dependencies, textures, unexpected transparency, or broken materials.
- [ ] Uses appropriate shared materials, texture dimensions, geometry, and draw-call cost.
- [ ] Collision, navigation, animation, and interactions remain coherent.
- [ ] Working under the actual renderer and relevant quality presets.
- [ ] Relevant tests pass and runtime behavior has been checked.
- [ ] Provenance and license are recorded when applicable.

### Evidence

- [ ] Actual screenshot taken inside the running game.
- [ ] Normal gameplay view shows the asset's context, scale, and clarity.
- [ ] Detail view or alternative angle when needed.
- [ ] Comparable before/after captures for replacement assets.
- [ ] Performance impact measured when meaningful or limitation stated.
- [ ] Remaining defects or intentional deviations documented.

A passing build is necessary but insufficient to establish visual quality. A generated concept image is inspiration and cannot serve as proof of a finished game asset.

## 11. Verification and delivery

Use the current project test and capture tooling. The following Godot commands are present in the repository documentation at the time of writing. Check current scripts and CI before execution.

```sh
godot --headless --path godot --import
godot --headless --path godot --script res://tests/check_scripts.gd
godot --headless --path godot --script res://tests/golden_test.gd
godot --headless --path godot --script res://tests/rules_test.gd
godot --headless --fixed-fps 60 --path godot --script res://tests/smoke_test.gd
```

The existing `godot/tests/capture_views.gd` provides a starting point for real scene captures and requires a display or an appropriate virtual display. Reuse existing capture cases or extend them as needed.

Select tests according to the changes and run the required project checks. Verify relevant exports and input behavior when a change affects rendering, scene behavior, or the camera.

In the pull request, provide the following information.

```markdown
## Asset and purpose
Location, gameplay context, and assets added or changed.

## Art direction
Reference, silhouette, material, palette, and regional context.

## Technical details
Source format, geometry, material count, texture sizes, and integration.

## Visual evidence
Actual gameplay screenshots, including before and after where applicable.

## Verification
Relevant tests, renderer and quality settings, and performance evidence.

## Provenance
Original source or verified third-party license and attribution.

## Limitations
Known deviations, unverified platforms, or outstanding work.
```

Do not claim measurements or visual results you did not verify.

## 12. Keep the standard discoverable

When adopting this document, place it at `docs/ART_DIRECTION.md` and keep the concept reference at `docs/art-direction/market-reference.png`.

Add a short reference to the repository's existing agent instructions so that all visual work begins here, while preserving the rest of those instructions.

Suggested wording:

> Before creating or modifying any visual asset, read docs/ART_DIRECTION.md, inspect the relevant current game assets, and apply its acceptance checklist. Use the reference image for artistic direction and actual gameplay captures for validation.

Treat this guide as a living standard. Update it when a change is deliberately adopted across the project, and maintain consistent visual quality as new locations and assets are introduced.

**Final principle:** Make each asset recognizable, grounded, cohesive, and appropriate to the world of Atlas das Águas at the distance where players actually experience it.
