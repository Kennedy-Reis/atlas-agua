class_name BaseWorld
extends Node3D
## What never unloads: ground, river, light, invisible limits, the gates on the
## chunk boundary and a plain version of each chunk for when it is closed.

const BARRIER_LAYER: int = 2

var _environment: Environment
var _sun: DirectionalLight3D
var _backdrops: Array[MeshInstance3D] = []
var _river_material: ShaderMaterial
var boat: RiverBoat = RiverBoat.new()
var encontro: EncontroProps = EncontroProps.new()
var careiro: CareiroProps = CareiroProps.new()
var novo: NovoAiraoProps = NovoAiraoProps.new()
var pirate: PirateProps = PirateProps.new()
var ita: ItacoatiaraProps = ItacoatiaraProps.new()


func _ready() -> void:
	_add_light()
	_add_ground()
	_add_water()
	RiverShore.build(self)
	CareiroBuilder.build(self)
	NovoAiraoBuilder.build(self)
	ItacoatiaraBuilder.build(self)
	boat.name = "RiverBoat"
	add_child(boat)
	encontro.name = "EncontroProps"
	add_child(encontro)
	careiro.name = "CareiroProps"
	add_child(careiro)
	novo.name = "NovoAiraoProps"
	add_child(novo)
	pirate.name = "PirateProps"
	add_child(pirate)
	ita.name = "ItacoatiaraProps"
	add_child(ita)
	_add_plaza()
	_add_gates()
	_add_floor_colliders()
	_add_barriers()
	_backdrops = [_waterfront_backdrop(), _inland_backdrop()]
	for backdrop: MeshInstance3D in _backdrops:
		add_child(backdrop)


func _process(_delta: float) -> void:
	if _river_material != null:
		_river_material.set_shader_parameter("boat_position", boat.spot())
		_river_material.set_shader_parameter("boat_heading", boat.heading)
		_river_material.set_shader_parameter("boat_speed", boat.speed_fraction())


## The plain version stands in for a chunk that is not ready.
func show_backdrop(chunk: int, shown: bool) -> void:
	_backdrops[chunk].visible = shown


func is_backdrop_shown(chunk: int) -> bool:
	return _backdrops[chunk].visible


func set_view_distance(distance: float) -> void:
	_environment.fog_depth_begin = distance * 0.45
	_environment.fog_depth_end = distance


func set_sun_shadows(enabled: bool) -> void:
	_sun.shadow_enabled = enabled


func _add_light() -> void:
	var sky: Sky = Sky.new()
	var sky_material: ShaderMaterial = ShaderMaterial.new()
	sky_material.shader = preload("res://shaders/tropical_sky.gdshader")
	sky.sky_material = sky_material
	sky.radiance_size = Sky.RADIANCE_SIZE_32
	_environment = Environment.new()
	_environment.background_mode = Environment.BG_SKY
	_environment.sky = sky
	_environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	_environment.ambient_light_color = Color("a8c4dc")
	_environment.ambient_light_energy = 0.46
	_environment.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	_environment.fog_enabled = true
	_environment.fog_mode = Environment.FOG_MODE_DEPTH
	_environment.fog_light_color = Color("b7d1de")
	_environment.fog_sky_affect = 0.0
	_environment.fog_density = 0.85
	set_view_distance(240.0)
	var world_environment: WorldEnvironment = WorldEnvironment.new()
	world_environment.environment = _environment
	add_child(world_environment)

	_sun = DirectionalLight3D.new()
	_sun.rotation_degrees = Vector3(-46, 32, 0)
	_sun.light_color = Color("fff0d6")
	_sun.light_energy = 0.84
	_sun.light_angular_distance = 1.2
	_sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	_sun.directional_shadow_max_distance = 48.0
	_sun.shadow_opacity = 0.72
	_sun.directional_shadow_split_1 = 0.34
	_sun.directional_shadow_blend_splits = true
	_sun.shadow_bias = 0.07
	_sun.shadow_normal_bias = 0.8
	add_child(_sun)


func _add_ground() -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	var ground: Rect2 = WorldLayout.GROUND
	var middle: Vector2 = ground.get_center()
	# Goes past the invisible limits, under the houses and trees that close the view.
	builder.box(
		Vector3(middle.x, -4.0, middle.y - 15.0),
		Vector3(ground.size.x + 60.0, 4.0, ground.size.y + 30.0),
		Palette.PAVEMENT
	)
	_street(builder, Rect2(-78, 3, 156, 6), Palette.COBBLE)
	_street(builder, Rect2(-78, -33, 156, 6), Palette.COBBLE)
	_street(builder, Rect2(-78, -63, 156, 6), Palette.ASPHALT)
	_street(builder, Rect2(23.4, -63, 7.2, 93), Palette.ASPHALT)
	_street(builder, Rect2(-4, -63, 6, 93), Palette.COBBLE)
	_add_waterfront_paving()
	add_child(_ground_patches())
	add_child(builder.instance("Ground"))
	# Plain houses past the limits, so that every street leads somewhere.
	var beyond: MeshBuilder = MeshBuilder.new()
	_plain_blocks(beyond, WorldLayout.BLOCKS_BEYOND)
	add_child(beyond.instance("HousesBeyond"))


