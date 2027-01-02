class_name StreetBuilder
extends RefCounted
## Lamps, trees, shop signs, street plates and the monument in the square.


## Text, position on the wall and quarter turns (0 south, 1 east, 2 north, 3 west).
class Plate:
	extends RefCounted

	var text: String
	var spot: Vector3
	var turn: int
	var is_street: bool

	func _init(plate_text: String, at: Vector3, quarter_turns: int, street: bool = false) -> void:
		text = plate_text
		spot = at
		turn = quarter_turns
		is_street = street


static func plates(chunk: int) -> Array[Plate]:
	if chunk == WorldLayout.CHUNK_WATERFRONT:
		return [
			Plate.new("CAFÉ REGIONAL", Vector3(-30, 3.75, 2.1), 0),
			Plate.new("ARMARINHO", Vector3(-15, 3.75, 2.1), 0),
			Plate.new("REDES E CORDAS", Vector3(12.5, 3.75, 2.1), 0),
			Plate.new("FARMÁCIA", Vector3(40, 3.75, 2.1), 0),
			Plate.new("ALFÂNDEGA", Vector3(41, 6.9, 25.3), 0),
			Plate.new("Rua dos Barés", Vector3(6, 3.0, 2.08), 0, true),
			Plate.new("Av. Eduardo Ribeiro", Vector3(22.08, 3.0, 0.2), 1, true),
			Plate.new("Rua Marechal Deodoro", Vector3(-4.92, 3.0, 0.2), 1, true),
		]
	return [
		Plate.new("TACACÁ E AÇAÍ", Vector3(12.5, 3.75, -33.9), 0),
		Plate.new("LIVRARIA", Vector3(40, 3.75, -33.9), 0),
		Plate.new("PADARIA", Vector3(-20, 3.75, -26.1), 2),
		Plate.new("ARTESANATO", Vector3(12.5, 3.75, -56.1), 2),
		Plate.new("Rua Saldanha Marinho", Vector3(6, 3.0, -33.92), 0, true),
		Plate.new("Rua Dez de Julho", Vector3(19, 3.0, -56.08), 2, true),
		Plate.new("Av. Eduardo Ribeiro", Vector3(22.08, 3.0, -36), 1, true),
		Plate.new("Av. Eduardo Ribeiro", Vector3(31.92, 3.0, -24), 3, true),
	]


static func sign_steps(builder: MeshBuilder, parent: Node3D, chunk: int) -> Array[Callable]:
	var list: Array[Callable] = []
	for plate: Plate in plates(chunk):
		list.append(_plate.bind(builder, parent, plate))
	return list


static func _plate(builder: MeshBuilder, parent: Node3D, plate: Plate) -> void:
	var frame: Transform3D = MeshBuilder.facing(plate.spot, plate.turn)
	var letters: float = 0.24 if plate.is_street else 0.42
	var width: float = SignLabel.text_width(plate.text, letters) + 0.45
	var color: Color = Palette.BOAT_BLUE if plate.is_street else Palette.TERRACOTTA
	parent.add_child(
		SignLabel.board(builder, frame, plate.text, Vector2(width, letters * 1.9), letters, color)
	)


## Cast-iron lamp with two globes.
static func lamp(builder: MeshBuilder, spot: Vector2) -> void:
	builder.frame = Transform3D(Basis.IDENTITY, Vector3(spot.x, 0, spot.y))
	builder.prism(Vector3.ZERO, 0.2, 0.12, 0.6, 6, Palette.IRON)
	builder.prism(Vector3(0, 0.6, 0), 0.07, 0.06, 3.4, 5, Palette.IRON)
	builder.box(Vector3(0, 3.75, 0), Vector3(1.1, 0.08, 0.08), Palette.IRON, true)
	for x: float in [-0.5, 0.5]:
		builder.prism(Vector3(x, 3.83, 0), 0.12, 0.2, 0.2, 6, Palette.LAMP_GLOW)
		builder.prism(Vector3(x, 4.03, 0), 0.2, 0.0, 0.22, 6, Palette.IRON)


