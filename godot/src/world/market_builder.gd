class_name MarketBuilder
extends RefCounted
## Mercado Adolpho Lisboa: mustard walls with terracotta trim, a clock tower over
## the arched entrance and long clay-tile roofs.

const HALL_HEIGHT: float = 7.6
const WING_HEIGHT: float = 5.2
const TOWER_HEIGHT: float = 12.4
## The tower stands this far ahead of the walls, on the river side.
const TOWER_AHEAD: float = 0.15
const FANLIGHT: Array[Color] = [
	Palette.MOSAIC_RED, Palette.MOSAIC_YELLOW, Palette.MOSAIC_BLUE,
	Palette.MOSAIC_YELLOW, Palette.MOSAIC_RED,
]


static func center() -> Vector3:
	var middle: Vector2 = WorldLayout.MARKET.get_center()
	return Vector3(middle.x, 0, middle.y)


static func steps(builder: MeshBuilder, parent: Node3D) -> Array[Callable]:
	return [
		masses.bind(builder),
		_front.bind(builder, 0),
		_front.bind(builder, 2),
		_sides.bind(builder),
		_tower_details.bind(builder),
		_signs.bind(builder, parent),
	]


## Walls, roofs and tower: enough to know the building from far away.
static func masses(builder: MeshBuilder) -> void:
	var size: Vector2 = WorldLayout.MARKET.size
	builder.frame = Transform3D(Basis.IDENTITY, center())
	builder.box(Vector3.ZERO, Vector3(size.x, 0.5, size.y), Palette.STONE)
	builder.box(Vector3.ZERO, Vector3(10, HALL_HEIGHT, size.y - 0.4), Palette.MARKET_YELLOW)
	_roof(builder, 0.0, HALL_HEIGHT, 10.8, 2.8, size.y)
	for side: float in [-1.0, 1.0]:
		builder.box(
			Vector3(side * 9.9, 0, 0), Vector3(9.8, WING_HEIGHT, size.y - 0.8), Palette.MARKET_YELLOW
		)
		_roof(builder, side * 9.9, WING_HEIGHT, 10.4, 2.3, size.y - 0.4)
	var tower: Vector3 = Vector3(0, 0, size.y / 2.0 - 2.0 + TOWER_AHEAD)
	builder.box(tower, Vector3(4.6, TOWER_HEIGHT, 4.0), Palette.MARKET_YELLOW)
	builder.box(tower + Vector3(0, TOWER_HEIGHT, 0), Vector3(5.3, 0.4, 4.7), Palette.WHITE, true)
	builder.prism(
		tower + Vector3(0, TOWER_HEIGHT + 0.4, 0), 3.6, 0.0, 3.2, 4, Palette.CLAY_TILE, PI / 4.0
	)
	builder.prism(tower + Vector3(0, TOWER_HEIGHT + 3.4, 0), 0.12, 0.0, 1.6, 5, Palette.GOLD)


## Gable roof with its ridge toward the river, and rows of tiles drawn on it.
static func _roof(
	builder: MeshBuilder, x: float, y: float, width: float, height: float, depth: float
) -> void:
	builder.gable(Vector3(x, y, 0), Vector3(width, height, depth), Palette.CLAY_TILE)
	builder.box(Vector3(x, y + height - 0.12, 0), Vector3(0.4, 0.25, depth), Palette.CLAY_RIDGE)
	var slope: Vector3 = Vector3(width / 2.0, -height, 0)
	for side: float in [-1.0, 1.0]:
		for row: int in range(1, 4):
			var at: float = row / 4.0
			builder.box(
				Vector3(x + side * slope.x * at, y + height + slope.y * at - 0.06, 0),
				Vector3(0.16, 0.12, depth),
				Palette.CLAY_RIDGE
			)


