class_name ItacoatiaraBuilder
extends RefCounted
## Boardwalk, grain silos, the painted stone and houses of Itacoatiara.

static func build(parent: Node3D) -> void:
	var mesh: MeshBuilder = MeshBuilder.new()
	var deck: Rect2 = WorldLayout.ITA_DECK
	var center: Vector2 = deck.get_center()
	var height: float = WorldLayout.ITA_DECK_Y
	mesh.box(Vector3(center.x, height - 0.24, center.y), Vector3(deck.size.x, 0.24, deck.size.y), Palette.WOOD)
	for z: float in range(int(deck.position.y) + 1, int(deck.end.y), 2):
		mesh.box(Vector3(center.x, height, z), Vector3(deck.size.x, 0.025, 0.04), Palette.DARK_WOOD)
	for x: float in range(int(deck.position.x) + 1, int(deck.end.x), 5):
		for z: float in [deck.end.y - 0.6, deck.end.y - 9.0, 32.0]:
			_pile(mesh, x, z, height)
	# Grain silos of the port, west end of the boardwalk.
	for x: float in [908.0, 914.5]:
		mesh.prism(Vector3(x, height, 24), 2.6, 2.6, 9.0, 12, Color("cfd6d2"))
		mesh.prism(Vector3(x, height + 9.0, 24), 2.7, 0.3, 1.6, 12, Palette.CLAY_TILE)
	mesh.box(Vector3(911, height + 6.4, 24), Vector3(9.0, 0.5, 1.2), Palette.STEEL)
	# Sacks of grain waiting by the checker.
	for i: int in 6:
		var at: Vector3 = Vector3(919.0 + float(i % 3) * 1.3, height + 0.35 + float(floori(i / 3.0)) * 0.7, 29.5)
		mesh.box(at, Vector3(1.1, 0.7, 0.8), Color("d9b878"))
	_house(mesh, Vector3(932, 1.0, 20), Color("e8cf8f"), Palette.CLAY_TILE)
	_house(mesh, Vector3(908, 0.9, 40), Color("9dc0b4"), Palette.STEEL)
	_house(mesh, Vector3(936, 1.1, 42), Color("8fb2cc"), Palette.CLAY_TILE)
	# The painted stone that names the city: itá, pedra; coatiara, pintada.
	mesh.prism(Vector3(928, height, 34), 1.7, 1.1, 2.6, 7, Palette.STONE)
	mesh.box(Vector3(928, height + 1.5, 35.15), Vector3(1.5, 0.9, 0.12), Palette.MOSAIC_RED)
	mesh.frame = Transform3D.IDENTITY
	_sign(mesh, parent, Vector3(center.x, height, deck.end.y - 2.5), "ITACOATIARA", 8.4)
	_sign(mesh, parent, Vector3(928, height, 37.2), "PEDRA PINTADA", 6.4, 3.2)
	parent.add_child(mesh.instance("ItacoatiaraBoardwalk"))
	var look: FigureBuilder.Look = FigureBuilder.Look.new()
	look.shirt = Color("e5a93c")
	look.trousers = Palette.COBBLE
	look.skin = Palette.SKINS[2]
	look.has_hat = true
	var checker: Figure = Figure.new(look)
	checker.name = "PortChecker"
	checker.position = Vector3(WorldLayout.ITA_PORT.x, height, WorldLayout.ITA_PORT.y - 1.4)
	parent.add_child(checker)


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
