class_name BoatBuilder
extends RefCounted
## The regional Amazonian passenger boat, modelled procedurally in semantic
## parts so visibility and fading can act on each part on its own: Hull,
## MainDeck, UpperDeck, Wheelhouse, Roof, Railings, Stairs, Hammocks, Props,
## NavigationLights and MooringRopes. The bow points east (+x).

const FLOOR: float = PortBuilder.FLOOR
const HULL_TOP: float = PortBuilder.HULL_TOP
const UPPER: float = FLOOR + 2.4
const ROOF_Y: float = UPPER + 2.35
const DECK_X0: float = -9.6
const DECK_X1: float = 6.4
const DECK_HALF: float = 2.35

const TIRE: Color = Color("2b2b2e")
const ROPE: Color = Color("c9a86a")
const FOAM: Color = Color("7e9a96")


## Builds every part under `parent`, in the order above.
static func build(parent: Node3D) -> Dictionary[String, MeshInstance3D]:
	var parts: Dictionary[String, MeshInstance3D] = {}
	var makers: Dictionary[String, Callable] = {
		"Hull": _hull,
		"MainDeck": _main_deck,
		"UpperDeck": _upper_deck,
		"Wheelhouse": _wheelhouse,
		"Roof": _roof,
		"Railings": _railings,
		"Stairs": _stairs,
		"Hammocks": _hammocks,
		"Props": _props,
		"NavigationLights": _navigation_lights,
		"MooringRopes": _mooring_ropes,
	}
	for part_name: String in makers:
		var builder: MeshBuilder = MeshBuilder.new()
		makers[part_name].call(builder)
		var node: MeshInstance3D = builder.instance(part_name)
		parent.add_child(node)
		parts[part_name] = node
	return parts


## Stern-to-bow outline as [x, half beam], with a curved bow.
static func _outline() -> Array[Vector2]:
	return [
		Vector2(-11.0, 1.72), Vector2(-10.2, 2.12), Vector2(-7.0, 2.32),
		Vector2(4.0, 2.32), Vector2(7.5, 2.02), Vector2(9.5, 1.42),
		Vector2(10.7, 0.62), Vector2(11.0, 0.08),
	]


static func _hull(builder: MeshBuilder) -> void:
	var outline: Array[Vector2] = _outline()
	# Painted bands: red below the waterline, white topsides, blue sheer
	# stripe, white bulwark. Each band flares a little more than the last.
	var bands: Array[Vector3] = [
		Vector3(-0.55, 0.15, 0.72), Vector3(0.15, 1.05, 0.86),
		Vector3(1.05, 1.34, 0.95), Vector3(1.34, HULL_TOP, 0.99),
	]
	var colors: Array[Color] = [
		Palette.HULL_RED, Palette.WHITE, Palette.BOAT_BLUE, Palette.WHITE,
	]
	for b: int in bands.size():
		var low: float = bands[b].x
		var high: float = bands[b].y
		var in_low: float = bands[b].z
		var in_high: float = bands[b + 1].z if b + 1 < bands.size() else 1.0
		for i: int in outline.size() - 1:
			var p: Vector2 = outline[i]
			var q: Vector2 = outline[i + 1]
			for side: float in [1.0, -1.0]:
				builder.quad(
					Vector3(p.x, low, side * p.y * in_low),
					Vector3(q.x, low, side * q.y * in_low),
					Vector3(q.x, high, side * q.y * in_high),
					Vector3(p.x, high, side * p.y * in_high), colors[b]
				)
				if side < 0.0:
					# The mirrored quad above faces inward; redraw outward.
					builder.quad(
						Vector3(q.x, low, -q.y * in_low), Vector3(p.x, low, -p.y * in_low),
						Vector3(p.x, high, -p.y * in_high), Vector3(q.x, high, -q.y * in_high),
						colors[b]
					)
		var stern: Vector2 = outline[0]
		builder.quad(
			Vector3(stern.x, low, -stern.y * in_low), Vector3(stern.x, low, stern.y * in_low),
			Vector3(stern.x, high, stern.y * in_high), Vector3(stern.x, high, -stern.y * in_high),
			colors[b]
		)
	# Inner bulwark, wooden cap rail and planked deck following the outline.
	for i: int in outline.size() - 1:
		var p: Vector2 = outline[i]
		var q: Vector2 = outline[i + 1]
		for side: float in [1.0, -1.0]:
			builder.quad(
				Vector3(q.x, FLOOR, side * q.y * 0.96), Vector3(p.x, FLOOR, side * p.y * 0.96),
				Vector3(p.x, HULL_TOP, side * p.y), Vector3(q.x, HULL_TOP, side * q.y),
				Palette.WHITE
			)
			builder.quad(
				Vector3(p.x, HULL_TOP + 0.03, side * (p.y + 0.05)),
				Vector3(q.x, HULL_TOP + 0.03, side * (q.y + 0.05)),
				Vector3(q.x, HULL_TOP + 0.03, side * (q.y - 0.14)),
				Vector3(p.x, HULL_TOP + 0.03, side * (p.y - 0.14)), Palette.DARK_WOOD
			)
		builder.quad(
			Vector3(p.x, FLOOR, p.y * 0.96), Vector3(q.x, FLOOR, q.y * 0.96),
			Vector3(q.x, FLOOR, -q.y * 0.96), Vector3(p.x, FLOOR, -p.y * 0.96), Palette.WOOD
		)
	for i: int in 17:
		var x: float = -10.4 + i * 1.25
		var half: float = _half_beam(x) * 0.94
		builder.box(
			Vector3(x, FLOOR + 0.005, 0), Vector3(0.07, 0.02, half * 2.0), Palette.DARK_WOOD
		)
	# Stem post and stern name board.
	_beam(builder, Vector3(10.55, 0.1, 0), Vector3(11.05, HULL_TOP + 0.25, 0), 0.14, Palette.BOAT_BLUE)
	builder.box(Vector3(-11.02, 1.15, 0), Vector3(0.08, 0.5, 2.2), Palette.BOAT_BLUE)


