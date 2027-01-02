class_name WaterfrontPromenade
extends RefCounted
## Furniture and vegetation are set back from the street routes and gangway.

const RAIL_MESH_SPANS: int = 6
const RAIL_EDGES: Array[Vector2] = [Vector2(-47.5, 25.25), Vector2(28.75, 47.5)]
const IRON: Color = Color("315848")
const WOOD: Color = Color("a36b42")
const TRUNK: Color = Color("77634c")
const LEAVES: Array[Color] = [Color("476639"), Color("637f37"), Color("34614c"), Color("718b42")]


static func steps(builder: MeshBuilder) -> Array[Callable]:
	builder.casts_shadow = true
	return [
		_bench.bind(builder, -27.4), _bench.bind(builder, -35.2), _bench.bind(builder, 18.7),
		_planter.bind(builder, Vector3(-10.8, 0, 39.02), 0.92),
		_planter.bind(builder, Vector3(-25.6, 0, 38.88), 1.0),
		_planter.bind(builder, Vector3(8.15, 0, 38.94), 0.88),
		_streamers.bind(builder),
	]


## Individual crowns can drop out of the camera and shadow frusta along the long quay.
static func vegetation_steps(parent: Node3D) -> Array[Callable]:
	var result: Array[Callable] = []
	var props: Array[Vector2] = WorldLayout.props(WorldLayout.TREES, WorldLayout.CHUNK_WATERFRONT)
	for i: int in props.size():
		result.append(_tree.bind(parent, props[i], i))
	return result


static func _tree(parent: Node3D, spot: Vector2, index: int) -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	builder.casts_shadow = true
	if spot.y > 37.0:
		_palm(builder, spot, index)
	else:
		_shade_tree(builder, spot, index)
	GroundDetail.collar(builder, Vector3(spot.x, 0, spot.y), 0.30 if spot.y > 37.0 else 0.38)
	parent.add_child(builder.instance("QuayTree%d" % index))


## Several short batches keep off-camera spans out of the color and shadow passes.
static func rail_steps(parent: Node3D) -> Array[Callable]:
	var result: Array[Callable] = [_coping.bind(parent)]
	for edge: Vector2 in RAIL_EDGES:
		var spans: int = roundi((edge.y - edge.x) / 2.6)
		var step: float = (edge.y - edge.x) / spans
		for first: int in range(0, spans, RAIL_MESH_SPANS):
			var count: int = mini(RAIL_MESH_SPANS, spans - first)
			result.append(_rail.bind(parent, edge.x + first * step, step, count, first + count == spans))
	return result


static func _coping(parent: Node3D) -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	for edge: Vector2 in RAIL_EDGES:
		builder.box(Vector3((edge.x + edge.y) * 0.5, 0.015, WorldLayout.GROUND.end.y - 0.22),
			Vector3(edge.y - edge.x, 0.061, 0.40), Palette.COBBLE.lightened(0.18))
	parent.add_child(builder.instance("QuayCoping"))


static func _rail(parent: Node3D, start: float, step: float, spans: int, end_post: bool) -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	builder.casts_shadow = true
	var z: float = WorldLayout.GROUND.end.y - 0.22
	for i: int in spans + int(end_post):
		var x: float = start + i * step
		builder.box(Vector3(x, 0.022, z), Vector3(0.24, 0.17, 0.26), Color("a59782"))
		builder.prism(Vector3(x, 0.16, z), 0.064, 0.041, 0.80, 6, IRON)
		builder.prism(Vector3(x, 0.95, z), 0.079, 0.03, 0.10, 6, IRON.lightened(0.12))
		if i == spans:
			continue
		for bar: int in 3:
			builder.box(Vector3(x + (bar + 1) * step / 4.0, 0.24, z), Vector3(0.032, 0.62, 0.032), IRON)
		for y: float in [0.28, 0.86]:
			builder.box(Vector3(x + step * 0.5, y, z), Vector3(step, 0.052, 0.052), IRON, true)
		var center: Vector3 = Vector3(x + step * 0.5, 0.56, z)
		for direction: float in [-1.0, 1.0]:
			var spread: Vector3 = Vector3(step * 0.29, direction * 0.22, 0)
			builder.beam(center - spread, center + spread, 0.020, 0.020, 4, IRON)
	parent.add_child(builder.instance("QuayRail%d" % roundi(start + 48.0)))


