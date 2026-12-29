class_name CareiroBuilder
extends RefCounted
## Raised landing, supply stalls and houses along the left bank.


static func build(parent: Node3D) -> void:
	var mesh: MeshBuilder = MeshBuilder.new()
	var deck: Rect2 = WorldLayout.CAREIRO_DECK
	var center: Vector2 = deck.get_center()
	var height: float = WorldLayout.CAREIRO_DECK_Y
	mesh.box(Vector3(center.x, height - 0.24, center.y), Vector3(deck.size.x, 0.24, deck.size.y), Palette.WOOD)
	for z: float in range(int(deck.position.y) + 1, int(deck.end.y), 2):
		mesh.box(Vector3(center.x, height, z), Vector3(deck.size.x, 0.025, 0.04), Palette.DARK_WOOD)
	for x: float in range(int(deck.position.x) + 1, int(deck.end.x), 5):
		for z: float in [deck.end.y - 0.6, deck.end.y - 9.0, 32.0]:
			_pile(mesh, x, z, height)
		if absf(x - center.x) > 4.0:
			mesh.box(Vector3(x, height, deck.end.y - 0.3), Vector3(0.25, 0.9, 0.25), Palette.DARK_WOOD)
	for x: float in [deck.position.x + 0.2, deck.end.x - 0.2]:
		mesh.box(Vector3(x, height + 0.65, center.y), Vector3(0.16, 0.17, deck.size.y), Palette.DARK_WOOD)
		for z: float in range(int(deck.position.y) + 1, int(deck.end.y), 4):
			mesh.box(Vector3(x, height, z), Vector3(0.2, 0.84, 0.2), Palette.DARK_WOOD)
	_house(mesh, Vector3(625, 1.0, 38), Color("e7b866"), Palette.CLAY_TILE)
	_house(mesh, Vector3(635, 0.8, 36), Color("72a7a2"), Palette.STEEL)
	_house(mesh, Vector3(685, 0.9, 37), Color("cf8e69"), Palette.CLAY_TILE)
	_house(mesh, Vector3(695, 1.1, 39), Color("9faf74"), Palette.STEEL)
	_canoe(mesh, Vector3(635.0, WorldLayout.WATER_Y, 48.3))
	for i: int in WorldLayout.CAREIRO_STALLS.size():
		FairBuilder.stall(mesh, WorldLayout.CAREIRO_STALLS[i], i, height)
	mesh.frame = Transform3D.IDENTITY
	_sign(mesh, parent, Vector3(center.x, height, deck.end.y - 2.5), "CAREIRO DA VÁRZEA", 7.8)
	_sign(mesh, parent, Vector3(center.x, height, 21.7), "FEIRA DO CAREIRO", 6.6, 4.8)
	parent.add_child(mesh.instance("CareiroBoardwalk"))
	var look: FigureBuilder.Look = FigureBuilder.Look.new()
	look.shirt = Palette.MOSAIC_RED
	look.trousers = Palette.COBBLE
	look.skin = Palette.SKINS[3]
	look.has_apron = true
	look.has_hat = true
	var vendor: Figure = Figure.new(look)
	vendor.name = "CareiroVendor"
	vendor.position = Vector3(center.x, height, 20.6)
	parent.add_child(vendor)


static func _canoe(mesh: MeshBuilder, at: Vector3) -> void:
	var bow: Vector3 = at + Vector3(3.0, 0.5, 0)
	var stern: Vector3 = at + Vector3(-3.0, 0.5, 0)
	for side: float in [-1.0, 1.0]:
		var edge: Vector3 = Vector3(0, 0.37, 0.58 * side)
		var aft: Vector3 = at + Vector3(-1.9, 0, 0) + edge
		var fore: Vector3 = at + Vector3(1.9, 0, 0) + edge
		var keel: Vector3 = Vector3(0, -0.38, -0.2 * side)
		var gunwale: Array[Vector3] = [stern, aft, fore, bow]
		if side > 0.0:
			gunwale.reverse()
		for i: int in gunwale.size() - 1:
			var a: Vector3 = gunwale[i]
			var b: Vector3 = gunwale[i + 1]
			mesh.quad(a, b, b + keel, a + keel, Palette.BOAT_BLUE)
			mesh.quad(b, a, a + keel, b + keel, Palette.WOOD)
	mesh.box(at + Vector3(0, 0.03, 0), Vector3(4.2, 0.08, 0.77), Palette.WOOD)
	for x: float in [-1.25, 0.95]:
		mesh.box(at + Vector3(x, 0.25, 0), Vector3(0.25, 0.09, 1.03), Palette.WOOD)


static func _sign(
	mesh: MeshBuilder, parent: Node3D, at: Vector3, caption: String, width: float, post_height: float = 3.8
) -> void:
	for side: float in [-1.0, 1.0]:
		mesh.box(at + Vector3(side * (width / 2.0 + 0.15), 0, 0), Vector3(0.18, post_height, 0.2), Palette.DARK_WOOD)
	for turn: int in [0, 2]:
		var z: float = 0.14 if turn == 0 else -0.14
		parent.add_child(SignLabel.board(
			mesh, MeshBuilder.facing(at + Vector3(0, post_height - 0.54, z), turn),
			caption, Vector2(width, 0.82), 0.51, Palette.BOAT_BLUE
		))


static func _pile(mesh: MeshBuilder, x: float, z: float, top: float) -> void:
	var foot: float = WorldLayout.WATER_Y - 0.35
	mesh.box(Vector3(x, foot, z), Vector3(0.26, top - foot, 0.26), Palette.DARK_WOOD)


static func _house(mesh: MeshBuilder, at: Vector3, walls: Color, roof: Color) -> void:
	for x: float in [-3.3, 3.3]:
		for z: float in [-2.0, 2.0, 3.0]:
			_pile(mesh, at.x + x, at.z + z, at.y)
	mesh.box(at - Vector3.UP * 0.2, Vector3(8.1, 0.2, 6.5), Palette.WOOD)
	mesh.box(at, Vector3(7.3, 3.1, 4.8), walls)
	for row: int in range(1, 9):
		mesh.panel(at + Vector3(0, row * 0.34, 2.41), 7.3, 0.035, walls.darkened(0.2))
	mesh.gable(at + Vector3.UP * 3.1, Vector3(8.2, 1.65, 5.9), roof, true)
	mesh.panel(at + Vector3(0.65, 0, 2.43), 1.0, 2.05, Palette.DARK_WOOD)
	for x: float in [-2.4, 2.6]:
		mesh.panel(at + Vector3(x, 1.14, 2.43), 1.15, 0.95, Palette.WHITE)
		mesh.panel(at + Vector3(x, 1.24, 2.45), 0.95, 0.76, Palette.GLASS)
		mesh.box(at + Vector3(x, 0.67, 2.83), Vector3(1.25, 0.16, 0.68), Palette.DARK_WOOD)