static func _half_beam(x: float) -> float:
	var outline: Array[Vector2] = _outline()
	for i: int in outline.size() - 1:
		var p: Vector2 = outline[i]
		var q: Vector2 = outline[i + 1]
		if x >= p.x and x <= q.x:
			return lerpf(p.y, q.y, (x - p.x) / maxf(0.001, q.x - p.x))
	return 0.1


static func _main_deck(builder: MeshBuilder) -> void:
	# Pillars carrying the upper deck, with blue feet.
	for x: float in [-9.2, -6.2, -3.2, -0.2, 2.8, 5.8]:
		for side: float in [1.0, -1.0]:
			var z: float = side * 2.08
			builder.box(Vector3(x, FLOOR, z), Vector3(0.16, 0.5, 0.16), Palette.BOAT_BLUE)
			builder.box(
				Vector3(x, FLOOR + 0.5, z), Vector3(0.13, UPPER - FLOOR - 0.5, 0.13), Palette.WHITE
			)
	# Aft cabin block on the main deck, with door and windows.
	builder.box(Vector3(-8.6, FLOOR, 0), Vector3(2.2, 2.25, 3.5), Palette.WHITE)
	_corner_posts(builder, -8.6, FLOOR, 2.2, 3.5, 2.25)
	builder.box(Vector3(-8.6, FLOOR + 2.25, 0), Vector3(2.35, 0.14, 3.65), Palette.BOAT_BLUE, true)
	for turn: int in [0, 2]:
		var mirror: float = 1.0 if turn == 0 else -1.0
		builder.frame = MeshBuilder.facing(Vector3(0, 0, mirror * 1.76), turn)
		for x: float in [-9.15, -8.05]:
			builder.panel(Vector3(x * mirror, FLOOR + 1.15, 0), 0.72, 0.72, Palette.BOAT_BLUE)
			builder.panel(Vector3(x * mirror, FLOOR + 1.22, 0.02), 0.58, 0.58, Palette.GLASS)
	builder.frame = MeshBuilder.facing(Vector3(-9.72, FLOOR, 0), 3)
	for z: float in [-0.95, 0.95]:
		builder.panel(Vector3(z, 1.15, 0), 0.72, 0.72, Palette.BOAT_BLUE)
		builder.panel(Vector3(z, 1.22, 0.02), 0.58, 0.58, Palette.GLASS)
	builder.panel(Vector3(0, 0, 0), 0.8, 1.95, Palette.BOAT_BLUE)
	builder.panel(Vector3(0, 0.06, 0.02), 0.66, 1.82, Palette.DARK_WOOD)
	builder.frame = MeshBuilder.facing(Vector3(-7.48, FLOOR, 0.7), 1)
	builder.panel(Vector3.ZERO, 0.8, 1.95, Palette.BOAT_BLUE)
	builder.panel(Vector3(0, 0.06, 0.02), 0.66, 1.82, Palette.DARK_WOOD)
	builder.frame = Transform3D.IDENTITY
	# Wooden benches along both sides, facing inboard.
	for x: float in [-4.6, -1.6, 1.4, 4.4]:
		for side: float in [1.0, -1.0]:
			_bench(builder, Vector3(x, FLOOR, side * 1.78), side)


