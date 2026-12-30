class_name MarketBuilder
extends RefCounted
## The market pavilions, with a river-facing clock and a continuous stone plinth.

const HALL_HEIGHT: float = 7.6
const WING_HEIGHT: float = 5.2
const TOWER_HEIGHT: float = 12.4
const TOWER_AHEAD: float = 0.15
const OCHRE: Color = Color("c98c37")
const WING_OCHRE: Color = Color("d79b3f")
const CREAM: Color = Color("dfcea8")
const BRICK: Color = Color("a5583d")
const SLATE: Color = Color("867c6f")
const DOOR: Color = Color("296049")
const RECESS: Color = Color("193b34")
const RIB: Color = Color("377055")
const ROOF: Color = Color("ab573b")


static func center() -> Vector3:
	var middle: Vector2 = WorldLayout.MARKET.get_center()
	return Vector3(middle.x, 0, middle.y)


static func steps(builder: MeshBuilder, parent: Node3D) -> Array[Callable]:
	builder.material = SurfaceMaterials.painted(SurfaceMaterials.Style.PLASTER)
	builder.planar_uv_scale = 0.42
	return [
		masses.bind(builder, true),
		_front.bind(builder, 0),
		_front.bind(builder, 2),
		_sides.bind(builder),
		_tower_details.bind(builder),
		_signs.bind(builder, parent),
	]


## The silhouette casts the building shadow without the cost of its door and eave detail.
static func shadow(parent: Node3D) -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	masses(builder)
	var node: MeshInstance3D = builder.instance("MarketShadow")
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	parent.add_child(node)


static func roof_steps(builder: MeshBuilder) -> Array[Callable]:
	builder.material = SurfaceMaterials.painted(SurfaceMaterials.Style.CLAY)
	var depth: float = WorldLayout.MARKET.size.y
	return [
		_tile_slopes.bind(builder, 0.0, HALL_HEIGHT, 10.8, 2.8, depth),
		_tile_slopes.bind(builder, -9.9, WING_HEIGHT, 10.4, 2.3, depth - 0.4),
		_tile_slopes.bind(builder, 9.9, WING_HEIGHT, 10.4, 2.3, depth - 0.4),
	]


## Walls, roofs and tower also give the streaming backdrop its silhouette.
static func masses(builder: MeshBuilder, detailed: bool = false) -> void:
	var size: Vector2 = WorldLayout.MARKET.size
	builder.frame = Transform3D(Basis.IDENTITY, center())
	builder.box(Vector3.ZERO, Vector3(size.x, 0.52, size.y), SLATE)
	builder.box(Vector3.ZERO, Vector3(10, HALL_HEIGHT, size.y - 0.4), OCHRE)
	_roof(builder, 0.0, HALL_HEIGHT, 10.8, 2.8, size.y, detailed)
	for side: float in [-1.0, 1.0]:
		builder.box(Vector3(side * 9.9, 0, 0), Vector3(9.8, WING_HEIGHT, size.y - 0.8), WING_OCHRE)
		_roof(builder, side * 9.9, WING_HEIGHT, 10.4, 2.3, size.y - 0.4, detailed)
	var tower: Vector3 = _tower() - center()
	builder.box(tower, Vector3(4.6, TOWER_HEIGHT, 4.0), OCHRE)
	for trim: Vector3 in [Vector3(4.85, 0.18, 4.25), Vector3(5.12, 0.22, 4.52), Vector3(5.3, 0.16, 4.7)]:
		builder.box(tower + Vector3(0, TOWER_HEIGHT - 0.25 + (trim.x - 4.85), 0), trim, CREAM, true)
	builder.prism(tower + Vector3(0, TOWER_HEIGHT + 0.3, 0), 3.35, 0.48, 2.66, 4, ROOF, PI / 4.0)
	builder.prism(tower + Vector3(0, TOWER_HEIGHT + 2.9, 0), 0.31, 0.21, 0.30, 8, BRICK)
	builder.ellipsoid(tower + Vector3(0, TOWER_HEIGHT + 3.32, 0), Vector3(0.2, 0.26, 0.2), Palette.GOLD)
	builder.prism(tower + Vector3(0, TOWER_HEIGHT + 3.48, 0), 0.11, 0.0, 0.83, 6, Palette.GOLD)


