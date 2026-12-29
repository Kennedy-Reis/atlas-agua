class_name FairBuilder
extends RefCounted
## Small open-air fair: striped awnings over crates of regional produce.

const GOODS: Array[Color] = [
	Color("f4d03a"), Color("aebfc7"), Color("451a57"), Color("d13d2b"),
	Color("e08a1e"), Color("4c9a3f"),
]


static func steps(builder: MeshBuilder, parent: Node3D) -> Array[Callable]:
	var list: Array[Callable] = []
	for i: int in WorldLayout.STALLS.size():
		list.append(stall.bind(builder, WorldLayout.STALLS[i], i))
	list.append(stall.bind(builder, WorldLayout.VENDOR_STAND, 0))
	list.append(_sign.bind(builder, parent))
	list.append(_banca_sete.bind(builder, parent))
	list.append(_bunting.bind(builder, parent))
	return list


static func stall(builder: MeshBuilder, rect: Rect2, index: int, height: float = 0.0) -> void:
	var middle: Vector2 = rect.get_center()
	builder.frame = Transform3D(Basis.IDENTITY, Vector3(middle.x, height, middle.y))
	var width: float = rect.size.x
	var depth: float = rect.size.y
	builder.box(Vector3.ZERO, Vector3(width, 0.85, depth), Palette.WOOD)
	for x: float in [-width / 2.0 + 0.06, width / 2.0 - 0.06]:
		for z: float in [-depth / 2.0 + 0.06, depth / 2.0 - 0.06]:
			builder.box(Vector3(x, 0, z), Vector3(0.1, 2.35, 0.1), Palette.DARK_WOOD)
	var stripes: int = 7
	var stripe: float = (width + 0.6) / stripes
	for i: int in stripes:
		var color: Color = Palette.AWNINGS[index % 4] if i % 2 == 0 else Palette.WHITE
		var x: float = (i - (stripes - 1) / 2.0) * stripe
		builder.gable(Vector3(x, 2.3, 0), Vector3(stripe, 0.75, depth + 1.1), color, true)
		for z: float in [-1.0, 1.0]:
			builder.box(
				Vector3(x, 2.08, z * (depth + 1.06) / 2.0), Vector3(stripe, 0.24, 0.04), color, true
			)
	var crates: int = 3
	for i: int in crates:
		var x: float = width * ((i + 0.5) / crates - 0.5)
		var goods: Color = GOODS[(index * 2 + i) % GOODS.size()]
		builder.box(Vector3(x, 0.85, 0), Vector3(width / crates - 0.14, 0.16, depth - 0.3), Palette.DARK_WOOD)
		for dx: float in [-0.24, 0.24]:
			for dz: float in [-0.36, 0.0, 0.36]:
				builder.prism(Vector3(x + dx, 1.0, dz), 0.2, 0.08, 0.24, 6, goods)


## The oldest vendor's stall: numbered sign and the balance she weighs with.
static func _banca_sete(builder: MeshBuilder, parent: Node3D) -> void:
	builder.frame = Transform3D.IDENTITY
	var stand: Rect2 = WorldLayout.VENDOR_STAND
	var middle: Vector2 = stand.get_center()
	for turn: int in [0, 2]:
		var frame: Transform3D = MeshBuilder.facing(
			Vector3(middle.x, 2.75, stand.end.y + (0.35 if turn == 0 else -0.35)), turn
		)
		parent.add_child(SignLabel.board(
			builder, frame, "BANCA 7", Vector2(1.7, 0.55), 0.4, Palette.MOSAIC_RED
		))
	var post: Vector3 = Vector3(middle.x + 0.85, 0.85, middle.y)
	builder.box(post, Vector3(0.07, 0.85, 0.07), Palette.IRON)
	builder.box(post + Vector3(0, 0.88, 0), Vector3(0.95, 0.06, 0.06), Palette.IRON)
	for side: float in [-0.42, 0.42]:
		builder.prism(post + Vector3(side, 0.52, 0), 0.3, 0.12, 0.12, 8, Palette.GOLD)


static func _sign(builder: MeshBuilder, parent: Node3D) -> void:
	builder.frame = Transform3D.IDENTITY
	var z: float = WorldLayout.STALLS[2].end.y - 0.2
	for x: float in [9.7, 13.3]:
		builder.box(Vector3(x, 0, z), Vector3(0.16, 4.7, 0.16), Palette.DARK_WOOD)
	for turn: int in [0, 2]:
		var frame: Transform3D = MeshBuilder.facing(
			Vector3(11.5, 4.0, z + (0.08 if turn == 0 else -0.08)), turn
		)
		parent.add_child(
			SignLabel.board(builder, frame, "FEIRA DA\nMANAUS MODERNA", Vector2(5.0, 1.5), 0.46)
		)


## Red/blue festival bunting over the fair, plus crates on the ground.
static func _bunting(builder: MeshBuilder, _parent: Node3D) -> void:
	builder.frame = Transform3D.IDENTITY
	var z: float = WorldLayout.STALLS[0].position.y - 1.2
	for x: float in [2.0, 21.0]:
		builder.box(Vector3(x, 0, z), Vector3(0.14, 4.4, 0.14), Palette.DARK_WOOD)
	for i: int in 24:
		var t: float = i / 23.0
		var x: float = lerpf(2.0, 21.0, t)
		var y: float = 4.35 - sin(t * PI) * 0.55
		var color: Color = Palette.MOSAIC_RED if i % 2 == 0 else Palette.MOSAIC_BLUE
		builder.triangle(
			Vector3(x - 0.32, y, z), Vector3(x + 0.32, y, z), Vector3(x, y - 0.62, z), color
		)
		builder.triangle(
			Vector3(x + 0.32, y, z), Vector3(x - 0.32, y, z), Vector3(x, y - 0.62, z), color
		)
	for i: int in 6:
		var x: float = 3.5 + i * 3.1
		builder.box(Vector3(x, 0, z + 1.0), Vector3(0.85, 0.42, 0.85), Palette.WOOD)
		builder.prism(Vector3(x, 0.42, z + 1.0), 0.34, 0.2, 0.3, 7, GOODS[i % GOODS.size()])
