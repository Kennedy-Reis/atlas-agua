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