static func _tower() -> Vector3:
	return center() + Vector3(0, 0, WorldLayout.MARKET.size.y / 2.0 - 2.0 + TOWER_AHEAD)


static func _roof(
	builder: MeshBuilder, x: float, y: float, width: float, height: float, depth: float, detailed: bool
) -> void:
	builder.gable(Vector3(x, y, 0), Vector3(width, height, depth), ROOF)
	builder.box(Vector3(x, y - 0.12, 0), Vector3(width, 0.19, depth + 0.08), BRICK, true)
	builder.box(Vector3(x, y - 0.33, 0), Vector3(width - 0.15, 0.19, depth - 0.02), CREAM, true)
	builder.box(Vector3(x, y - 0.47, 0), Vector3(width - 0.38, 0.12, depth - 0.12), CREAM, true)
	builder.beam(Vector3(x, y + height, -depth / 2.0), Vector3(x, y + height, depth / 2.0),
		0.15, 0.15, 8, ROOF.lightened(0.12))
	if not detailed:
		return
	var tiles: int = roundi(depth / 0.36)
	for side: float in [-1.0, 1.0]:
		for i: int in tiles:
			var z: float = depth * ((i + 0.5) / tiles - 0.5)
			var color: Color = ROOF.lightened(0.03 + 0.06 * sin(i * 2.4))
			var eave: Vector3 = Vector3(x + side * width * 0.5, y + 0.045, z)
			builder.beam(eave, eave + Vector3(-side * 0.24, 0.095, 0), 0.125, 0.13, 6, color)


static func _tile_slopes(
	builder: MeshBuilder, x: float, y: float, width: float, height: float, depth: float
) -> void:
	builder.frame = Transform3D(Basis.IDENTITY, center())
	var eave: float = y + 0.027
	var ridge: float = eave + height
	var near_end: float = depth * 0.5
	var run: float = width * 0.5
	var repeat: Vector2 = Vector2(depth / 1.44, Vector2(run, height).length() / 1.2)
	builder.tiled_quad(Vector3(x + run, eave, near_end), Vector3(x + run, eave, -near_end),
		Vector3(x, ridge, -near_end), Vector3(x, ridge, near_end), repeat, Color.WHITE)
	builder.tiled_quad(Vector3(x - run, eave, -near_end), Vector3(x - run, eave, near_end),
		Vector3(x, ridge, near_end), Vector3(x, ridge, -near_end), repeat, Color.WHITE)


static func _front(builder: MeshBuilder, quarter_turns: int) -> void:
	builder.frame = Transform3D(Basis.IDENTITY, center()) * MeshBuilder.facing(Vector3.ZERO, quarter_turns)
	var z: float = WorldLayout.MARKET.size.y / 2.0
	var gate_z: float = z + TOWER_AHEAD + 0.03 if quarter_turns == 0 else z - 0.17
	_archway(builder, Vector3(0, 0.06, gate_z), 2.82, 5.12, true)
	var hall_z: float = z - 0.17
	for x: float in [-4.77, 4.77]:
		_pilaster(builder, Vector3(x, 0, hall_z - 0.07), HALL_HEIGHT - 0.48, 0.48)
	for x: float in [-3.65, 3.65]:
		_archway(builder, Vector3(x, 0.68, hall_z), 1.36, 3.58)
	for side: float in [-1.0, 1.0]:
		var wing: Vector3 = Vector3(side * 9.9, 0, z - 0.37)
		for x: float in [-3.04, 0.0, 3.04]:
			_archway(builder, wing + Vector3(x, 0.15, 0.0), 1.62, 3.63)
		for x: float in [-4.63, 4.63]:
			_pilaster(builder, wing + Vector3(x, 0, -0.05), WING_HEIGHT - 0.44, 0.38)
		var gable: Vector3 = wing + Vector3(0, WING_HEIGHT, 0.24)
		builder.triangle(gable + Vector3(-4.9, 0, 0), gable + Vector3(4.9, 0, 0),
			gable + Vector3(0, 2.17, 0), WING_OCHRE)
		builder.box(gable + Vector3(0, 0.09, 0.08), Vector3(9.4, 0.16, 0.23), CREAM, true)
		_oculus(builder, gable + Vector3(0, 0.99, 0.03))