static func _front(builder: MeshBuilder, quarter_turns: int) -> void:
	builder.frame = Transform3D(Basis.IDENTITY, center()) * MeshBuilder.facing(
		Vector3.ZERO, quarter_turns
	)
	var z: float = WorldLayout.MARKET.size.y / 2.0
	var gate_z: float = z + TOWER_AHEAD + 0.03 if quarter_turns == 0 else z - 0.17
	builder.arch(
		Vector3(0, 0, gate_z), 2.9, 5.2, Palette.WHITE, Palette.DARK_WOOD, 0.3
	)
	builder.fan(Vector3(0, 3.75, gate_z + 0.07), 1.4, FANLIGHT, 10)
	for bar: int in 4:
		builder.panel(
			Vector3(-1.05 + bar * 0.7, 0, gate_z + 0.06), 0.1, 3.7, Palette.IRON
		)
	var hall_z: float = z - 0.17
	for x: float in [-3.7, 3.7]:
		builder.arch(Vector3(x, 0.5, hall_z), 1.3, 3.6, Palette.WHITE, Palette.IRON)
		builder.panel(Vector3(x * 1.28, 0, hall_z + 0.02), 0.5, HALL_HEIGHT, Palette.TERRACOTTA)
	builder.box(
		Vector3(0, HALL_HEIGHT - 0.3, z - 0.2), Vector3(10.6, 0.35, 0.7), Palette.TERRACOTTA, true
	)
	for side: float in [-1.0, 1.0]:
		var wing: Vector3 = Vector3(side * 9.9, 0, z - 0.38)
		for x: float in [-2.9, 0.0, 2.9]:
			builder.arch(wing + Vector3(x, 0.5, 0), 1.5, 3.3, Palette.WHITE, Palette.IRON)
		for x: float in [-4.6, 4.6]:
			builder.panel(wing + Vector3(x, 0, 0.02), 0.5, WING_HEIGHT, Palette.TERRACOTTA)
		builder.box(
			wing + Vector3(0, WING_HEIGHT - 0.3, 0.1), Vector3(10.2, 0.35, 0.6),
			Palette.TERRACOTTA, true
		)
		# Pediment over the wing, with a round window
		var gable: Vector3 = wing + Vector3(0, WING_HEIGHT, 0.24)
		builder.triangle(
			gable + Vector3(-4.7, 0, 0), gable + Vector3(4.7, 0, 0), gable + Vector3(0, 2.05, 0),
			Palette.MARKET_YELLOW
		)
		builder.disc(gable + Vector3(0, 0.75, 0.03), 0.5, Palette.WHITE)
		builder.disc(gable + Vector3(0, 0.75, 0.05), 0.36, Palette.IRON)


static func _sides(builder: MeshBuilder) -> void:
	var half: float = 14.82
	for turn: int in [1, 3]:
		builder.frame = Transform3D(Basis.IDENTITY, center()) * MeshBuilder.facing(
			Vector3(half if turn == 1 else -half, 0, 0), turn
		)
		for x: float in [-6.0, -3.0, 0.0, 3.0, 6.0]:
			builder.arch(Vector3(x, 0.8, 0), 1.4, 3.0, Palette.WHITE, Palette.IRON)
		builder.panel(Vector3(0, WING_HEIGHT - 0.5, 0.01), 15.0, 0.4, Palette.TERRACOTTA)


static func _tower_details(builder: MeshBuilder) -> void:
	var tower: Vector3 = center() + Vector3(
		0, 0, WorldLayout.MARKET.size.y / 2.0 - 2.0 + TOWER_AHEAD
	)
	for turn: int in 4:
		var half: float = 2.02 if turn % 2 == 0 else 2.32
		builder.frame = Transform3D(Basis.IDENTITY, tower) * MeshBuilder.facing(
			Basis(Vector3.UP, turn * PI / 2.0) * Vector3(0, 0, half), turn
		)
		var clock: Vector3 = Vector3(0, TOWER_HEIGHT - 2.0, 0)
		builder.disc(clock, 1.35, Palette.TERRACOTTA, 18)
		builder.disc(clock + Vector3(0, 0, 0.03), 1.12, Palette.WHITE, 18)
		# Hands at ten past ten
		var center_dot: Vector3 = clock + Vector3(0, 0, 0.06)
		_hand(builder, center_dot, deg_to_rad(150), 0.6)
		_hand(builder, center_dot, deg_to_rad(30), 0.85)
		for x: float in [-1.85, 1.85]:
			builder.panel(Vector3(x, 7.6, 0.02), 0.4, TOWER_HEIGHT - 7.6, Palette.TERRACOTTA)
		builder.panel(Vector3(0, TOWER_HEIGHT - 4.1, 0.03), 4.0, 0.3, Palette.TERRACOTTA)


static func _hand(builder: MeshBuilder, from: Vector3, angle: float, length: float) -> void:
	var along: Vector3 = Vector3(cos(angle), sin(angle), 0)
	var across: Vector3 = Vector3(-along.y, along.x, 0) * 0.06
	builder.quad(
		from - across, from + along * length - across, from + along * length + across,
		from + across, Palette.SIGN_GREEN
	)


static func _signs(builder: MeshBuilder, parent: Node3D) -> void:
	var z: float = WorldLayout.MARKET.size.y / 2.0
	for turn: int in [0, 2]:
		var out: float = z + TOWER_AHEAD + 0.1 if turn == 0 else z - 0.1
		var frame: Transform3D = Transform3D(Basis.IDENTITY, center()) * MeshBuilder.facing(
			Basis(Vector3.UP, turn * PI / 2.0) * Vector3(0, 6.55, out), turn
		)
		parent.add_child(
			SignLabel.board(builder, frame, "MERCADO\nADOLPHO LISBOA", Vector2(5.4, 1.5), 0.46)
		)