static func _bench(builder: MeshBuilder, at: Vector3, side: float) -> void:
	builder.box(at + Vector3(0, 0.45, 0), Vector3(2.2, 0.09, 0.5), Palette.WOOD, true)
	builder.box(at + Vector3(0, 0.78, side * 0.24), Vector3(2.2, 0.42, 0.07), Palette.WOOD, true)
	for dx: float in [-0.95, 0.95]:
		builder.box(at + Vector3(dx, 0, 0), Vector3(0.09, 0.45, 0.44), Palette.DARK_WOOD)


static func _upper_deck(builder: MeshBuilder) -> void:
	var center_x: float = (DECK_X0 + DECK_X1) / 2.0
	var length: float = DECK_X1 - DECK_X0
	# Slab: white underside, blue edge, planked top.
	_chamfered_slab(builder, center_x, UPPER - 0.16, length, DECK_HALF * 2.0, 0.16, Palette.WHITE, 0.85)
	_chamfered_slab(builder, center_x, UPPER - 0.05, length + 0.12, DECK_HALF * 2.0 + 0.12, 0.1, Palette.BOAT_BLUE, 0.9)
	_chamfered_slab(builder, center_x, UPPER + 0.02, length - 0.2, DECK_HALF * 2.0 - 0.2, 0.05, Palette.WOOD, 0.8)
	for i: int in 13:
		builder.box(
			Vector3(DECK_X0 + 0.7 + i * 1.22, UPPER + 0.05, 0),
			Vector3(0.06, 0.02, DECK_HALF * 2.0 - 0.3), Palette.DARK_WOOD
		)
	# Aft cabins with windows, portholes and a door to the open deck.
	builder.box(Vector3(-6.6, UPPER, 0), Vector3(5.4, 2.2, 3.5), Palette.WHITE)
	_corner_posts(builder, -6.6, UPPER, 5.4, 3.5, 2.2)
	builder.box(Vector3(-6.6, UPPER + 2.2, 0), Vector3(5.55, 0.13, 3.65), Palette.BOAT_BLUE, true)
	for turn: int in [0, 2]:
		var mirror: float = 1.0 if turn == 0 else -1.0
		builder.frame = MeshBuilder.facing(Vector3(0, 0, mirror * 1.76), turn)
		for x: float in [-8.6, -7.3, -6.0, -4.7]:
			builder.panel(Vector3(x * mirror, UPPER + 1.1, 0), 0.8, 0.85, Palette.BOAT_BLUE)
			builder.panel(Vector3(x * mirror, UPPER + 1.18, 0.02), 0.66, 0.69, Palette.GLASS)
		builder.disc(Vector3(-3.95 * mirror, UPPER + 1.45, 0.01), 0.21, Palette.BOAT_BLUE)
		builder.disc(Vector3(-3.95 * mirror, UPPER + 1.45, 0.03), 0.15, Palette.GLASS)
	builder.frame = MeshBuilder.facing(Vector3(-9.32, UPPER, 0), 3)
	for z: float in [-1.0, 0.0, 1.0]:
		builder.panel(Vector3(z, 1.1, 0), 0.8, 0.85, Palette.BOAT_BLUE)
		builder.panel(Vector3(z, 1.18, 0.02), 0.66, 0.69, Palette.GLASS)
	builder.frame = MeshBuilder.facing(Vector3(-3.88, UPPER, -0.8), 1)
	builder.panel(Vector3.ZERO, 0.8, 1.95, Palette.BOAT_BLUE)
	builder.panel(Vector3(0, 0.06, 0.02), 0.66, 1.82, Palette.DARK_WOOD)
	builder.frame = Transform3D.IDENTITY
	# Open-deck benches between cabin and wheelhouse.
	for x: float in [-2.2, 0.6]:
		for side: float in [1.0, -1.0]:
			_bench(builder, Vector3(x, UPPER + 0.05, side * 1.85), side)