static func tree(builder: MeshBuilder, spot: Vector2) -> void:
	builder.frame = Transform3D(
		Basis(Vector3.UP, spot.x * 1.7), Vector3(spot.x, 0, spot.y)
	)
	builder.prism(Vector3.ZERO, 0.2, 0.13, 2.4, 6, Palette.DARK_WOOD)
	builder.prism(Vector3(0, 2.0, 0), 0.9, 1.9, 0.9, 7, Palette.DARK_LEAF)
	builder.prism(Vector3(0, 2.9, 0), 1.9, 1.2, 1.1, 7, Palette.LEAF)
	builder.prism(Vector3(0, 4.0, 0), 1.2, 0.0, 0.8, 7, Palette.LEAF.lightened(0.12))
	GroundDetail.collar(builder, Vector3(spot.x, 0, spot.y), 0.26)


static func prop_steps(builder: MeshBuilder, chunk: int) -> Array[Callable]:
	var list: Array[Callable] = []
	for spot: Vector2 in WorldLayout.props(WorldLayout.STREET_LAMPS, chunk):
		list.append(lamp.bind(builder, spot))
	if chunk == WorldLayout.CHUNK_INLAND:
		for spot: Vector2 in WorldLayout.props(WorldLayout.TREES, chunk):
			list.append(tree.bind(builder, spot))
	return list


## Column with a globe, standing for the monument to the opening of the ports.
static func monument(builder: MeshBuilder) -> void:
	builder.frame = Transform3D(
		Basis.IDENTITY, Vector3(WorldLayout.MONUMENT.x, 0, WorldLayout.MONUMENT.y)
	)
	builder.prism(Vector3.ZERO, 1.7, 1.6, 0.35, 8, Palette.STONE)
	builder.prism(Vector3(0, 0.35, 0), 1.2, 1.1, 0.35, 8, Palette.STONE.lightened(0.1))
	builder.box(Vector3(0, 0.7, 0), Vector3(1.2, 1.5, 1.2), Palette.WHITE)
	builder.prism(Vector3(0, 2.2, 0), 0.36, 0.28, 3.0, 8, Palette.WHITE)
	builder.prism(Vector3(0, 5.2, 0), 0.2, 0.5, 0.35, 8, Palette.IRON)
	builder.prism(Vector3(0, 5.55, 0), 0.5, 0.2, 0.4, 8, Palette.IRON)


## Customs house on the waterfront, in bands of brick.
static func customs_house(builder: MeshBuilder) -> void:
	var rect: Rect2 = WorldLayout.CUSTOMS_HOUSE
	var middle: Vector3 = Vector3(rect.get_center().x, 0, rect.get_center().y)
	var brick: Color = Color("cf9a6a")
	builder.frame = Transform3D.IDENTITY
	builder.box(middle, Vector3(rect.size.x, 9.0, rect.size.y), brick)
	builder.box(
		middle + Vector3(0, 9.0, 0), Vector3(rect.size.x + 0.5, 0.5, rect.size.y + 0.5),
		Palette.WHITE, true
	)
	for turn: int in 4:
		var width: float = rect.size.x if turn % 2 == 0 else rect.size.y
		var out: float = (rect.size.y if turn % 2 == 0 else rect.size.x) / 2.0 + 0.02
		builder.frame = MeshBuilder.facing(
			middle + Basis(Vector3.UP, turn * PI / 2.0) * Vector3(0, 0, out), turn
		)
		for y: float in [1.2, 4.4, 8.2]:
			builder.panel(Vector3(0, y, 0), width, 0.25, Palette.WHITE)
		for i: int in 4:
			var x: float = width * ((i + 0.5) / 4.0 - 0.5)
			builder.arch(Vector3(x, 1.5, 0.02), 1.2, 2.6, Palette.WHITE, Palette.GLASS)
			builder.arch(Vector3(x, 4.9, 0.02), 1.1, 1.7, Palette.WHITE, Palette.GLASS)
	builder.frame = Transform3D.IDENTITY