## Worn patches, leaf litter under the quay trees and shallow puddles by
## the fair: the ground stops reading as one flat colour.
func _ground_patches() -> MeshInstance3D:
	var worn: Color = Color("8a7c68")
	var leaves: Color = Color("75502e")
	var puddle: Color = Color("4a666e")
	return GroundDetail.patches([
		[Vector3(-11.4, 0.045, 30.6), Vector2(1.7, 1.0), worn, 0.34],
		[Vector3(11.5, 0.045, 18.8), Vector2(2.2, 1.2), worn, 0.34],
		[Vector3(11.5, 0.045, 25.2), Vector2(2.0, 1.0), worn, 0.34],
		[Vector3(-20, 0.045, 34.5), Vector2(2.1, 1.1), worn, 0.34],
		[Vector3(27, 0.045, 36.5), Vector2(1.9, 1.05), worn, 0.34],
		[Vector3(-40, 0.045, 36.4), Vector2(2.2, 1.5), leaves, 0.42],
		[Vector3(-28, 0.045, 36.3), Vector2(2.4, 1.6), leaves, 0.42],
		[Vector3(-1, 0.045, 36.5), Vector2(2.2, 1.5), leaves, 0.42],
		[Vector3(10, 0.045, 36.3), Vector2(2.3, 1.5), leaves, 0.42],
		[Vector3(36, 0.045, 36.4), Vector2(2.2, 1.5), leaves, 0.42],
		[Vector3(7.8, 0.05, 20.4), Vector2(1.15, 0.7), puddle, 0.52],
		[Vector3(-8.6, 0.05, 33.8), Vector2(1.3, 0.75), puddle, 0.52],
		[Vector3(16.8, 0.05, 29.6), Vector2(1.0, 0.62), puddle, 0.52],
	])


func _add_waterfront_paving() -> void:
	var stone: MeshBuilder = MeshBuilder.new()
	stone.material = SurfaceMaterials.painted(SurfaceMaterials.Style.STONE)
	var color: Color = Color("c0b3a6")
	_pave(stone, Rect2(-78.0, 25.93, 156.0, 14.08), color)
	_pave(stone, Rect2(2.9, 9.56, 19.4, 16.37), color)
	stone.tiled_quad(Vector3(-78, -1.94, 40.01), Vector3(78, -1.94, 40.01),
		Vector3(78, 0.02, 40.01), Vector3(-78, 0.02, 40.01), Vector2(156, 1.96) * 0.275, color)
	add_child(stone.instance("WaterfrontPaving"))


func _pave(builder: MeshBuilder, rect: Rect2, color: Color) -> void:
	var y: float = 0.02
	builder.tiled_quad(Vector3(rect.position.x, y, rect.end.y), Vector3(rect.end.x, y, rect.end.y),
		Vector3(rect.end.x, y, rect.position.y), Vector3(rect.position.x, y, rect.position.y),
		rect.size * 0.275, color)


func _street(builder: MeshBuilder, rect: Rect2, color: Color) -> void:
	var y: float = 0.03
	builder.quad(
		Vector3(rect.position.x, y, rect.end.y), Vector3(rect.end.x, y, rect.end.y),
		Vector3(rect.end.x, y, rect.position.y), Vector3(rect.position.x, y, rect.position.y), color
	)


func _add_water() -> void:
	var plane: PlaneMesh = PlaneMesh.new()
	plane.size = WorldLayout.RIVER_WATER.size
	var middle: Vector2 = WorldLayout.RIVER_WATER.get_center()
	_add_shaded_plane("River", plane, Vector3(middle.x, WorldLayout.WATER_Y, middle.y), "river")
	_river_material = plane.material as ShaderMaterial
	_river_material.set_shader_parameter("meeting", WorldLayout.MEETING)


func _add_plaza() -> void:
	var plane: PlaneMesh = PlaneMesh.new()
	plane.size = WorldLayout.PLAZA.size
	var middle: Vector2 = WorldLayout.PLAZA.get_center()
	_add_shaded_plane("Plaza", plane, Vector3(middle.x, 0.04, middle.y), "wave_paving")