static func _wheelhouse(builder: MeshBuilder) -> void:
	builder.box(Vector3(4.5, UPPER, 0), Vector3(3.1, 2.2, 3.5), Palette.WHITE)
	_corner_posts(builder, 4.5, UPPER, 3.1, 3.5, 2.2)
	builder.box(Vector3(4.5, UPPER + 2.2, 0), Vector3(3.25, 0.13, 3.65), Palette.BOAT_BLUE, true)
	# Slanted glass front and side windows.
	builder.frame = Transform3D(
		Basis(Vector3(0, 0, 1), -0.32) * Basis(Vector3.UP, PI / 2.0),
		Vector3(6.02, UPPER + 1.05, 0)
	)
	builder.panel(Vector3.ZERO, 3.1, 1.0, Palette.BOAT_BLUE)
	builder.panel(Vector3(0, 0.07, 0.02), 2.94, 0.86, Palette.GLASS)
	for dx: float in [-1.0, 0.0, 1.0]:
		builder.panel(Vector3(dx, 0.02, 0.04), 0.09, 0.96, Palette.WHITE)
	builder.frame = Transform3D.IDENTITY
	for turn: int in [0, 2]:
		var mirror: float = 1.0 if turn == 0 else -1.0
		builder.frame = MeshBuilder.facing(Vector3(0, 0, mirror * 1.76), turn)
		for x: float in [3.8, 5.2]:
			builder.panel(Vector3(x * mirror, UPPER + 1.1, 0), 0.95, 0.85, Palette.BOAT_BLUE)
			builder.panel(Vector3(x * mirror, UPPER + 1.18, 0.02), 0.81, 0.69, Palette.GLASS)
	builder.frame = MeshBuilder.facing(Vector3(2.93, UPPER, 0.8), 3)
	builder.panel(Vector3.ZERO, 0.8, 1.95, Palette.BOAT_BLUE)
	builder.panel(Vector3(0, 0.06, 0.02), 0.66, 1.82, Palette.DARK_WOOD)
	builder.frame = Transform3D.IDENTITY
	# Ship's wheel silhouette behind the glass.
	builder.frame = MeshBuilder.facing(Vector3(5.55, UPPER + 1.25, 0), 1)
	builder.disc(Vector3.ZERO, 0.34, Palette.DARK_WOOD)
	builder.disc(Vector3(0, 0, 0.02), 0.24, Palette.GLASS)
	builder.frame = Transform3D.IDENTITY


