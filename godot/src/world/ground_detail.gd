class_name GroundDetail
extends RefCounted
## Cheap ground contact and fair/port dressing, all procedural.
##
## Real shadows only exist at the high quality level, so on most phones
## stalls, trees and crates would float. A soft dark blob under each one
## (one merged transparent mesh per chunk) plus an earth collar at every
## trunk grounds the scene for almost no cost. Signs stay in plain
## Portuguese; dialect belongs in conversation, never on boards.

const BLOB_COLOR: Color = Color(0.10, 0.14, 0.17)
## Offset away from the sun so blobs read as cast shadow, not a rug.
const BLOB_OFFSET: Vector3 = Vector3(0.24, 0.016, -0.15)
const EARTH: Color = Color("5a4430")
const EARTH_LIGHT: Color = Color("6e553d")


## One merged mesh of soft elliptical contact shadows.
## Each spot is [centre: Vector3, radii: Vector2, opacity: float].
static func blobs(spots: Array) -> MeshInstance3D:
	var tool: SurfaceTool = SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var steps: int = 16
	for spot: Array in spots:
		var center: Vector3 = (spot[0] as Vector3) + BLOB_OFFSET
		var radii: Vector2 = spot[1] as Vector2
		var opacity: float = spot[2] as float
		for i: int in steps:
			var a: float = TAU * i / steps
			var b: float = TAU * (i + 1) / steps
			tool.set_color(Color(BLOB_COLOR, opacity))
			tool.add_vertex(center)
			tool.set_color(Color(BLOB_COLOR, 0.0))
			tool.add_vertex(center + Vector3(cos(a) * radii.x, 0, sin(a) * radii.y))
			tool.add_vertex(center + Vector3(cos(b) * radii.x, 0, sin(b) * radii.y))
	var material: StandardMaterial3D = StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.no_depth_test = false
	tool.set_material(material)
	var node: MeshInstance3D = MeshInstance3D.new()
	node.name = "ContactShadows"
	node.mesh = tool.commit()
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return node


## Contact shadows for the waterfront chunk: stalls, vendor stand,
## benches, planters and quay trees, merged into one transparent mesh.
static func waterfront(parent: Node3D) -> void:
	var spots: Array = []
	var stand: Rect2 = WorldLayout.VENDOR_STAND
	spots.append([Vector3(stand.get_center().x, 0.03, stand.get_center().y), Vector2(1.9, 1.25), 0.40])
	for stall: Rect2 in WorldLayout.STALLS:
		spots.append([
			Vector3(stall.get_center().x, 0.03, stall.get_center().y), Vector2(2.35, 1.35), 0.38
		])
	for x: float in [-27.4, -35.2, 18.7]:
		spots.append([Vector3(x, 0.03, 39.0), Vector2(1.35, 0.55), 0.34])
	for planter: Vector3 in [Vector3(-10.8, 0, 39.02), Vector3(-25.6, 0, 38.88), Vector3(8.15, 0, 38.94)]:
		spots.append([planter + Vector3(0, 0.03, 0), Vector2(0.75, 0.75), 0.36])
	for spot: Vector2 in WorldLayout.props(WorldLayout.TREES, WorldLayout.CHUNK_WATERFRONT):
		var palm: bool = spot.y > 37.0
		spots.append([
			Vector3(spot.x, 0.03, spot.y),
			Vector2(1.7, 1.7) if palm else Vector2(2.3, 2.3), 0.32
		])
	parent.add_child(blobs(spots))


## Earth mound and root flare where a trunk meets the ground, so trees
## never look buried or floating at a grazing camera angle.
static func collar(builder: MeshBuilder, at: Vector3, radius: float) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis.IDENTITY, at)
	builder.prism(Vector3(0, -0.06, 0), radius * 1.9, radius * 1.25, 0.24, 9, EARTH)
	builder.prism(Vector3(0, 0.14, 0), radius * 1.28, radius * 0.92, 0.10, 9, EARTH_LIGHT)
	for i: int in 5:
		var angle: float = TAU * i / 5.0 + radius * 7.0
		var out: Vector3 = Vector3(cos(angle), 0, sin(angle))
		builder.beam(
			out * radius * 0.55 + Vector3(0, 0.30, 0),
			out * radius * 2.15 + Vector3(0, -0.04, 0),
			radius * 0.30, radius * 0.10, 5, EARTH.darkened(0.12)
		)
	builder.frame = held


