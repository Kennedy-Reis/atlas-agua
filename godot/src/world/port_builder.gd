class_name PortBuilder
extends RefCounted
## Floating pier and the white regional riverboat with blue trim.

const BOAT_HALF_LENGTH: float = 11.0
const HULL_TOP: float = 1.75
const FLOOR: float = WorldLayout.DECK_Y - WorldLayout.WATER_Y


static func pier(builder: MeshBuilder, parent: Node3D) -> void:
	builder.frame = Transform3D.IDENTITY
	var gangway: Rect2 = WorldLayout.GANGWAY
	var y: float = WorldLayout.PIER_Y
	var west: float = gangway.position.x
	var east: float = gangway.end.x
	var near: float = gangway.position.y
	var far: float = gangway.end.y
	builder.quad(
		Vector3(west, y, far), Vector3(east, y, far), Vector3(east, 0, near), Vector3(west, 0, near),
		Palette.WOOD
	)
	for i: int in 9:
		var at: float = (i + 0.5) / 9.0
		builder.box(
			Vector3((west + east) / 2.0, lerpf(0.0, y, at) - 0.02, lerpf(near, far, at)),
			Vector3(east - west, 0.06, 0.12), Palette.DARK_WOOD
		)
	for x: float in [west + 0.06, east - 0.06]:
		for i: int in 5:
			var at: float = i / 4.0
			builder.box(
				Vector3(x, lerpf(0.0, y, at), lerpf(near, far, at)), Vector3(0.1, 1.0, 0.1), Palette.GOLD
			)
		builder.quad(
			Vector3(x, y + 1.0, far), Vector3(x, y + 0.88, far), Vector3(x, 0.88, near),
			Vector3(x, 1.0, near), Palette.GOLD
		)
		builder.quad(
			Vector3(x, 1.0, near), Vector3(x, 0.88, near), Vector3(x, y + 0.88, far),
			Vector3(x, y + 1.0, far), Palette.GOLD
		)
	var deck: Rect2 = WorldLayout.PONTOON
	var middle: Vector2 = deck.get_center()
	builder.box(
		Vector3(middle.x, y - 0.25, middle.y), Vector3(deck.size.x, 0.25, deck.size.y), Palette.WOOD
	)
	for i: int in 16:
		builder.box(
			Vector3(deck.position.x + 1.0 + i * 2.0, y - 0.02, middle.y),
			Vector3(0.08, 0.04, deck.size.y), Palette.DARK_WOOD
		)
	# Steel floats: the pier rises and falls with the river
	for i: int in 6:
		builder.box(
			Vector3(deck.position.x + 2.8 + i * 5.3, WorldLayout.WATER_Y - 0.4, middle.y),
			Vector3(3.2, 1.2, deck.size.y + 0.6), Palette.STEEL
		)
	for x: float in [16.0, 21.0, 27.0, 33.0, 39.0, 44.5]:
		builder.prism(Vector3(x, y, deck.end.y - 0.4), 0.2, 0.26, 0.5, 8, Palette.IRON)
	_office(builder, parent)
	var posts: float = 39.6
	for x: float in [24.9, 29.1]:
		builder.box(Vector3(x, 0, posts), Vector3(0.24, 4.6, 0.24), Palette.IRON)
	for turn: int in [0, 2]:
		var frame: Transform3D = MeshBuilder.facing(
			Vector3(27, 4.1, posts + (0.08 if turn == 0 else -0.08)), turn
		)
		parent.add_child(
			SignLabel.board(builder, frame, "PORTO FLUTUANTE", Vector2(5.0, 0.95), 0.5)
		)


