class_name HouseRow
extends RefCounted
## A block of old town houses: plaster in pastel colours, cornices, arched openings
## and clay-tile roofs. The same block has a plain version for the distance.


class Lot:
	extends RefCounted

	var center_x: float
	var width: float
	var height: float
	var color: Color


## One step per house, so that a long block never costs a whole frame.
static func steps(builder: MeshBuilder, rect: Rect2, detailed: bool) -> Array[Callable]:
	var list: Array[Callable] = []
	var lots: Array[Lot] = _split(rect)
	for i: int in lots.size():
		list.append(
			_house.bind(builder, rect, lots[i], detailed, i == 0, i == lots.size() - 1)
		)
	return list


static func _split(rect: Rect2) -> Array[Lot]:
	var random: RandomNumberGenerator = RandomNumberGenerator.new()
	random.seed = hash(rect)
	var count: int = maxi(1, roundi(rect.size.x / 7.5))
	var width: float = rect.size.x / count
	var first_color: int = random.randi_range(0, Palette.HOUSES.size() - 1)
	var lots: Array[Lot] = []
	for i: int in count:
		var lot: Lot = Lot.new()
		lot.center_x = rect.position.x + width * (i + 0.5)
		lot.width = width
		lot.height = [5.0, 5.6, 8.2, 8.8, 9.4][random.randi_range(0, 4)]
		lot.color = Palette.HOUSES[(first_color + i * 3) % Palette.HOUSES.size()]
		lots.append(lot)
	return lots


static func _house(
	builder: MeshBuilder, rect: Rect2, lot: Lot, detailed: bool, first: bool, last: bool
) -> void:
	var center: Vector3 = Vector3(lot.center_x, 0, rect.get_center().y)
	var depth: float = rect.size.y
	builder.frame = Transform3D.IDENTITY
	builder.box(center, Vector3(lot.width, lot.height, depth), lot.color)
	builder.gable(
		center + Vector3(0, lot.height, 0), Vector3(lot.width, 1.8, depth), Palette.CLAY_TILE, true
	)
	if not detailed:
		return
	builder.box(
		center + Vector3(0, lot.height - 0.35, 0),
		Vector3(lot.width, 0.35, depth + 0.5),
		Palette.WHITE,
		true
	)
	var half_depth: float = depth / 2.0 + 0.02
	_facade(builder, center + Vector3(0, 0, half_depth), 0, lot.width, lot)
	_facade(builder, center + Vector3(0, 0, -half_depth), 2, lot.width, lot)
	var half_width: float = lot.width / 2.0 + 0.02
	if last:
		_facade(builder, center + Vector3(half_width, 0, 0), 1, depth, lot)
	if first:
		_facade(builder, center + Vector3(-half_width, 0, 0), 3, depth, lot)


static func _facade(
	builder: MeshBuilder, origin: Vector3, quarter_turns: int, width: float, lot: Lot
) -> void:
	builder.frame = MeshBuilder.facing(origin, quarter_turns)
	builder.panel(Vector3.ZERO, width, 0.7, lot.color.darkened(0.35))
	var bays: int = maxi(2, roundi(width / 2.6))
	var shutter: Color = Palette.IRON if lot.color.r > lot.color.b else Palette.DARK_WOOD
	for bay: int in bays:
		var x: float = width * ((bay + 0.5) / bays - 0.5)
		var is_door: bool = bay % 2 == 0
		builder.arch(
			Vector3(x, 0.03 if is_door else 0.95, 0.02),
			1.1,
			2.9 if is_door else 1.9,
			Palette.WHITE,
			shutter if is_door else Palette.GLASS,
			0.14
		)
		if lot.height > 7.0:
			builder.arch(
				Vector3(x, 4.6, 0.02), 1.0, 2.2, Palette.WHITE, Palette.GLASS, 0.14
			)
			builder.box(Vector3(x, 4.45, 0.2), Vector3(1.5, 0.12, 0.4), Palette.WHITE, true)
	builder.frame = Transform3D.IDENTITY