static func _roof(builder: MeshBuilder) -> void:
	var center_x: float = (DECK_X0 + DECK_X1) / 2.0 - 0.1
	var length: float = DECK_X1 - DECK_X0 + 0.7
	# Supports at the open-deck corners and amidships.
	for x: float in [-9.3, -3.6, 2.6, 6.1]:
		for side: float in [1.0, -1.0]:
			builder.box(
				Vector3(x, UPPER, side * 2.18), Vector3(0.12, ROOF_Y - UPPER, 0.12), Palette.WHITE
			)
	# Slab with blue fascia, white top and a shallow raised centre.
	_chamfered_slab(builder, center_x, ROOF_Y, length, 5.15, 0.14, Palette.BOAT_BLUE, 1.05)
	_chamfered_slab(builder, center_x, ROOF_Y + 0.14, length - 0.25, 4.9, 0.1, Palette.WHITE, 0.95)
	_chamfered_slab(builder, center_x, ROOF_Y + 0.24, length - 3.5, 2.2, 0.16, Palette.WHITE, 0.75)
	_chamfered_slab(builder, center_x, ROOF_Y + 0.4, length - 3.5, 0.5, 0.06, Palette.BOAT_BLUE, 0.24)
	for i: int in 9:
		builder.box(
			Vector3(DECK_X0 + 0.6 + i * 1.95, ROOF_Y + 0.245, 0),
			Vector3(0.09, 0.02, 4.85), Palette.BOAT_BLUE
		)
	_chamfered_slab(builder, center_x, ROOF_Y - 0.06, length + 0.06, 5.18, 0.05, Palette.BOAT_BLUE, 1.05)
	# Funnel aft, mast and flag forward.
	builder.prism(Vector3(-7.6, ROOF_Y + 0.2, 0), 0.34, 0.3, 1.15, 10, Palette.BOAT_BLUE)
	builder.prism(Vector3(-7.6, ROOF_Y + 1.2, 0), 0.32, 0.32, 0.18, 10, Palette.HULL_RED)
	builder.prism(Vector3(5.2, ROOF_Y + 0.2, 0), 0.06, 0.04, 2.3, 6, Palette.STEEL)
	_beam(builder, Vector3(5.2, ROOF_Y + 2.35, 0), Vector3(4.35, ROOF_Y + 2.05, 0), 0.05, Palette.MOSAIC_RED)
	_beam(builder, Vector3(4.35, ROOF_Y + 2.05, 0), Vector3(4.35, ROOF_Y + 1.72, 0), 0.05, Palette.WHITE)
	_beam(builder, Vector3(4.35, ROOF_Y + 1.72, 0), Vector3(5.2, ROOF_Y + 1.95, 0), 0.05, Palette.MOSAIC_RED)


static func _railings(builder: MeshBuilder) -> void:
	# Upper deck perimeter, with a gap where the stairs arrive aft.
	for side: float in [1.0, -1.0]:
		_rail(builder, Vector3(-7.6, UPPER, side * 2.28), Vector3(DECK_X1 - 0.05, UPPER, side * 2.28))
		_rail(builder, Vector3(DECK_X0 + 0.05, UPPER, side * 2.28), Vector3(-9.0, UPPER, side * 2.28))
	_rail(builder, Vector3(DECK_X1 - 0.05, UPPER, -2.28), Vector3(DECK_X1 - 0.05, UPPER, 2.28))
	_rail(builder, Vector3(DECK_X0 + 0.05, UPPER, -2.28), Vector3(DECK_X0 + 0.05, UPPER, 2.28))
	# Bow deck rail on the main deck, ahead of the upper slab.
	for side: float in [1.0, -1.0]:
		_rail(builder, Vector3(6.4, HULL_TOP, side * 2.1), Vector3(9.3, HULL_TOP, side * 1.25))
		_rail(builder, Vector3(9.3, HULL_TOP, side * 1.25), Vector3(10.6, HULL_TOP, side * 0.45))


static func _rail(builder: MeshBuilder, from: Vector3, to: Vector3) -> void:
	var length: float = from.distance_to(to)
	var posts: int = maxi(2, int(length / 1.4) + 1)
	for i: int in posts:
		var at: Vector3 = from.lerp(to, float(i) / float(posts - 1))
		builder.box(at, Vector3(0.07, 0.95, 0.07), Palette.WHITE)
	_beam(builder, from + Vector3(0, 0.95, 0), to + Vector3(0, 0.95, 0), 0.08, Palette.BOAT_BLUE)
	_beam(builder, from + Vector3(0, 0.55, 0), to + Vector3(0, 0.55, 0), 0.05, Palette.WHITE)


static func _stairs(builder: MeshBuilder) -> void:
	# Aft stair from the main deck to the upper deck, along the south side.
	var steps: int = 9
	var rise: float = (UPPER - FLOOR) / steps
	for i: int in steps:
		builder.box(
			Vector3(-10.3 + i * 0.34, FLOOR + i * rise, 1.72),
			Vector3(0.38, 0.09, 0.95), Palette.WOOD, true
		)
	_beam(
		builder, Vector3(-10.55, FLOOR + 0.1, 1.28), Vector3(-7.35, UPPER + 0.05, 1.28),
		0.09, Palette.DARK_WOOD
	)
	_beam(
		builder, Vector3(-10.55, FLOOR + 0.95, 1.28), Vector3(-7.35, UPPER + 0.95, 1.28),
		0.07, Palette.BOAT_BLUE
	)
	for i: int in 4:
		var t: float = i / 3.0
		var at: Vector3 = Vector3(lerpf(-10.5, -7.45, t), lerpf(FLOOR, UPPER, t), 1.28)
		builder.box(at, Vector3(0.06, 0.95, 0.06), Palette.WHITE)