func _add_shaded_plane(
	node_name: String, plane: PlaneMesh, at: Vector3, shader_name: String
) -> void:
	var material: ShaderMaterial = ShaderMaterial.new()
	var shader: Shader = load("res://shaders/%s.gdshader" % shader_name)
	material.shader = shader
	plane.material = material
	var node: MeshInstance3D = MeshInstance3D.new()
	node.name = node_name
	node.mesh = plane
	node.position = at
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)


## Arches over both streets and a strip on the floor mark the chunk boundary.
func _add_gates() -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	var z: float = WorldLayout.BOUNDARY_Z
	for i: int in range(0, WorldLayout.GATE_POSTS.size(), 2):
		var west: float = WorldLayout.GATE_POSTS[i].x
		var east: float = WorldLayout.GATE_POSTS[i + 1].x
		var middle: float = (west + east) / 2.0
		for x: float in [west, east]:
			builder.box(Vector3(x, 0, z), Vector3(0.4, 5.4, 0.4), Palette.IRON)
			builder.prism(Vector3(x, 5.4, z), 0.3, 0.0, 0.6, 4, Palette.GOLD, PI / 4.0)
		var tiles: int = roundi(east - west)
		for tile: int in tiles:
			var color: Color = Palette.WHITE if tile % 2 == 0 else Palette.MOSAIC_BLUE
			_tile(builder, Vector2(west + 0.5 + tile * (east - west) / tiles, z), color)
		for turn: int in [0, 2]:
			var text: String = "CENTRO HISTÓRICO" if turn == 0 else "ORLA DO RIO NEGRO"
			var frame: Transform3D = MeshBuilder.facing(
				Vector3(middle, 4.8, z + (0.1 if turn == 0 else -0.1)), turn
			)
			add_child(
				SignLabel.board(builder, frame, text, Vector2(east - west - 0.3, 0.95), 0.44)
			)
	add_child(builder.instance("Gates"))


func _tile(builder: MeshBuilder, center: Vector2, color: Color) -> void:
	var y: float = 0.05
	builder.quad(
		Vector3(center.x - 0.5, y, center.y + 0.5), Vector3(center.x + 0.5, y, center.y + 0.5),
		Vector3(center.x + 0.5, y, center.y - 0.5), Vector3(center.x - 0.5, y, center.y - 0.5), color
	)


func _waterfront_backdrop() -> MeshInstance3D:
	var builder: MeshBuilder = MeshBuilder.new()
	MarketBuilder.masses(builder)
	_plain_blocks(builder, WorldLayout.BLOCKS_WATERFRONT)
	builder.frame = Transform3D.IDENTITY
	var customs: Rect2 = WorldLayout.CUSTOMS_HOUSE
	builder.box(
		Vector3(customs.get_center().x, 0, customs.get_center().y),
		Vector3(customs.size.x, 9.5, customs.size.y), Color("cf9a6a")
	)
	return builder.instance("WaterfrontBackdrop")


func _inland_backdrop() -> MeshInstance3D:
	var builder: MeshBuilder = MeshBuilder.new()
	TheatreBuilder.masses(builder)
	TheatreBuilder.dome(builder, 5, 16)
	TheatreBuilder.portico(builder)
	_plain_blocks(builder, WorldLayout.BLOCKS_INLAND)
	return builder.instance("InlandBackdrop")


func _plain_blocks(builder: MeshBuilder, blocks: Array[Rect2]) -> void:
	for rect: Rect2 in blocks:
		for step: Callable in HouseRow.steps(builder, rect, false):
			step.call()


func _add_floor_colliders() -> void:
	var body: StaticBody3D = StaticBody3D.new()
	body.name = "Floors"
	body.collision_layer = 1
	body.collision_mask = 0
	add_child(body)
	_floor(body, WorldLayout.GROUND.grow(2.0).intersection(Rect2(-60, -90, 120, 130)), 0.0)
	_floor(body, WorldLayout.PONTOON, WorldLayout.PIER_Y)
	_floor(body, WorldLayout.DECK.grow(0.3), WorldLayout.DECK_Y)
	_floor(body, WorldLayout.CAREIRO_DECK, WorldLayout.CAREIRO_DECK_Y)
	_floor(body, WorldLayout.NOVO_DECK, WorldLayout.NOVO_DECK_Y)
	_floor(body, WorldLayout.ITA_DECK, WorldLayout.ITA_DECK_Y)
	# The gangway is a thin box laid along the slope.
	var gangway: Rect2 = WorldLayout.GANGWAY
	var slope: float = atan2(-WorldLayout.PIER_Y, gangway.size.y)
	var ramp: CollisionShape3D = _box_shape(
		Vector3(gangway.size.x, 0.4, gangway.size.y / cos(slope) + 0.3)
	)
	ramp.rotation.x = slope
	ramp.position = (
		Vector3(gangway.get_center().x, WorldLayout.PIER_Y / 2.0, gangway.get_center().y)
		- ramp.basis.y * 0.2
	)
	body.add_child(ramp)