## Flat lived-in ground: worn patches, leaf litter and shallow puddles,
## as one transparent mesh so they tint the paving instead of covering it.
## Each spot is [centre: Vector3, radii: Vector2, colour: Color, opacity].
static func patches(spots: Array) -> MeshInstance3D:
	var tool: SurfaceTool = SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var steps: int = 12
	for spot: Array in spots:
		var center: Vector3 = spot[0] as Vector3
		var radii: Vector2 = spot[1] as Vector2
		var color: Color = spot[2] as Color
		var opacity: float = spot[3] as float
		for i: int in steps:
			var a: float = TAU * i / steps
			var b: float = TAU * (i + 1) / steps
			var wobble_a: float = 0.80 + 0.20 * sin(i * 2.7 + center.x)
			var wobble_b: float = 0.80 + 0.20 * sin((i + 1) * 2.7 + center.x)
			tool.set_color(Color(color, opacity))
			tool.add_vertex(center)
			tool.set_color(Color(color, 0.0))
			tool.add_vertex(center + Vector3(cos(b) * radii.x * wobble_b, 0, sin(b) * radii.y * wobble_b))
			tool.add_vertex(center + Vector3(cos(a) * radii.x * wobble_a, 0, sin(a) * radii.y * wobble_a))
	var material: StandardMaterial3D = StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	tool.set_material(material)
	var node: MeshInstance3D = MeshInstance3D.new()
	node.name = "GroundPatches"
	node.mesh = tool.commit()
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return node


## Wooden produce crate with slats and a heaped mound of goods.
static func crate(builder: MeshBuilder, at: Vector3, size: Vector3, goods: Color) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis.IDENTITY, at)
	builder.box(Vector3(0, 0, 0), Vector3(size.x, size.y * 0.82, size.z), Palette.WOOD)
	for side: float in [-1.0, 1.0]:
		for level: int in 2:
			var y: float = size.y * (0.18 + level * 0.42)
			builder.box(
				Vector3(0, y, side * (size.z / 2.0 + 0.012)),
				Vector3(size.x + 0.03, size.y * 0.20, 0.035), Palette.DARK_WOOD
			)
			builder.box(
				Vector3(side * (size.x / 2.0 + 0.012), y, 0),
				Vector3(0.035, size.y * 0.20, size.z + 0.03), Palette.DARK_WOOD
			)
	builder.ellipsoid(
		Vector3(0, size.y * 0.86, 0), Vector3(size.x * 0.42, size.y * 0.30, size.z * 0.42),
		goods, 4, 9
	)
	for i: int in 7:
		var angle: float = i * 2.399963
		var reach: float = 0.16 + 0.20 * fmod(i * 0.37, 1.0)
		builder.ellipsoid(
			Vector3(cos(angle) * size.x * reach, size.y * (0.98 - reach * 0.25), sin(angle) * size.z * reach),
			Vector3.ONE * size.y * 0.16, goods.lightened(0.10 * sin(i * 3.1)), 3, 6
		)
	builder.frame = held


## Fair umbrella: striped canopy on a pole with a concrete foot.
static func umbrella(builder: MeshBuilder, at: Vector3, dye_a: Color, dye_b: Color) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis.IDENTITY, at)
	builder.box(Vector3(0, 0, 0), Vector3(0.42, 0.30, 0.42), Palette.COBBLE)
	builder.beam(Vector3(0, 0.24, 0), Vector3(0.06, 2.42, 0), 0.035, 0.028, 6, Palette.DARK_WOOD)
	builder.dome(
		Vector3(0.06, 2.18, 0), 1.45, 0.42, 2, 12,
		func(_ring: int, segment: int) -> Color:
			return dye_a if segment % 2 == 0 else dye_b
	)
	builder.prism(Vector3(0.06, 2.56, 0), 0.05, 0.015, 0.22, 6, Palette.DARK_WOOD)
	builder.frame = held


## Hammock strung between two posts, fabric sagging in the middle.
static func hammock(builder: MeshBuilder, at: Vector3, yaw: float, color: Color) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis(Vector3.UP, yaw), at)
	for side: float in [-1.0, 1.0]:
		builder.box(Vector3(side * 1.55, 0, 0), Vector3(0.14, 1.55, 0.14), Palette.DARK_WOOD)
		builder.beam(
			Vector3(side * 1.55, 1.48, 0), Vector3(side * 1.28, 1.18, 0),
			0.022, 0.022, 5, Color("b89862")
		)
	var segments: int = 7
	for i: int in segments:
		var t0: float = i / float(segments)
		var t1: float = (i + 1) / float(segments)
		var x0: float = lerpf(-1.28, 1.28, t0)
		var x1: float = lerpf(-1.28, 1.28, t1)
		var y0: float = 1.18 - sin(t0 * PI) * 0.34
		var y1: float = 1.18 - sin(t1 * PI) * 0.34
		var w0: float = 0.10 + sin(t0 * PI) * 0.34
		var w1: float = 0.10 + sin(t1 * PI) * 0.34
		var dye: Color = color if i % 2 == 0 else color.lightened(0.16)
		builder.quad(
			Vector3(x0, y0, -w0), Vector3(x1, y1, -w1),
			Vector3(x1, y1 - 0.10, 0), Vector3(x0, y0 - 0.10, 0), dye
		)
		builder.quad(
			Vector3(x1, y1, w1), Vector3(x0, y0, w0),
			Vector3(x0, y0 - 0.10, 0), Vector3(x1, y1 - 0.10, 0), dye.darkened(0.08)
		)
	builder.frame = held