static func _sides(builder: MeshBuilder) -> void:
	for turn: int in [1, 3]:
		builder.frame = Transform3D(Basis.IDENTITY, center()) * MeshBuilder.facing(
			Vector3(14.83 if turn == 1 else -14.83, 0, 0), turn)
		for x: float in [-5.8, -2.9, 0.0, 2.9, 5.8]:
			_archway(builder, Vector3(x, 0.24, 0), 1.68, 3.67)
		for x: float in [-7.1, -4.35, -1.45, 1.45, 4.35, 7.1]:
			_pilaster(builder, Vector3(x, 0, -0.09), WING_HEIGHT - 0.48, 0.26)


static func _pilaster(builder: MeshBuilder, base: Vector3, height: float, width: float) -> void:
	builder.box(base, Vector3(width + 0.12, 0.62, 0.29), SLATE)
	builder.box(base + Vector3(0, 0.62, 0), Vector3(width, height - 0.62, 0.26), BRICK)
	builder.box(base + Vector3(0, height - 0.25, 0.025), Vector3(width + 0.14, 0.19, 0.34), CREAM, true)
	builder.box(base + Vector3(0, 0.66, 0.03), Vector3(width + 0.15, 0.10, 0.33), CREAM)


static func _archway(
	builder: MeshBuilder, base: Vector3, width: float, height: float, entry: bool = false
) -> void:
	var radius: float = width * 0.5
	var border: float = 0.26 if entry else 0.17
	var spring: float = height - radius
	var arch: Vector3 = base + Vector3(0, spring, 0.105)
	builder.panel(base + Vector3(0, 0, 0.054), width, spring, RECESS)
	builder.fan(arch - Vector3(0, 0, 0.051), radius, [RECESS], 16)
	for i: int in 16:
		var angle: float = PI * i / 16.0
		var next: float = PI * (i + 1) / 16.0
		var a: Vector3 = Vector3(cos(angle), sin(angle), 0)
		var b: Vector3 = Vector3(cos(next), sin(next), 0)
		var trim: Color = CREAM.darkened(0.04) if i % 3 == 1 else CREAM
		builder.quad(arch + a * radius, arch + a * (radius + border),
			arch + b * (radius + border), arch + b * radius, trim)
		var depth: Vector3 = Vector3(0, 0, 0.06)
		builder.quad(arch + b * radius, arch + b * radius - depth,
			arch + a * radius - depth, arch + a * radius, SLATE.lightened(0.14))
	for side: float in [-1.0, 1.0]:
		var jamb: Vector3 = base + Vector3(side * (radius + border * 0.5), -0.02, 0.039)
		builder.box(jamb, Vector3(border, spring + 0.025, 0.145), CREAM)
		builder.box(jamb + Vector3(0, spring - 0.11, 0.025), Vector3(border + 0.055, 0.14, 0.18), CREAM)
		builder.box(jamb + Vector3(0, 0, 0.02), Vector3(border + 0.05, 0.14, 0.16), SLATE)
	builder.box(base + Vector3(0, -0.035, 0.07), Vector3(width + border * 2.0, 0.095, 0.28), SLATE)
	for plank: int in 8:
		var x: float = width * ((plank + 0.5) / 8.0 - 0.5)
		var green: Color = DOOR.darkened(0.12 * float(posmod(plank * 5, 7)) / 7.0)
		builder.box(base + Vector3(x, 0.06, 0.078), Vector3(width / 8.0 - 0.025, spring - 0.12, 0.049), green)
	for y: float in [0.37, spring * 0.55, spring - 0.14]:
		builder.box(base + Vector3(0, y, 0.107), Vector3(width - 0.07, 0.11, 0.05), RIB)
	for rib: int in range(1, 8):
		var angle: float = PI * rib / 8.0
		var spoke: Vector3 = Vector3(cos(angle), sin(angle), 0.0)
		var at: Vector3 = arch + Vector3(0, 0.015, 0.001)
		builder.beam(at + spoke * 0.05, at + spoke * (radius - 0.03), 0.034, 0.039, 4, RIB)
	for x: float in [-0.092, 0.092]:
		builder.disc(base + Vector3(x, spring * 0.48, 0.138), 0.035, Palette.GOLD, 8)