func _floor(body: StaticBody3D, rect: Rect2, top: float) -> void:
	var node: CollisionShape3D = _box_shape(Vector3(rect.size.x, 1.0, rect.size.y))
	node.position = Vector3(rect.get_center().x, top - 0.5, rect.get_center().y)
	body.add_child(node)


## Invisible walls at the limits and along the water. The camera ignores them.
func _add_barriers() -> void:
	var body: StaticBody3D = StaticBody3D.new()
	body.name = "Barriers"
	body.collision_layer = BARRIER_LAYER
	body.collision_mask = 0
	add_child(body)
	var ground: Rect2 = WorldLayout.GROUND
	var gangway: Rect2 = WorldLayout.GANGWAY
	var pier: Rect2 = WorldLayout.PONTOON
	var deck: Rect2 = WorldLayout.DECK
	_wall(body, ground.position, Vector2(ground.position.x, ground.end.y))
	_wall(body, ground.position, Vector2(ground.end.x, ground.position.y))
	_wall(body, Vector2(ground.end.x, ground.position.y), ground.end)
	_wall(body, Vector2(ground.position.x, ground.end.y), gangway.position)
	_wall(body, Vector2(gangway.end.x, ground.end.y), ground.end)
	_wall(body, gangway.position, Vector2(gangway.position.x, gangway.end.y))
	_wall(body, Vector2(gangway.end.x, gangway.position.y), gangway.end)
	_wall(body, pier.position, Vector2(gangway.position.x, pier.position.y))
	_wall(body, Vector2(gangway.end.x, pier.position.y), Vector2(pier.end.x, pier.position.y))
	_wall(body, pier.position, Vector2(pier.position.x, pier.end.y))
	_wall(body, Vector2(pier.end.x, pier.position.y), pier.end)
	_wall(body, Vector2(pier.position.x, pier.end.y), pier.end)
	_wall(body, deck.position, Vector2(deck.end.x, deck.position.y))
	_wall(body, Vector2(deck.position.x, deck.end.y), deck.end)
	_wall(body, deck.position, Vector2(deck.position.x, deck.end.y))
	_wall(body, Vector2(deck.end.x, deck.position.y), deck.end)
	var novo_deck: Rect2 = WorldLayout.NOVO_DECK
	_wall(body, novo_deck.position, Vector2(novo_deck.end.x, novo_deck.position.y))
	_wall(body, novo_deck.position, Vector2(novo_deck.position.x, novo_deck.end.y))
	_wall(body, Vector2(novo_deck.end.x, novo_deck.position.y), novo_deck.end)
	_wall(body, Vector2(novo_deck.position.x, novo_deck.end.y), novo_deck.end)
	var ita_deck: Rect2 = WorldLayout.ITA_DECK
	_wall(body, ita_deck.position, Vector2(ita_deck.end.x, ita_deck.position.y))
	_wall(body, ita_deck.position, Vector2(ita_deck.position.x, ita_deck.end.y))
	_wall(body, Vector2(ita_deck.end.x, ita_deck.position.y), ita_deck.end)
	_wall(body, Vector2(ita_deck.position.x, ita_deck.end.y), ita_deck.end)
	var careiro_deck: Rect2 = WorldLayout.CAREIRO_DECK
	_wall(body, careiro_deck.position, Vector2(careiro_deck.end.x, careiro_deck.position.y))
	_wall(body, careiro_deck.position, Vector2(careiro_deck.position.x, careiro_deck.end.y))
	_wall(body, Vector2(careiro_deck.end.x, careiro_deck.position.y), careiro_deck.end)
	_wall(body, Vector2(careiro_deck.position.x, careiro_deck.end.y), careiro_deck.end)
	for stall: Rect2 in WorldLayout.CAREIRO_STALLS:
		var counter: CollisionShape3D = _box_shape(Vector3(stall.size.x, 1.0, stall.size.y))
		counter.position = Vector3(stall.get_center().x, WorldLayout.CAREIRO_DECK_Y + 0.5, stall.get_center().y)
		body.add_child(counter)


func _wall(body: StaticBody3D, from: Vector2, to: Vector2) -> void:
	var span: Vector2 = (to - from).abs()
	var node: CollisionShape3D = _box_shape(Vector3(span.x + 0.2, 6.0, span.y + 0.2))
	node.position = Vector3((from.x + to.x) / 2.0, 1.0, (from.y + to.y) / 2.0)
	body.add_child(node)


func _box_shape(size: Vector3) -> CollisionShape3D:
	var shape: BoxShape3D = BoxShape3D.new()
	shape.size = size
	var node: CollisionShape3D = CollisionShape3D.new()
	node.shape = shape
	return node