static func _bench(builder: MeshBuilder, x: float) -> void:
	builder.frame = Transform3D(Basis.IDENTITY, Vector3(x, 0, 39.0))
	for side: float in [-0.81, 0.81]:
		builder.box(Vector3(side, 0, 0), Vector3(0.18, 0.43, 0.46), Color("827b6d"))
		builder.box(Vector3(side, 0.36, 0.193), Vector3(0.042, 0.42, 0.046), IRON)
	for i: int in 4:
		builder.box(Vector3(0, 0.435, (i - 1.5) * 0.119), Vector3(2.16, 0.06, 0.109), WOOD.lightened(0.04 + i * 0.019))
	for i: int in 2:
		builder.box(Vector3(0, 0.60 + i * 0.11, 0.20), Vector3(2.12, 0.09, 0.066), WOOD)


static func _palm(builder: MeshBuilder, spot: Vector2, index: int) -> void:
	builder.frame = Transform3D(Basis(Vector3.UP, index * 1.83), Vector3(spot.x, 0, spot.y))
	var height: float = 4.7 + 0.51 * sin(index * 2.4)
	var sway: float = 0.42 + 0.18 * cos(index * 1.6)
	var base: Vector3 = Vector3.ZERO
	for section: int in 9:
		var t: float = (section + 1) / 9.0
		var next: Vector3 = Vector3(sway * t * t, height * t, 0.021 * section)
		var radius: float = lerpf(0.19, 0.075, t)
		builder.beam(base, next, radius + 0.013, radius, 8, TRUNK.lightened(0.08 * sin(section * 1.7)))
		builder.beam(base, base.lerp(next, 0.09), radius + 0.018, radius + 0.012, 8, TRUNK.darkened(0.16))
		base = next
	builder.ellipsoid(base - Vector3(0, 0.06, 0), Vector3(0.29, 0.28, 0.245), LEAVES[0], 4, 9)
	for i: int in 11:
		var angle: float = i * TAU / 11.0 + sin(i * 0.84) * 0.14
		var reach: float = 1.72 + 0.58 * absf(sin(i * 1.54 + index))
		var rise: float = 0.44 + 0.54 * absf(cos(i * 1.7))
		_frond(builder, base, angle, reach, rise, LEAVES[i % LEAVES.size()])


static func _frond(
	builder: MeshBuilder, root: Vector3, angle: float, reach: float, rise: float, color: Color
) -> void:
	var along: Vector3 = Vector3(cos(angle), 0, sin(angle))
	var across: Vector3 = Vector3(-along.z, 0, along.x)
	var last: Vector3 = root
	for pin: int in 8:
		var t: float = (pin + 1) / 8.0
		var point: Vector3 = root + along * (reach * t) + Vector3.UP * (sin(PI * t) * rise - 0.73 * t * t)
		var width: Vector3 = across * lerpf(0.035, 0.004, t)
		var rib: Color = color.darkened(0.12)
		builder.quad(last - width, last + width, point + width, point - width, rib)
		builder.quad(point - width, point + width, last + width, last - width, rib)
		for side: float in [-1.0, 1.0]:
			var spread: float = sin(PI * t) * 0.69 + 0.09
			var tip: Vector3 = point + across * side * spread + along * (0.22 + t * 0.34)
			tip.y -= spread * 0.56 + t * 0.15
			_leaf(builder, point, tip, along * (spread * 0.23), color.lightened(0.027 * sin(pin * 2.7)))
		last = point


static func _leaf(builder: MeshBuilder, from: Vector3, tip: Vector3, width: Vector3, color: Color) -> void:
	var middle: Vector3 = from.lerp(tip, 0.48)
	var rib: Vector3 = middle + Vector3.UP * (0.03 + width.length() * 0.23)
	var a: Vector3 = middle + width
	var b: Vector3 = middle - width
	builder.quad(from, rib, tip, a, color)
	builder.quad(a, tip, rib, from, color.darkened(0.12))
	builder.quad(b, tip, rib, from, color.lightened(0.06))
	builder.quad(from, rib, tip, b, color.darkened(0.17))


