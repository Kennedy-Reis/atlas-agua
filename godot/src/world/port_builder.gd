class_name PortBuilder
extends RefCounted
## Floating pier; the boat itself is modelled in BoatBuilder.

const BOAT_HALF_LENGTH: float = WorldLayout.BOAT_HALF_LENGTH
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
	_detail(builder, parent)
	for x: float in [33.4, 38.6]:
		builder.box(Vector3(x, WorldLayout.PIER_Y, 51.2), Vector3(0.22, 3.2, 0.22), Palette.DARK_WOOD)
	for turn: int in [0, 2]:
		var custom_frame: Transform3D = MeshBuilder.facing(Vector3(36, 2.2, 51.2 + (0.08 if turn == 0 else -0.08)), turn)
		parent.add_child(SignLabel.board(builder, custom_frame, "PERSONALIZAR O BARCO\nCOR, NOME E BANDEIRA", Vector2(5.6, 1.15), 0.42, Palette.BOAT_BLUE))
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


## Lived-in pier: tyre fenders, mooring ropes, hammocks, stacked crates,
## canoes alongside and plain-language boards.
static func _detail(builder: MeshBuilder, parent: Node3D) -> void:
	builder.frame = Transform3D.IDENTITY
	var deck: Rect2 = WorldLayout.PONTOON
	var y: float = WorldLayout.PIER_Y
	# Tyre fenders along the water edge of the pontoon.
	for i: int in 9:
		var x: float = deck.position.x + 2.2 + i * 3.55
		builder.prism(Vector3(x, y - 0.62, deck.end.y + 0.18), 0.42, 0.42, 0.30, 10, Color("262a30"))
		builder.prism(Vector3(x, y - 0.62, deck.end.y + 0.20), 0.20, 0.20, 0.32, 8, Palette.WOOD)
	# Hammocks waiting for the next boat, crates and sacks beside them.
	GroundDetail.hammock(builder, Vector3(18.5, y, 52.2), 0.12, Palette.MOSAIC_GREEN)
	GroundDetail.hammock(builder, Vector3(22.6, y, 52.2), -0.08, Palette.MOSAIC_RED)
	for i: int in 3:
		GroundDetail.crate(
			builder, Vector3(30.6 + i * 0.98, y, 51.6), Vector3(0.9, 0.55, 0.9),
			[Palette.TUCUMA, Palette.ACAI, Palette.BANANA][i] as Color
		)
	GroundDetail.crate(builder, Vector3(31.1, y + 0.55, 51.6), Vector3(0.82, 0.5, 0.82), Color("e6c25c"))
	for i: int in 4:
		builder.box(
			Vector3(43.6 + (i % 2) * 1.15, y + floori(i / 2.0) * 0.72, 52.4),
			Vector3(1.05, 0.7, 0.8), Color("d9b878")
		)
	# Canoes moored alongside, below deck level.
	GroundDetail.canoe(
		builder, Vector3(19.5, WorldLayout.WATER_Y + 0.28, 59.2), 0.06, Palette.BOAT_BLUE
	)
	GroundDetail.canoe(
		builder, Vector3(41.5, WorldLayout.WATER_Y + 0.28, 59.4), -0.05, Color("2e8b57")
	)
	# Boards in plain Portuguese.
	for board: Array in [
		["EMBARQUE REGIONAL", Vector3(27, y, 50.6)],
		["COLETE OBRIGATÓRIO", Vector3(20.5, y, 55.9)],
	]:
		var at: Vector3 = board[1] as Vector3
		for side: float in [-1.35, 1.35]:
			builder.box(at + Vector3(side, 0, 0), Vector3(0.11, 2.5, 0.11), Palette.IRON)
		for turn: int in [0, 2]:
			var frame: Transform3D = MeshBuilder.facing(
				at + Vector3(0, 2.2, 0.07 if turn == 0 else -0.07), turn
			)
			parent.add_child(SignLabel.board(
				builder, frame, board[0] as String, Vector2(3.1, 0.52), 0.32, Palette.BOAT_BLUE
			))
	# Drums, rope coils, tools, cooler and a life ring on a post.
	GroundDetail.drum(builder, Vector3(15.6, y, 51.8), Palette.BOAT_BLUE)
	GroundDetail.drum(builder, Vector3(16.35, y, 51.7), Palette.MOSAIC_RED)
	GroundDetail.drum(builder, Vector3(45.2, y, 55.6), Color("2e8b57"))
	GroundDetail.rope_coil(builder, Vector3(21.2, y + 0.02, 56.2))
	GroundDetail.rope_coil(builder, Vector3(33.2, y + 0.02, 56.3))
	GroundDetail.rope_coil(builder, Vector3(27.0, y + 0.02, 50.9))
	GroundDetail.tools(builder, Vector3(35.2, y, 55.8))
	GroundDetail.cooler(builder, Vector3(24.2, y, 51.4), Palette.MOSAIC_RED)
	builder.box(Vector3(26.0, y, 56.4), Vector3(0.14, 1.7, 0.14), Palette.DARK_WOOD)
	GroundDetail.life_ring(builder, Vector3(26.0, y + 1.25, 56.55))
	# Contact shadows on the deck.
	parent.add_child(GroundDetail.blobs([
		[Vector3(39, y + 0.02, 52.3), Vector2(3.6, 2.1), 0.34],
		[Vector3(20.5, y + 0.02, 52.2), Vector2(3.4, 1.2), 0.30],
		[Vector3(31.6, y + 0.02, 51.6), Vector2(1.9, 0.8), 0.34],
		[Vector3(44.2, y + 0.02, 52.4), Vector2(1.5, 0.8), 0.34],
	]))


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


static func boat_name(parent: Node3D) -> void:
	for turn: int in [0, 2]:
		var out: float = 2.36 if turn == 0 else -2.36
		parent.add_child(
			SignLabel.create(
				MeshBuilder.facing(Vector3(1.3, 1.54, out), turn),
				"COMANDANTE KENNEDY", 0.33, Palette.BOAT_BLUE
			)
		)