static func _office(builder: MeshBuilder, parent: Node3D) -> void:
	var rect: Rect2 = WorldLayout.TICKET_OFFICE
	var base: Vector3 = Vector3(rect.get_center().x, WorldLayout.PIER_Y, rect.get_center().y)
	builder.box(base, Vector3(rect.size.x, 2.8, rect.size.y), Palette.MARKET_YELLOW)
	builder.gable(
		base + Vector3(0, 2.8, 0), Vector3(rect.size.x + 0.8, 1.1, rect.size.y + 0.8),
		Palette.CLAY_TILE, true
	)
	builder.frame = Transform3D(Basis.IDENTITY, base + Vector3(0, 0, rect.size.y / 2.0 + 0.02))
	for x: float in [-1.8, 1.8]:
		builder.panel(Vector3(x, 1.0, 0), 1.6, 1.0, Palette.WHITE)
		builder.panel(Vector3(x, 1.08, 0.02), 1.44, 0.84, Palette.GLASS)
	builder.frame = Transform3D.IDENTITY
	parent.add_child(
		SignLabel.board(
			builder,
			Transform3D(Basis.IDENTITY, base + Vector3(0, 2.4, rect.size.y / 2.0 + 0.08)),
			"PASSAGENS", Vector2(2.8, 0.55), 0.32, Palette.BOAT_BLUE
		)
	)


## Hull, main deck and hammocks: what stays visible while aboard.
static func hull(builder: MeshBuilder) -> void:
	builder.frame = Transform3D(Basis.IDENTITY, WorldLayout.BOAT_CENTER)
	# Outline from stern to bow as [x, half beam]
	var outline: Array[Vector2] = [
		Vector2(-BOAT_HALF_LENGTH, 1.9), Vector2(-9.0, 2.3), Vector2(6.0, 2.3), Vector2(9.0, 1.4),
		Vector2(BOAT_HALF_LENGTH, 0.05),
	]
	var bands: Array[Vector3] = [
		# bottom, top and share of the beam at the bottom
		Vector3(-0.5, 0.25, 0.8), Vector3(0.25, 1.3, 0.88), Vector3(1.3, HULL_TOP, 1.0)
	]
	var colors: Array[Color] = [Palette.HULL_RED, Palette.WHITE, Palette.BOAT_BLUE]
	for b: int in bands.size():
		var low: float = bands[b].x
		var high: float = bands[b].y
		var in_low: float = bands[b].z
		var in_high: float = bands[b + 1].z if b + 1 < bands.size() else 1.0
		for i: int in outline.size() - 1:
			var p: Vector2 = outline[i]
			var q: Vector2 = outline[i + 1]
			builder.quad(
				Vector3(p.x, low, p.y * in_low), Vector3(q.x, low, q.y * in_low),
				Vector3(q.x, high, q.y * in_high), Vector3(p.x, high, p.y * in_high), colors[b]
			)
			builder.quad(
				Vector3(q.x, low, -q.y * in_low), Vector3(p.x, low, -p.y * in_low),
				Vector3(p.x, high, -p.y * in_high), Vector3(q.x, high, -q.y * in_high), colors[b]
			)
			# Inner side of the bulwark
			if b == 2:
				builder.quad(
					Vector3(q.x, FLOOR, q.y * 0.97), Vector3(p.x, FLOOR, p.y * 0.97),
					Vector3(p.x, high, p.y), Vector3(q.x, high, q.y), Palette.WHITE
				)
				builder.quad(
					Vector3(p.x, FLOOR, -p.y * 0.97), Vector3(q.x, FLOOR, -q.y * 0.97),
					Vector3(q.x, high, -q.y), Vector3(p.x, high, -p.y), Palette.WHITE
				)
				builder.quad(
					Vector3(p.x, FLOOR, p.y), Vector3(q.x, FLOOR, q.y), Vector3(q.x, FLOOR, -q.y),
					Vector3(p.x, FLOOR, -p.y), Palette.WOOD
				)
		var stern: Vector2 = outline[0]
		builder.quad(
			Vector3(stern.x, low, -stern.y * in_low), Vector3(stern.x, low, stern.y * in_low),
			Vector3(stern.x, high, stern.y * in_high), Vector3(stern.x, high, -stern.y * in_high),
			colors[b]
		)
	var slings: Array[Color] = [
		Palette.MOSAIC_RED, Palette.MOSAIC_YELLOW, Palette.MOSAIC_BLUE, Palette.MOSAIC_GREEN
	]
	for i: int in slings.size():
		_hammock(builder, Vector3(0.2 + i * 1.3, FLOOR + 1.45, -0.9), slings[i])