static func _hammocks(builder: MeshBuilder) -> void:
	var colors: Array[Color] = [
		Palette.MOSAIC_RED, Palette.MOSAIC_YELLOW, Palette.MOSAIC_BLUE,
		Palette.MOSAIC_GREEN, Palette.MOSAIC_RED, Palette.MOSAIC_BLUE,
	]
	var index: int = 0
	for side: float in [1.0, -1.0]:
		for x: float in [-4.7, -1.7, 1.3]:
			_hammock(builder, Vector3(x, FLOOR + 1.62, side * 1.15), colors[index])
			index += 1


## A hammock slung fore-and-aft, ropes tied to the nearest pillars.
static func _hammock(builder: MeshBuilder, center: Vector3, color: Color) -> void:
	var half_length: float = 1.35
	var previous: Vector3 = center + Vector3(-half_length, 0, 0)
	for i: int in range(1, 9):
		var t: float = i / 8.0
		var point: Vector3 = center + Vector3(
			lerpf(-half_length, half_length, t), -sin(t * PI) * 0.62, 0
		)
		var half_width: float = 0.1 + sin(t * PI) * 0.34
		var stripe: Color = color if i % 2 == 0 else color.darkened(0.18)
		builder.quad(
			previous + Vector3(0, 0, -half_width), previous + Vector3(0, 0, half_width),
			point + Vector3(0, 0, half_width), point + Vector3(0, 0, -half_width), stripe
		)
		builder.quad(
			point + Vector3(0, -0.03, -half_width), point + Vector3(0, -0.03, half_width),
			previous + Vector3(0, -0.03, half_width), previous + Vector3(0, -0.03, -half_width),
			stripe.darkened(0.25)
		)
		previous = point
	for end: float in [-1.0, 1.0]:
		var knot: Vector3 = center + Vector3(end * half_length, 0, 0)
		var pillar: Vector3 = Vector3(
			center.x + end * 1.5, FLOOR + 1.95, signf(center.z) * 2.08
		)
		_beam(builder, knot, pillar, 0.035, ROPE)
		_beam(builder, knot + Vector3(0, 0, 0.18), pillar, 0.03, ROPE)
		_beam(builder, knot + Vector3(0, 0, -0.18), pillar, 0.03, ROPE)


