class_name NovoAiraoBuilder
extends RefCounted
## Boardwalk, white-sand edge, boat workshops and Anavilhanas islands.

static func build(parent: Node3D) -> void:
	var mesh: MeshBuilder = MeshBuilder.new()
	var deck: Rect2 = WorldLayout.NOVO_DECK
	var center: Vector2 = deck.get_center()
	var height: float = WorldLayout.NOVO_DECK_Y
	mesh.box(Vector3(center.x, height - 0.24, center.y), Vector3(deck.size.x, 0.24, deck.size.y), Palette.WOOD)
	mesh.box(Vector3(center.x, height - 0.05, deck.end.y + 2.0), Vector3(deck.size.x + 8.0, 0.18, 4.0), Color("e8dcc0"))
	for z: float in range(int(deck.position.y) + 1, int(deck.end.y), 2):
		mesh.box(Vector3(center.x, height, z), Vector3(deck.size.x, 0.025, 0.04), Palette.DARK_WOOD)
	for x: float in range(int(deck.position.x) + 1, int(deck.end.x), 5):
		for z: float in [deck.end.y - 0.6, deck.end.y - 9.0, 32.0]:
			_pile(mesh, x, z, height)
	_house(mesh, Vector3(-302, 1.0, 38), Color("8fb2cc"), Palette.STEEL)
	_house(mesh, Vector3(-274, 0.9, 38), Color("e8cf8f"), Palette.CLAY_TILE)
	_house(mesh, Vector3(-302, 1.1, 24), Color("9dc0b4"), Palette.CLAY_TILE)
	# Boat workshop: hull on trestles, Novo Airão is known for boat building.
	mesh.box(Vector3(-276, height + 0.8, 22), Vector3(9.0, 1.0, 2.6), Palette.BOAT_BLUE)
	mesh.box(Vector3(-271.2, height + 1.0, 22), Vector3(1.4, 0.7, 1.6), Palette.BOAT_BLUE)
	for x: float in [-279.0, -273.0]:
		mesh.box(Vector3(x, height, 22), Vector3(0.3, 0.8, 2.2), Palette.DARK_WOOD)
	# Fish ruler beside Iara.
	mesh.box(Vector3(WorldLayout.NOVO_FISH.x + 1.6, height, WorldLayout.NOVO_FISH.y), Vector3(0.25, 1.6, 0.25), Palette.DARK_WOOD)
	mesh.box(Vector3(WorldLayout.NOVO_FISH.x + 1.6, height + 1.0, WorldLayout.NOVO_FISH.y), Vector3(0.7, 0.12, 0.12), Palette.MOSAIC_RED)
	_islands(mesh)
	mesh.frame = Transform3D.IDENTITY
	_sign(mesh, parent, Vector3(center.x, height, deck.end.y - 2.5), "NOVO AIRÃO", 7.8)
	_sign(mesh, parent, Vector3(center.x, height, 21.7), "ANAVILHANAS", 7.2, 4.8)
	parent.add_child(mesh.instance("NovoAiraoBoardwalk"))
	var look: FigureBuilder.Look = FigureBuilder.Look.new()
	look.shirt = Palette.MOSAIC_BLUE
	look.trousers = Palette.COBBLE
	look.skin = Palette.SKINS[1]
	look.has_hat = true
	var fisher: Figure = Figure.new(look)
	fisher.name = "IaraFisher"
	fisher.position = Vector3(WorldLayout.NOVO_FISH.x, height, WorldLayout.NOVO_FISH.y - 1.4)
	parent.add_child(fisher)


static func _islands(mesh: MeshBuilder) -> void:
	var islands: Array[Vector3] = [
		Vector3(-330, 0, 105), Vector3(-285, 0, 118), Vector3(-235, 0, 108),
		Vector3(-190, 0, 122), Vector3(-150, 0, 104), Vector3(-345, 0, 82),
	]
	for i: int in islands.size():
		var at: Vector3 = islands[i]
		var radius: float = 13.0 + float(i % 3) * 4.0
		mesh.prism(Vector3(at.x, WorldLayout.WATER_Y, at.z), radius, radius * 0.82, 1.8, 10, Color("d9c99a"))
		mesh.prism(Vector3(at.x, WorldLayout.WATER_Y + 1.4, at.z), radius * 0.78, radius * 0.45, 2.4, 10, Palette.DARK_LEAF)
		for j: int in 7:
			var angle: float = TAU * float(j) / 7.0 + float(i)
			var tree: Vector3 = at + Vector3(cos(angle) * radius * 0.45, 2.8, sin(angle) * radius * 0.35)
			mesh.box(tree, Vector3(0.35, 3.2, 0.35), Palette.DARK_WOOD)
			mesh.prism(tree + Vector3.UP * 3.0, 1.8, 0.4, 2.6, 8, Palette.LEAF)


static func _sign(mesh: MeshBuilder, parent: Node3D, at: Vector3, caption: String, width: float, post_height: float = 3.8) -> void:
	for side: float in [-1.0, 1.0]:
		mesh.box(at + Vector3(side * (width / 2.0 + 0.15), 0, 0), Vector3(0.18, post_height, 0.2), Palette.DARK_WOOD)
	for turn: int in [0, 2]:
		var z: float = 0.14 if turn == 0 else -0.14
		parent.add_child(SignLabel.board(mesh, MeshBuilder.facing(at + Vector3(0, post_height - 0.54, z), turn), caption, Vector2(width, 0.82), 0.51, Palette.BOAT_BLUE))


static func _pile(mesh: MeshBuilder, x: float, z: float, top: float) -> void:
	var foot: float = WorldLayout.WATER_Y - 0.35
	mesh.box(Vector3(x, foot, z), Vector3(0.26, top - foot, 0.26), Palette.DARK_WOOD)


static func _house(mesh: MeshBuilder, at: Vector3, walls: Color, roof: Color) -> void:
	for x: float in [-3.3, 3.3]:
		for z: float in [-2.0, 2.0, 3.0]:
			_pile(mesh, at.x + x, at.z + z, at.y)
	mesh.box(at - Vector3.UP * 0.2, Vector3(8.1, 0.2, 6.5), Palette.WOOD)
	mesh.box(at, Vector3(7.3, 3.1, 4.8), walls)
	mesh.gable(at + Vector3.UP * 3.1, Vector3(8.2, 1.65, 5.9), roof, true)
	mesh.panel(at + Vector3(0.65, 0, 2.43), 1.0, 2.05, Palette.DARK_WOOD)
	for x: float in [-2.4, 2.6]:
		mesh.panel(at + Vector3(x, 1.14, 2.43), 1.15, 0.95, Palette.WHITE)
		mesh.panel(at + Vector3(x, 1.24, 2.45), 0.95, 0.76, Palette.GLASS)