static func _hammock(builder: MeshBuilder, center: Vector3, color: Color) -> void:
	var previous: Vector3 = center + Vector3(0, 0, -1.1)
	for i: int in range(1, 7):
		var t: float = i / 6.0
		var point: Vector3 = center + Vector3(0, -sin(t * PI) * 0.75, lerpf(-1.1, 1.1, t))
		var half: Vector3 = Vector3(0.12 + sin(t * PI) * 0.3, 0, 0)
		builder.quad(point - half, point + half, previous + half, previous - half, color)
		builder.quad(
			previous - half, previous + half, point + half, point - half, color.darkened(0.2)
		)
		previous = point


## Upper deck, wheelhouse and roof: hidden while the player walks below them.
static func superstructure(builder: MeshBuilder) -> void:
	builder.frame = Transform3D(Basis.IDENTITY, WorldLayout.BOAT_CENTER)
	var upper: float = FLOOR + 2.4
	for level: float in [FLOOR, upper]:
		for x: float in [-9.0, -6.0, -3.0, 0.0, 3.0, 5.6]:
			for z: float in [-2.1, 2.1]:
				builder.box(Vector3(x, level, z), Vector3(0.12, 2.4, 0.12), Palette.WHITE)
	for y: float in [upper, upper + 2.3]:
		builder.box(Vector3(-1.6, y, 0), Vector3(16.0, 0.14, 4.7), Palette.WHITE, true)
		builder.box(Vector3(-1.6, y + 0.02, 0), Vector3(16.1, 0.24, 4.8), Palette.BOAT_BLUE, true)
	# Rails of the upper deck
	for z: float in [-2.2, 2.2]:
		for y: float in [0.55, 0.95]:
			builder.box(
				Vector3(-1.6, upper + y, z), Vector3(15.6, 0.07, 0.07), Palette.BOAT_BLUE, true
			)
	# Cabins aft, wheelhouse ahead
	builder.box(Vector3(-6.0, upper + 0.2, 0), Vector3(5.0, 2.1, 3.4), Palette.WHITE)
	builder.box(Vector3(4.4, upper + 0.2, 0), Vector3(3.0, 2.1, 3.4), Palette.WHITE)
	for turn: int in [0, 2]:
		builder.frame = (
			Transform3D(Basis.IDENTITY, WorldLayout.BOAT_CENTER)
			* MeshBuilder.facing(Vector3.ZERO, turn)
		)
		var mirror: float = 1.0 if turn == 0 else -1.0
		for x: float in [-7.6, -6.0, -4.4, 3.7, 5.1]:
			builder.panel(Vector3(x * mirror, upper + 1.0, 1.72), 0.9, 0.8, Palette.BOAT_BLUE)
			builder.panel(Vector3(x * mirror, upper + 1.08, 1.74), 0.74, 0.64, Palette.GLASS)
	builder.frame = (
		Transform3D(Basis.IDENTITY, WorldLayout.BOAT_CENTER)
		* MeshBuilder.facing(Vector3(5.92, upper + 1.0, 0), 1)
	)
	builder.panel(Vector3.ZERO, 2.8, 0.9, Palette.GLASS)
	builder.frame = Transform3D(Basis.IDENTITY, WorldLayout.BOAT_CENTER)
	builder.prism(Vector3(-4.0, upper + 2.5, 0), 0.35, 0.3, 1.4, 8, Palette.BOAT_BLUE)
	builder.prism(Vector3(4.4, upper + 2.5, 0), 0.05, 0.04, 2.2, 5, Palette.STEEL)


static func boat_name(parent: Node3D) -> void:
	for turn: int in [0, 2]:
		var out: float = 2.36 if turn == 0 else -2.36
		parent.add_child(
			SignLabel.create(
				MeshBuilder.facing(WorldLayout.BOAT_CENTER + Vector3(3.6, 0.95, out), turn),
				"RIO NEGRO", 0.42, Palette.BOAT_BLUE
			)
		)