static func _props(builder: MeshBuilder) -> void:
	# Tire fenders along both sides.
	for x: float in [-8.5, -5.0, -1.5, 2.0, 5.5, 8.2]:
		for side: float in [1.0, -1.0]:
			var z: float = side * (_half_beam(x) + 0.04)
			var turn: int = 0 if side > 0.0 else 2
			builder.frame = MeshBuilder.facing(Vector3(x, 0.72, z), turn)
			builder.disc(Vector3.ZERO, 0.34, TIRE, 12)
			builder.disc(Vector3(0, 0, 0.03), 0.17, Palette.WHITE, 12)
			builder.disc(Vector3(0, 0, 0.05), 0.1, TIRE, 10)
	builder.frame = Transform3D.IDENTITY
	# Life rings on the upper cabin and wheelhouse walls.
	for at: Vector3 in [Vector3(-6.6, UPPER + 1.55, 1.82), Vector3(4.5, UPPER + 1.55, -1.82)]:
		var turn: int = 0 if at.z > 0.0 else 2
		builder.frame = MeshBuilder.facing(at, turn)
		builder.disc(Vector3.ZERO, 0.34, Palette.WHITE, 14)
		for i: int in 4:
			var angle: float = TAU * i / 4.0 + PI / 4.0
			builder.panel(
				Vector3(cos(angle) * 0.27, sin(angle) * 0.27 - 0.09, 0.03), 0.17, 0.18,
				Palette.MOSAIC_RED
			)
		builder.disc(Vector3(0, 0, 0.05), 0.17, Palette.GLASS, 12)
	builder.frame = Transform3D.IDENTITY
	# Cargo aft on the main deck: crates, barrels and a coiled rope.
	builder.box(Vector3(-5.6, FLOOR, -1.55), Vector3(0.9, 0.9, 0.9), Palette.WOOD)
	builder.box(Vector3(-5.6, FLOOR + 0.9, -1.55), Vector3(0.7, 0.7, 0.7), Palette.DARK_WOOD)
	builder.box(Vector3(-4.55, FLOOR, -1.6), Vector3(0.8, 0.65, 0.8), Palette.WOOD)
	for at: Vector3 in [Vector3(6.9, FLOOR, -1.5), Vector3(7.7, FLOOR, -1.35)]:
		builder.prism(at, 0.32, 0.32, 0.85, 10, Palette.BOAT_BLUE)
		builder.prism(at + Vector3(0, 0.4, 0), 0.34, 0.34, 0.08, 10, Palette.WHITE)
	builder.frame = Transform3D(Basis(Vector3.RIGHT, -PI / 2.0), Vector3(7.3, FLOOR + 0.04, 1.45))
	builder.disc(Vector3.ZERO, 0.42, ROPE, 14)
	builder.disc(Vector3(0, 0, 0.03), 0.26, Palette.WOOD, 12)
	builder.frame = Transform3D.IDENTITY
	# Bow cleats.
	for side: float in [1.0, -1.0]:
		builder.box(Vector3(9.6, HULL_TOP, side * 0.85), Vector3(0.5, 0.12, 0.14), Palette.STEEL)
		builder.box(Vector3(-10.4, HULL_TOP, side * 1.35), Vector3(0.5, 0.12, 0.14), Palette.STEEL)


static func _navigation_lights(builder: MeshBuilder) -> void:
	# Red to port, green to starboard, white at the masthead.
	builder.box(Vector3(6.15, UPPER + 2.05, -1.85), Vector3(0.16, 0.22, 0.16), Palette.MOSAIC_RED)
	builder.box(Vector3(6.15, UPPER + 2.05, 1.85), Vector3(0.16, 0.22, 0.16), Palette.MOSAIC_GREEN)
	builder.box(Vector3(5.2, ROOF_Y + 2.5, 0), Vector3(0.15, 0.2, 0.15), Palette.LAMP_GLOW)
	builder.box(Vector3(-11.05, HULL_TOP + 0.35, 0), Vector3(0.14, 0.18, 0.14), Palette.LAMP_GLOW)


static func _mooring_ropes(builder: MeshBuilder) -> void:
	# Sagging lines from the cleats toward the pier side; hidden under way.
	for from: Vector3 in [Vector3(9.6, HULL_TOP + 0.1, -0.85), Vector3(-10.4, HULL_TOP + 0.1, -1.35)]:
		var to: Vector3 = from + Vector3(signf(from.x) * 2.2, -1.5, -2.6)
		var previous: Vector3 = from
		for i: int in range(1, 7):
			var t: float = i / 6.0
			var point: Vector3 = from.lerp(to, t) + Vector3(0, -sin(t * PI) * 0.35, 0)
			_beam(builder, previous, point, 0.045, ROPE)
			previous = point


## Broken foam dispersing astern in a V. Patches grow, separate and fade
## with distance; nothing runs in a continuous line along the hull.
static func wake(builder: MeshBuilder) -> void:
	var foam: Color = Color("d9e6dd")
	# The two arms of the V, opening from the stern quarters.
	for side: float in [1.0, -1.0]:
		for i: int in 18:
			if i > 5 and i % 4 == 3:
				continue
			var t: float = i / 17.0
			var jitter: float = sin(i * 12.9898 + side * 4.7) * 0.22
			var center: Vector3 = Vector3(
				-10.7 - t * 17.5, 0.20, side * (0.8 + t * 6.1) + jitter
			)
			_foam_patch(
				builder, center, 0.55 + t * 1.25, 0.24 + t * 0.55,
				side * 0.34 + jitter * 0.18, foam.darkened(0.38 + t * 0.40)
			)
	# Short broken flecks where the bow and hull sides push water aside.
	for side: float in [1.0, -1.0]:
		for i: int in 9:
			if i % 3 == 2:
				continue
			var x: float = 8.8 - i * 2.25
			var center: Vector3 = Vector3(
				x, 0.20, side * (_half_beam(x) + 0.38 + sin(i * 5.3) * 0.08)
			)
			_foam_patch(
				builder, center, 0.8, 0.22, side * 0.10,
				foam.darkened(0.34 + 0.05 * (i % 2))
			)