## Small regional canoe (montaria) resting by the pier.
static func canoe(builder: MeshBuilder, at: Vector3, yaw: float, color: Color) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis(Vector3.UP, yaw), at)
	var bow: Vector3 = Vector3(2.6, 0.42, 0)
	var stern: Vector3 = Vector3(-2.6, 0.42, 0)
	for side: float in [-1.0, 1.0]:
		var edge: Vector3 = Vector3(0, 0.30, 0.46 * side)
		var aft: Vector3 = Vector3(-1.7, 0, 0) + edge
		var fore: Vector3 = Vector3(1.7, 0, 0) + edge
		var keel: Vector3 = Vector3(0, -0.34, -0.18 * side)
		var gunwale: Array[Vector3] = [stern, aft, fore, bow]
		if side > 0.0:
			gunwale.reverse()
		for i: int in gunwale.size() - 1:
			var a: Vector3 = gunwale[i]
			var b: Vector3 = gunwale[i + 1]
			builder.quad(a, b, b + keel, a + keel, color)
		builder.beam(aft, fore, 0.035, 0.035, 5, Palette.DARK_WOOD)
	for x: float in [-1.1, 0.0, 1.1]:
		builder.box(Vector3(x, 0.16, 0), Vector3(0.34, 0.06, 0.78), Palette.WOOD)
	# Paddle and a basket of produce aboard.
	builder.beam(Vector3(0.4, 0.24, 0.1), Vector3(1.5, 0.30, 0.35), 0.025, 0.025, 5, Palette.WOOD)
	builder.ellipsoid(Vector3(1.62, 0.30, 0.38), Vector3(0.16, 0.03, 0.09), Palette.WOOD, 3, 7)
	builder.prism(Vector3(-0.7, 0.20, 0), 0.24, 0.30, 0.26, 9, Color("b08446"))
	builder.ellipsoid(Vector3(-0.7, 0.48, 0), Vector3(0.24, 0.10, 0.24), Palette.TUCUMA, 4, 8)
	builder.frame = held


## Foam cooler with a coloured lid, fair and boat staple.
static func cooler(builder: MeshBuilder, at: Vector3, lid: Color) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis.IDENTITY, at)
	builder.box(Vector3(0, 0, 0), Vector3(0.62, 0.44, 0.42), Color("e8eef2"))
	builder.box(Vector3(0, 0.44, 0), Vector3(0.66, 0.10, 0.46), lid)
	builder.box(Vector3(0, 0.20, 0.215), Vector3(0.20, 0.07, 0.03), lid.darkened(0.15))
	builder.frame = held


## Fuel/water drum with ribs.
static func drum(builder: MeshBuilder, at: Vector3, color: Color) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis.IDENTITY, at)
	builder.prism(Vector3(0, 0, 0), 0.30, 0.30, 0.88, 12, color)
	for y: float in [0.18, 0.46, 0.74]:
		builder.prism(Vector3(0, y, 0), 0.315, 0.315, 0.055, 12, color.darkened(0.16))
	builder.prism(Vector3(0, 0.88, 0), 0.27, 0.27, 0.035, 12, color.lightened(0.10))
	builder.frame = held


## Coiled mooring rope lying flat.
static func rope_coil(builder: MeshBuilder, at: Vector3) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis.IDENTITY, at)
	for ring: int in 3:
		var radius: float = 0.34 - ring * 0.085
		var y: float = 0.035 + ring * 0.055
		for i: int in 12:
			var a: float = TAU * i / 12.0
			var b: float = TAU * (i + 1) / 12.0
			builder.beam(
				Vector3(cos(a) * radius, y, sin(a) * radius),
				Vector3(cos(b) * radius, y, sin(b) * radius),
				0.032, 0.032, 5, Color("b89862").darkened(ring * 0.08)
			)
	builder.frame = held


## Life ring in red and cream segments, facing +z.
static func life_ring(builder: MeshBuilder, at: Vector3) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis.IDENTITY, at)
	for i: int in 12:
		var a: float = TAU * i / 12.0
		var b: float = TAU * (i + 1) / 12.0
		var dye: Color = Palette.MOSAIC_RED if i % 3 == 0 else Color("f4ecdc")
		builder.beam(
			Vector3(cos(a) * 0.34, sin(a) * 0.34, 0),
			Vector3(cos(b) * 0.34, sin(b) * 0.34, 0),
			0.105, 0.105, 7, dye
		)
	builder.frame = held


