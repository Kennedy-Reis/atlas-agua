class_name ChapterProps
extends Node3D
## Chapter furniture on the pontoon: the river gauge board with its guard,
## the crate stack by the pier and the small lighthouse at the far end.
## The lamp stays dark until the chapter lights it.

var _lamp: MeshInstance3D
var _lamp_material: StandardMaterial3D
var _light: OmniLight3D
var _lit: bool = false


func _init() -> void:
	name = "ChapterProps"
	var builder: MeshBuilder = MeshBuilder.new()
	_gauge(builder)
	_crates(builder)
	_lighthouse(builder)
	add_child(builder.instance("ChapterMesh"))
	_guard()
	_lamp = MeshInstance3D.new()
	_lamp.name = "LighthouseLamp"
	var sphere: SphereMesh = SphereMesh.new()
	sphere.radius = 0.34
	sphere.height = 0.68
	_lamp.mesh = sphere
	_lamp.position = Vector3(
		ManausChapter.LIGHTHOUSE_SPOT.x, WorldLayout.PIER_Y + 4.35, ManausChapter.LIGHTHOUSE_SPOT.y
	)
	_lamp_material = StandardMaterial3D.new()
	_lamp_material.albedo_color = Color("6b6252")
	_lamp.material_override = _lamp_material
	_lamp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_lamp)
	_light = OmniLight3D.new()
	_light.position = _lamp.position
	_light.light_color = Palette.LAMP_GLOW
	_light.omni_range = 14.0
	_light.visible = false
	add_child(_light)
	set_lit(false)


func set_lit(lit: bool) -> void:
	_lit = lit
	if _lamp_material != null:
		_lamp_material.albedo_color = Palette.LAMP_GLOW if lit else Color("6b6252")
		_lamp_material.emission_enabled = lit
		_lamp_material.emission = Palette.GOLD
		_lamp_material.emission_energy_multiplier = 2.2 if lit else 0.0
	if _light != null:
		_light.visible = lit


func is_lit() -> bool:
	return _lit


func _gauge(builder: MeshBuilder) -> void:
	var spot: Vector2 = ManausChapter.GAUGE_SPOT
	var base: Vector3 = Vector3(spot.x, WorldLayout.PIER_Y, spot.y + 0.8)
	builder.box(base + Vector3(-0.55, 0, 0), Vector3(0.14, 2.2, 0.14), Palette.DARK_WOOD)
	builder.box(base + Vector3(0.55, 0, 0), Vector3(0.14, 2.2, 0.14), Palette.DARK_WOOD)
	# The ruler board faces the gangway, with yesterday's and today's marks.
	var frame: Transform3D = Transform3D(
		Basis(Vector3.UP, PI), base + Vector3(0, 1.55, 0)
	)
	add_child(SignLabel.board(
		builder, frame, "RÉGUA DO RIO\nontem 42 cm · hoje 67 cm", Vector2(2.3, 1.15), 0.34
	))
	for i: int in 6:
		var y: float = 0.35 + i * 0.28
		builder.box(
			base + Vector3(-0.32, y, -0.09), Vector3(0.5 if i % 2 == 0 else 0.3, 0.045, 0.03),
			Palette.SIGN_TEXT
		)
	_collider(Vector3(spot.x, WorldLayout.PIER_Y + 1.0, spot.y + 0.8), Vector3(1.5, 2.2, 0.5))


func _crates(builder: MeshBuilder) -> void:
	var spot: Vector2 = ManausChapter.HOLD_SPOT
	var places: Array[Vector3] = [
		Vector3(spot.x + 1.7, WorldLayout.PIER_Y, spot.y - 0.6),
		Vector3(spot.x + 1.7, WorldLayout.PIER_Y, spot.y + 0.75),
		Vector3(spot.x + 1.7, WorldLayout.PIER_Y + 1.05, spot.y + 0.05),
		Vector3(spot.x + 3.0, WorldLayout.PIER_Y, spot.y + 0.1),
	]
	for place: Vector3 in places:
		builder.box(place, Vector3(1.15, 1.05, 1.15), Palette.WOOD)
		builder.box(place + Vector3(0, 1.05, 0), Vector3(1.22, 0.08, 1.22), Palette.DARK_WOOD)
	var frame: Transform3D = Transform3D(
		Basis(Vector3.UP, PI), Vector3(spot.x + 1.7, WorldLayout.PIER_Y + 2.55, spot.y + 0.05)
	)
	add_child(SignLabel.board(builder, frame, "PORÃO", Vector2(1.7, 0.62), 0.4))
	_collider(
		Vector3(spot.x + 2.3, WorldLayout.PIER_Y + 1.0, spot.y + 0.1), Vector3(2.8, 2.2, 2.6)
	)


func _lighthouse(builder: MeshBuilder) -> void:
	var spot: Vector2 = ManausChapter.LIGHTHOUSE_SPOT
	var base: Vector3 = Vector3(spot.x, WorldLayout.PIER_Y, spot.y)
	builder.prism(base, 0.95, 0.8, 0.5, 10, Palette.STONE)
	builder.prism(base + Vector3(0, 0.5, 0), 0.72, 0.6, 1.25, 10, Palette.WHITE)
	builder.prism(base + Vector3(0, 1.75, 0), 0.62, 0.52, 1.0, 10, Palette.MOSAIC_RED)
	builder.prism(base + Vector3(0, 2.75, 0), 0.54, 0.46, 1.0, 10, Palette.WHITE)
	builder.prism(base + Vector3(0, 3.75, 0), 0.62, 0.62, 0.16, 10, Palette.IRON)
	builder.prism(base + Vector3(0, 4.72, 0), 0.55, 0.05, 0.62, 10, Palette.IRON)
	var frame: Transform3D = Transform3D(
		Basis(Vector3.UP, PI), base + Vector3(0, 1.15, -0.78)
	)
	add_child(SignLabel.board(builder, frame, "FAROL DE\nMANAUS", Vector2(1.55, 0.85), 0.3))
	_collider(base + Vector3(0, 1.6, 0), Vector3(1.7, 3.4, 1.7))


func _guard() -> void:
	var look: FigureBuilder.Look = FigureBuilder.Look.new()
	look.shirt = Palette.IRON
	look.trousers = Color("33413a")
	look.skin = Palette.SKINS[1]
	look.has_hat = true
	var guard: Figure = Figure.new(look)
	guard.name = "PortGuard"
	guard.animated = false
	guard.position = Vector3(
		ManausChapter.GUARD_SPOT.x, WorldLayout.PIER_Y, ManausChapter.GUARD_SPOT.y
	)
	guard.rotation.y = PI + 0.35
	var body: StaticBody3D = StaticBody3D.new()
	body.collision_layer = NpcBody.CHARACTER_LAYER
	body.collision_mask = 0
	body.add_child(NpcBody.make_shape())
	guard.add_child(body)
	add_child(guard)


func _collider(center: Vector3, size: Vector3) -> void:
	var body: StaticBody3D = StaticBody3D.new()
	body.collision_layer = 1
	body.collision_mask = 0
	var shape: BoxShape3D = BoxShape3D.new()
	shape.size = size
	var node: CollisionShape3D = CollisionShape3D.new()
	node.shape = shape
	node.position = center
	body.add_child(node)
	add_child(body)