## One flat foam fleck, drawn both ways so it reads from either bank.
static func _foam_patch(
	builder: MeshBuilder, center: Vector3, length: float, width: float,
	angle: float, color: Color
) -> void:
	var along: Vector3 = Vector3(cos(angle), 0, sin(angle)) * length * 0.5
	var across: Vector3 = Vector3(-sin(angle), 0, cos(angle)) * width * 0.5
	# Tapered ends keep a fleck from reading as a painted dash.
	var a: Vector3 = center - along - across * 0.68
	var b: Vector3 = center + along - across
	var c: Vector3 = center + along + across
	var d: Vector3 = center - along + across * 0.68
	builder.quad(a, b, c, d, color)
	builder.quad(d, c, b, a, color)


## A slab with cut corners, so deck and roof silhouettes read less boxy.
static func _chamfered_slab(
	builder: MeshBuilder, center_x: float, base_y: float, length: float,
	width: float, height: float, color: Color, chamfer: float
) -> void:
	var lx: float = length * 0.5
	var wz: float = width * 0.5
	var cut: float = minf(chamfer, minf(lx, wz) * 0.9)
	var outline: Array[Vector2] = [
		Vector2(-lx + cut, wz), Vector2(lx - cut, wz), Vector2(lx, wz - cut),
		Vector2(lx, -wz + cut), Vector2(lx - cut, -wz), Vector2(-lx + cut, -wz),
		Vector2(-lx, -wz + cut), Vector2(-lx, wz - cut),
	]
	var center_top: Vector3 = Vector3(center_x, base_y + height, 0)
	var center_bottom: Vector3 = Vector3(center_x, base_y, 0)
	for i: int in outline.size():
		var a: Vector2 = outline[i]
		var b: Vector2 = outline[(i + 1) % outline.size()]
		var low_a: Vector3 = Vector3(center_x + a.x, base_y, a.y)
		var low_b: Vector3 = Vector3(center_x + b.x, base_y, b.y)
		var high_a: Vector3 = low_a + Vector3.UP * height
		var high_b: Vector3 = low_b + Vector3.UP * height
		builder.triangle(center_top, high_a, high_b, color)
		builder.triangle(center_bottom, low_b, low_a, color)
		builder.quad(low_a, low_b, high_b, high_a, color)


## Slim rounded posts over a cabin block's vertical corners.
static func _corner_posts(
	builder: MeshBuilder, center_x: float, base_y: float, length: float,
	width: float, height: float
) -> void:
	for dx: float in [-length * 0.5, length * 0.5]:
		for dz: float in [-width * 0.5, width * 0.5]:
			builder.prism(
				Vector3(center_x + dx, base_y, dz), 0.17, 0.15, height, 8, Palette.WHITE
			)


## A square beam between two points, for rails, ropes and stringers.
static func _beam(
	builder: MeshBuilder, from: Vector3, to: Vector3, thickness: float, color: Color
) -> void:
	var axis: Vector3 = (to - from).normalized()
	var side: Vector3 = axis.cross(Vector3.UP)
	if side.length() < 0.01:
		side = axis.cross(Vector3.RIGHT)
	side = side.normalized() * thickness / 2.0
	var up: Vector3 = side.cross(axis).normalized() * thickness / 2.0
	var corners: Array[Vector3] = [
		from + side + up, from - side + up, from - side - up, from + side - up,
		to + side + up, to - side + up, to - side - up, to + side - up,
	]
	builder.quad(corners[0], corners[1], corners[5], corners[4], color)
	builder.quad(corners[1], corners[2], corners[6], corners[5], color)
	builder.quad(corners[2], corners[3], corners[7], corners[6], color)
	builder.quad(corners[3], corners[0], corners[4], corners[7], color)