static func _planter(builder: MeshBuilder, at: Vector3, size: float) -> void:
	builder.frame = Transform3D(Basis(Vector3.UP, at.x * 0.42).scaled(Vector3.ONE * size), at)
	var clay: Color = Color("a85f43")
	builder.prism(Vector3.ZERO, 0.28, 0.41, 0.53, 12, clay)
	builder.prism(Vector3(0, 0.48, 0), 0.416, 0.43, 0.077, 12, clay.lightened(0.12))
	builder.prism(Vector3(0, 0.55, 0), 0.38, 0.36, 0.007, 12, Color("5b4936"))
	for i: int in 11:
		var angle: float = TAU * i / 11.0
		var along: Vector3 = Vector3(cos(angle), 0, sin(angle))
		var across: Vector3 = Vector3(-along.z, 0, along.x)
		var base: Vector3 = along * 0.05 + Vector3.UP * 0.54
		var shoulder: Vector3 = base + along * (0.19 + i % 3 * 0.12) + Vector3.UP * (0.72 + absf(sin(i * 1.7)) * 0.32)
		builder.beam(base, shoulder, 0.025, 0.014, 5, LEAVES[2])
		_leaf(builder, base.lerp(shoulder, 0.53),
			shoulder + along * 0.44 + Vector3.UP * (0.16 * sin(i * 2.7)), across * 0.155, LEAVES[i % 4])
		if i % 4 == 0:
			_leaf(builder, shoulder - Vector3.UP * 0.06, shoulder + along * 0.10 + Vector3.UP * 0.33,
				across * 0.067, Color("c75b33"))


static func _shade_tree(builder: MeshBuilder, at: Vector2, index: int) -> void:
	builder.frame = Transform3D(Basis(Vector3.UP, index * 2.03), Vector3(at.x, 0, at.y))
	builder.beam(Vector3.ZERO, Vector3(0.10, 2.55, 0.12), 0.28, 0.17, 9, TRUNK.darkened(0.1))
	for i: int in 8:
		var angle: float = TAU * i / 8.0
		var reach: float = 1.05 + 0.55 * absf(cos(i * 1.7))
		var top: Vector3 = Vector3(cos(angle) * reach, 3.34 + 0.92 * sin(i * 1.65), sin(angle) * reach)
		builder.beam(Vector3(0.10, 2.18, 0.12), top, 0.105, 0.036, 7, TRUNK)
		var dye: Color = LEAVES[i % 4]
		builder.ellipsoid(top, Vector3(1.11, 0.65, 1.01), dye, 4, 9)
		builder.ellipsoid(top + Vector3(0.22, 0.42, 0.14), Vector3(0.76, 0.78, 0.81), dye.lightened(0.06), 4, 9)


static func _streamers(builder: MeshBuilder) -> void:
	builder.frame = Transform3D.IDENTITY
	var start: Vector3 = Vector3(-33.2, 4.63, 26.16)
	var finish: Vector3 = Vector3(-31.82, 4.12, 38.6)
	var last: Vector3 = start
	var dyes: Array[Color] = [Color("a84b3d"), Color("35658a"), Color("e4ba67"), Color("3e7a6d")]
	for i: int in 23:
		var t: float = (i + 1) / 23.0
		var point: Vector3 = start.lerp(finish, t) - Vector3.UP * (sin(t * PI) * 0.53)
		builder.beam(last, point, 0.012, 0.012, 4, Color("77715b"))
		var a: Vector3 = last.lerp(point, 0.16)
		var b: Vector3 = last.lerp(point, 0.85)
		var tail: Vector3 = a.lerp(b, 0.62) + Vector3(0.063 * sin(i * 2.6), -0.46, 0.055)
		builder.triangle(a, b, tail, dyes[i % dyes.size()])
		builder.triangle(b, a, tail, dyes[i % dyes.size()].darkened(0.13))
		last = point