static func _oculus(builder: MeshBuilder, at: Vector3) -> void:
	builder.disc(at, 0.53, CREAM, 24)
	builder.disc(at + Vector3(0, 0, 0.023), 0.39, RECESS, 24)
	builder.panel(at + Vector3(0, -0.37, 0.044), 0.052, 0.74, RIB)
	builder.panel(at + Vector3(0, -0.025, 0.045), 0.74, 0.052, RIB)


static func _tower_details(builder: MeshBuilder) -> void:
	for turn: int in 4:
		var half: float = 2.02 if turn % 2 == 0 else 2.32
		builder.frame = MeshBuilder.facing(_tower() + Basis(Vector3.UP, turn * PI / 2.0) * Vector3(0, 0, half), turn)
		var clock: Vector3 = Vector3(0, TOWER_HEIGHT - 2.0, 0.068)
		builder.disc(clock, 1.38, BRICK.darkened(0.22), 32)
		builder.disc(clock + Vector3(0, 0, 0.033), 1.26, Palette.GOLD.darkened(0.26), 32)
		builder.disc(clock + Vector3(0, 0, 0.052), 1.17, Color("eaddbf"), 32)
		for hour: int in 12:
			var angle: float = TAU * hour / 12.0
			var tick: Vector3 = Vector3(cos(angle), sin(angle), 0)
			_hand(builder, clock + Vector3(0, 0, 0.072) + tick * (0.94 if hour % 3 == 0 else 1.04),
				angle, 0.13 if hour % 3 == 0 else 0.055, 0.024)
		var pin: Vector3 = clock + Vector3(0, 0, 0.087)
		_hand(builder, pin, deg_to_rad(151), 0.66, 0.07)
		_hand(builder, pin, deg_to_rad(31), 0.88, 0.052)
		builder.disc(pin + Vector3(0, 0, 0.012), 0.089, RECESS, 12)
		for x: float in [-1.84, 1.84]:
			builder.box(Vector3(x, 7.54, -0.022), Vector3(0.41, TOWER_HEIGHT - 7.55, 0.19), BRICK)
		builder.box(Vector3(0, TOWER_HEIGHT - 3.88, 0.012), Vector3(4.21, 0.28, 0.26), BRICK, true)
		builder.box(Vector3(0, TOWER_HEIGHT - 3.86, 0.09), Vector3(4.32, 0.08, 0.18), CREAM, true)


static func _hand(builder: MeshBuilder, from: Vector3, angle: float, length: float, width: float) -> void:
	var along: Vector3 = Vector3(cos(angle), sin(angle), 0)
	var across: Vector3 = Vector3(-along.y, along.x, 0) * width
	builder.quad(from - across, from + along * length - across * 0.43,
		from + along * length + across * 0.43, from + across, RECESS)


static func _signs(builder: MeshBuilder, parent: Node3D) -> void:
	var z: float = WorldLayout.MARKET.size.y / 2.0
	for turn: int in [0, 2]:
		var out: float = z + TOWER_AHEAD + 0.1 if turn == 0 else z - 0.1
		var frame: Transform3D = Transform3D(Basis.IDENTITY, center()) * MeshBuilder.facing(
			Basis(Vector3.UP, turn * PI / 2.0) * Vector3(0, 6.55, out), turn)
		parent.add_child(SignLabel.board(builder, frame, "MERCADO\nADOLPHO LISBOA", Vector2(5.4, 1.5), 0.46))
