class_name ItacoatiaraProps
extends Node3D
## The fifth lighthouse on the boardwalk and colourful riverboats moored
## at the grain port, so the terminal reads alive from the water.

const LENS_GLOW: Color = Color("ffd680")
const BOATS: Array[Dictionary] = [
	{"at": Vector3(898, 0, 63), "hull": Color("2e7d6b"), "roof": Color("f2e3c6")},
	{"at": Vector3(950, 0, 65), "hull": Color("c93b2e"), "roof": Color("e8b13c")},
	{"at": Vector3(966, 0, 58), "hull": Color("2468a8"), "roof": Color("f2e3c6")},
]

var _lens_material: StandardMaterial3D = StandardMaterial3D.new()
var _glow: MeshInstance3D = MeshInstance3D.new()
var _boats: Node3D = Node3D.new()
var _phase: float = 0.0


func _ready() -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	_build_lighthouse(builder)
	add_child(builder.instance("ItacoatiaraLighthouse"))
	_boats.name = "MooredBoats"
	add_child(_boats)
	for entry: Dictionary in BOATS:
		_build_boat(entry)
	set_lit(false)


func _process(delta: float) -> void:
	_phase = fposmod(_phase + delta, TAU)
	_boats.position.y = sin(_phase * 1.4) * 0.07


func set_lit(lit: bool) -> void:
	_lens_material.albedo_color = LENS_GLOW if lit else Color("5c665f")
	_lens_material.emission_enabled = lit
	_glow.visible = lit


func is_lit() -> bool:
	return _glow.visible


func _build_lighthouse(mesh: MeshBuilder) -> void:
	var spot: Vector2 = ItacoatiaraChapter.LIGHTHOUSE_SPOT
	var base: Vector3 = Vector3(spot.x, WorldLayout.ITA_DECK_Y, spot.y)
	mesh.prism(base, 1.5, 1.3, 0.6, 10, Palette.STONE)
	mesh.prism(base + Vector3.UP * 0.6, 1.1, 0.95, 2.2, 10, Palette.WHITE)
	mesh.prism(base + Vector3.UP * 2.8, 0.95, 0.82, 2.0, 10, Color("1f8a4c"))
	mesh.prism(base + Vector3.UP * 4.8, 0.82, 0.72, 1.8, 10, Palette.WHITE)
	mesh.prism(base + Vector3.UP * 6.6, 0.95, 0.95, 0.22, 10, Palette.IRON)
	mesh.prism(base + Vector3.UP * 8.0, 0.85, 0.08, 0.9, 10, Color("1f8a4c"))
	var lamp: Vector3 = base + Vector3.UP * 7.35
	_lens_material.emission = LENS_GLOW
	_lens_material.emission_energy_multiplier = 2.4
	add_child(_sphere(lamp, Vector3(0.62, 0.58, 0.62), _lens_material))
	var quad: QuadMesh = QuadMesh.new()
	quad.size = Vector2(11, 11)
	var glow_material: ShaderMaterial = ShaderMaterial.new()
	glow_material.shader = preload("res://shaders/lighthouse_glow.gdshader")
	quad.material = glow_material
	_glow.mesh = quad
	_glow.position = lamp
	_glow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_glow)
	var frame: Transform3D = Transform3D(Basis(Vector3.UP, PI), base + Vector3(0, 1.7, -1.25))
	add_child(SignLabel.board(mesh, frame, "FAROL DE\nITACOATIARA", Vector2(2.4, 1.0), 0.34))


func _build_boat(entry: Dictionary) -> void:
	var mesh: MeshBuilder = MeshBuilder.new()
	var at: Vector3 = entry["at"]
	at.y = WorldLayout.WATER_Y
	var hull: Color = entry["hull"]
	var roof: Color = entry["roof"]
	mesh.box(at + Vector3(0, 0.55, 0), Vector3(11, 1.1, 2.8), hull)
	mesh.box(at + Vector3(5.9, 0.75, 0), Vector3(1.6, 0.7, 1.7), hull)
	mesh.box(at + Vector3(0, 1.15, 0), Vector3(10.6, 0.18, 3.0), Palette.WOOD)
	mesh.box(at + Vector3(-0.6, 1.25, 0), Vector3(7.6, 1.9, 2.3), Palette.WHITE)
	for x: float in [-3.4, -1.7, 0.0, 1.7]:
		mesh.panel(at + Vector3(x, 1.85, 1.17), 1.15, 0.85, Palette.GLASS)
		mesh.panel(at + Vector3(x, 1.85, -1.17), 1.15, 0.85, Palette.GLASS)
	mesh.gable(at + Vector3(-0.6, 3.15, 0), Vector3(8.4, 0.8, 3.1), roof, true)
	for x: float in [-4.2, -1.4, 1.4, 4.2]:
		mesh.prism(at + Vector3(x, 0.35, 1.45), 0.34, 0.34, 0.68, 8, Palette.IRON)
	_boats.add_child(mesh.instance("MooredBoat"))


func _sphere(at: Vector3, dimensions: Vector3, material: StandardMaterial3D) -> MeshInstance3D:
	var sphere: SphereMesh = SphereMesh.new()
	sphere.radius = 1.0
	sphere.height = 2.0
	sphere.radial_segments = 16
	sphere.rings = 8
	var node: MeshInstance3D = MeshInstance3D.new()
	node.mesh = sphere
	node.position = at
	node.scale = dimensions
	node.material_override = material
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return node