## Crate of regional fish on ice: silvery bodies, red fins.
static func fish_crate(builder: MeshBuilder, at: Vector3) -> void:
	crate(builder, at, Vector3(0.95, 0.42, 0.68), Color("dfe9ec"))
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis.IDENTITY, at)
	for i: int in 4:
		var z: float = -0.20 + i * 0.135
		var y: float = 0.46 + (i % 2) * 0.035
		builder.ellipsoid(Vector3(-0.04, y, z), Vector3(0.34, 0.055, 0.062), Color("8fa1ab"), 4, 9)
		builder.prism(Vector3(0.33, y - 0.01, z), 0.085, 0.012, 0.035, 5, Color("b84a39"))
		builder.ellipsoid(Vector3(-0.30, y + 0.025, z + 0.045), Vector3.ONE * 0.016, Color("1a1210"), 3, 6)
	builder.frame = held


## Open sack of farinha with the pale meal heaped on top.
static func sack(builder: MeshBuilder, at: Vector3, color: Color) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis.IDENTITY, at)
	builder.prism(Vector3(0, 0, 0), 0.30, 0.24, 0.58, 9, color)
	builder.prism(Vector3(0, 0.52, 0), 0.26, 0.29, 0.10, 9, color.darkened(0.14))
	builder.ellipsoid(Vector3(0, 0.62, 0), Vector3(0.22, 0.09, 0.22), Color("e6c25c"), 4, 9)
	builder.frame = held


## Market balance: post, beam, hanging pans and a round dial.
static func scale(builder: MeshBuilder, at: Vector3) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis.IDENTITY, at)
	builder.box(Vector3(0, 0, 0), Vector3(0.44, 0.10, 0.34), Palette.IRON)
	builder.beam(Vector3(0, 0.08, 0), Vector3(0, 0.92, 0), 0.035, 0.028, 6, Palette.IRON)
	builder.box(Vector3(0, 0.90, 0), Vector3(1.05, 0.045, 0.045), Palette.GOLD)
	builder.disc(Vector3(0, 0.66, 0.055), 0.15, Palette.WHITE, 14)
	builder.disc(Vector3(0, 0.66, 0.062), 0.115, Palette.SIGN_GREEN, 14)
	builder.beam(Vector3(0, 0.66, 0.07), Vector3(0.07, 0.73, 0.07), 0.012, 0.012, 4, Palette.MOSAIC_RED)
	for side: float in [-1.0, 1.0]:
		var pan: Vector3 = Vector3(side * 0.48, 0.52, 0)
		for corner: Vector2 in [Vector2(-0.13, -0.10), Vector2(0.13, -0.10), Vector2(0, 0.14)]:
			builder.beam(
				Vector3(side * 0.48, 0.90, 0), pan + Vector3(corner.x, 0.03, corner.y),
				0.008, 0.008, 4, Palette.IRON
			)
		builder.prism(pan, 0.19, 0.13, 0.055, 10, Palette.GOLD)
	builder.frame = held


## Toolbox with a hammer and a leaning oar: port work tools.
static func tools(builder: MeshBuilder, at: Vector3) -> void:
	var held: Transform3D = builder.frame
	builder.frame = Transform3D(Basis.IDENTITY, at)
	builder.box(Vector3(0, 0, 0), Vector3(0.58, 0.30, 0.30), Palette.MOSAIC_RED)
	builder.box(Vector3(0, 0.30, 0), Vector3(0.62, 0.07, 0.34), Palette.MOSAIC_RED.darkened(0.18))
	builder.beam(Vector3(-0.16, 0.40, 0), Vector3(0.16, 0.40, 0), 0.025, 0.025, 5, Palette.IRON)
	# Hammer resting on top.
	builder.beam(Vector3(-0.05, 0.42, 0.10), Vector3(0.30, 0.46, 0.16), 0.022, 0.022, 5, Palette.WOOD)
	builder.box(Vector3(0.30, 0.42, 0.16), Vector3(0.16, 0.075, 0.075), Palette.STEEL)
	# Oar leaning against the box.
	builder.beam(Vector3(0.42, 0.0, 0.05), Vector3(0.72, 1.45, 0.05), 0.028, 0.028, 6, Palette.WOOD)
	builder.ellipsoid(Vector3(0.40, 0.10, 0.05), Vector3(0.055, 0.20, 0.025), Palette.WOOD, 4, 7)
	builder.frame = held
