class_name RiverShore
extends RefCounted
## The low-detail shores are batched by reach and stay in place beyond the city chunks.

const SOIL: Color = Color("917750")
const GRASS: Color = Color("536b3c")
const CANOPY: Array[Color] = [
	Color("3a5a32"), Color("496b35"), Color("56773d"), Color("637f40"), Color("365b44"),
]
const WALLS: Array[Color] = [
	Color("e2bf82"), Color("ae775e"), Color("aab998"), Color("b7c5c4"), Color("dacbb0"),
]


static func build(parent: Node3D) -> void:
	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = 6217
	_bank(parent, WorldLayout.NORTH_BANK, -1.0, 1, rng)
	_bank(parent, WorldLayout.SOUTH_BANK, 1.0, 0, rng)


static func _bank(
	parent: Node3D, bank: Array[Vector2], inland: float, first: int, rng: RandomNumberGenerator
) -> void:
	for i: int in range(first, bank.size() - 1):
		var a: Vector2 = bank[i]
		var b: Vector2 = bank[i + 1]
		var mesh: MeshBuilder = MeshBuilder.new()
		_strip(mesh, a, b, inland, Vector2(0, 6), Vector2(-1.7, 0.0), SOIL)
		# Manaus sits on flat ground at y=0. The rising grass bank would cut
		# through the market and bury people to the waist, so it starts only
		# beyond the city segment of the north bank.
		var city_segment: bool = inland < 0.0 and a.x >= -78.0 and b.x <= 78.0
		if not city_segment:
			_strip(mesh, a, b, inland, Vector2(6, 45), Vector2(0, 3), GRASS)
			_strip(mesh, a, b, inland, Vector2(45, 230), Vector2(3, 9), GRASS.darkened(0.14))
		if city_segment:
			# Central Manaus already has its market, port, house rows and
			# street trees on flat ground. Shore houses and forest here sat
			# on the missing bank slope, crowding the opening and leaving
			# trunks floating above the pavement.
			pass
		elif inland < 0.0 and a.x < 237.0:
			_settlement(mesh, a, b, rng)
			_forest(mesh, a, b, inland, 24.0, rng)
		else:
			var at_deck: bool = inland < 0.0 and ((a.x < WorldLayout.CAREIRO_DECK.end.x and b.x > WorldLayout.CAREIRO_DECK.position.x) or (a.x < WorldLayout.ITA_DECK.end.x and b.x > WorldLayout.ITA_DECK.position.x))
			var forest_edge: float = 30.0 if at_deck else 4.5
			_forest(mesh, a, b, inland, forest_edge, rng)
		parent.add_child(mesh.instance("NorthBank" if inland < 0.0 else "SouthBank"))


static func _strip(
	mesh: MeshBuilder, a: Vector2, b: Vector2, inland: float,
	depth: Vector2, heights: Vector2, color: Color
) -> void:
	var near_a: Vector3 = Vector3(a.x, heights.x, a.y + depth.x * inland)
	var near_b: Vector3 = Vector3(b.x, heights.x, b.y + depth.x * inland)
	var far_a: Vector3 = Vector3(a.x, heights.y, a.y + depth.y * inland)
	var far_b: Vector3 = Vector3(b.x, heights.y, b.y + depth.y * inland)
	if inland < 0.0:
		mesh.quad(near_a, near_b, far_b, far_a, color)
	else:
		mesh.quad(near_b, near_a, far_a, far_b, color)


static func _settlement(mesh: MeshBuilder, a: Vector2, b: Vector2, rng: RandomNumberGenerator) -> void:
	var urban: bool = a.x < 103.0
	var count: int = ceili((b.x - a.x) / 10.0)
	for i: int in count:
		var p: Vector2 = a.lerp(b, (i + 0.5) / count)
		var width: float = rng.randf_range(4.8, 7.0)
		var depth: float = rng.randf_range(4.0, 5.6)
		var height: float = rng.randf_range(3.0, 4.6) if urban else rng.randf_range(2.4, 3.2)
		var at: Vector3 = Vector3(p.x, 0.8, p.y - rng.randf_range(3.7, 7.0))
		for x: float in [-width * 0.38, width * 0.38]:
			for z: float in [-depth * 0.36, depth * 0.36]:
				mesh.box(at + Vector3(x, -2.55, z), Vector3(0.19, 2.6, 0.19), Palette.DARK_WOOD)
		mesh.box(at, Vector3(width, height, depth), WALLS[rng.randi_range(0, WALLS.size() - 1)])
		mesh.gable(
			at + Vector3.UP * height, Vector3(width + 0.6, 1.05, depth + 0.6),
			Palette.CLAY_TILE if i % 3 != 0 else Palette.STEEL, true
		)
		var front: Vector3 = at + Vector3(0, 0, depth * 0.5 + 0.02)
		mesh.panel(front, 0.9, 1.9, Palette.DARK_WOOD)
		for x: float in [-width * 0.3, width * 0.3]:
			mesh.panel(front + Vector3(x, 1.1, 0), 0.95, 0.9, Palette.GLASS)
		mesh.box(front + Vector3(0, -0.17, 0.66), Vector3(width + 0.4, 0.17, 1.4), Palette.WOOD)


static func _forest(
	mesh: MeshBuilder, a: Vector2, b: Vector2, inland: float,
	start: float, rng: RandomNumberGenerator
) -> void:
	var count: int = ceili((b.x - a.x) / 5.4)
	for row: int in 4:
		for i: int in count:
			var p: Vector2 = a.lerp(b, (i + rng.randf_range(0.05, 0.95)) / count)
			var depth: float = start + row * 9.0 + rng.randf_range(0.0, 5.0)
			var base: Vector3 = Vector3(p.x, maxf(0.0, (depth - 6.0) * 0.077), p.y + depth * inland)
			var height: float = rng.randf_range(4.0, 10.5)
			var crown: float = rng.randf_range(2.1, 4.3)
			var color: Color = CANOPY[rng.randi_range(0, CANOPY.size() - 1)]
			mesh.prism(base, 0.28, 0.12, height, 5, Palette.DARK_WOOD)
			var leaves: Vector3 = base + Vector3.UP * (height * 0.58)
			var angle: float = rng.randf_range(0.0, TAU)
			mesh.prism(leaves, crown * 0.56, crown, crown * 0.48, 7, color.darkened(0.12), angle)
			mesh.prism(leaves + Vector3.UP * crown * 0.48, crown, crown * 0.42, crown, 7, color, angle)
