class_name EncontroProps
extends Node3D
## Procedural river landmarks for the survey and the second lighthouse.

const JADE: Color = Color("53a58f")
const DEEP_JADE: Color = Color("24685f")
const SAND: Color = Color("e2c488")
const LENS_GLOW: Color = Color("ffd680")
const SIDES: int = 14
const SPINE: Array[Vector3] = [
	Vector3(31, -2.3, -6), Vector3(27, -1.45, -6), Vector3(23, -0.5, -3),
	Vector3(18, -0.2, 1), Vector3(13, -0.65, -0.5), Vector3(10, -0.7, -5),
	Vector3(6, 0.2, -7), Vector3(2, 1.9, -5), Vector3(0, 4.0, -2),
	Vector3(-1, 4.5, 0), Vector3(-2.4, 4.15, 2), Vector3(-3.4, 3.95, 3),
]
const WIDTHS: Array[float] = [0.04, 0.4, 0.85, 1.15, 1.42, 1.6, 1.5, 1.15, 1.08, 1.62, 1.22, 0.05]
const HEIGHTS: Array[float] = [0.04, 0.4, 0.74, 1.0, 1.15, 1.2, 1.12, 1.02, 1.05, 1.04, 0.68, 0.05]

var _guardian: Node3D = Node3D.new()
var _lens_material: StandardMaterial3D = StandardMaterial3D.new()
var _glow: MeshInstance3D = MeshInstance3D.new()
var _phase: float = 0.0


func _ready() -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	_build_lighthouse(builder)
	_build_buoys(builder, EncontroChapter.NEGRO_SURVEY, Color("6bdaca"))
	_build_buoys(builder, EncontroChapter.SOLIMOES_SURVEY, Color("ffac5b"))
	add_child(builder.instance("SurveyAndLighthouse"))
	_guardian.name = "CobraGrande"
	_guardian.position = Vector3(EncontroChapter.GUARDIAN_SPOT.x, 0, EncontroChapter.GUARDIAN_SPOT.y)
	_build_guardian()
	add_child(_guardian)
	set_progress(false, false)


func _process(delta: float) -> void:
	_phase = fposmod(_phase + delta, TAU)
	_guardian.position.y = sin(_phase) * 0.16


func set_progress(guardian_visible: bool, lit: bool) -> void:
	_guardian.visible = guardian_visible
	set_process(guardian_visible)
	_lens_material.albedo_color = LENS_GLOW if lit else Color("3c635f")
	_lens_material.emission_enabled = lit
	_glow.visible = lit


func is_lit() -> bool:
	return _glow.visible


func _build_lighthouse(mesh: MeshBuilder) -> void:
	var base: Vector3 = Vector3(587, -1.5, 37)
	mesh.prism(base, 5.8, 4.8, 2.0, 10, Palette.STONE)
	mesh.prism(base + Vector3.UP * 2.0, 2.8, 2.4, 4.2, 10, Palette.WHITE)
	mesh.prism(base + Vector3.UP * 6.2, 2.4, 1.95, 4.4, 10, DEEP_JADE)
	mesh.prism(base + Vector3.UP * 10.6, 1.95, 1.75, 3.2, 10, Palette.WHITE)
	mesh.prism(base + Vector3.UP * 13.8, 2.4, 2.4, 0.45, 10, Palette.IRON)
	for post: int in 10:
		var angle: float = post * TAU / 10.0
		var outward: Vector3 = Vector3(cos(angle), 0, sin(angle))
		mesh.box(base + outward * 1.76 + Vector3.UP * 14.25, Vector3(0.15, 2.9, 0.15), Palette.IRON)
	mesh.prism(base + Vector3.UP * 17.05, 2.25, 0.36, 1.5, 10, Color("9b5f41"))
	mesh.prism(base + Vector3.UP * 18.55, 0.16, 0.07, 0.75, 6, Palette.IRON)
	var lamp_position: Vector3 = base + Vector3.UP * 15.65
	_lens_material.emission = LENS_GLOW
	_lens_material.emission_energy_multiplier = 2.4
	add_child(_sphere(lamp_position, Vector3(1.12, 1.16, 1.12), _lens_material))
	var quad: QuadMesh = QuadMesh.new()
	quad.size = Vector2(14, 14)
	var glow_material: ShaderMaterial = ShaderMaterial.new()
	glow_material.shader = preload("res://shaders/lighthouse_glow.gdshader")
	quad.material = glow_material
	_glow.mesh = quad
	_glow.position = lamp_position
	_glow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_glow)


func _build_buoys(mesh: MeshBuilder, pair: Array[Vector2], color: Color) -> void:
	for point: Vector2 in pair:
		var base: Vector3 = Vector3(point.x, WorldLayout.WATER_Y - 0.15, point.y)
		mesh.prism(base, 0.85, 0.58, 0.48, 10, color)
		mesh.prism(base + Vector3.UP * 0.48, 0.44, 0.22, 0.75, 8, Palette.WHITE)
		mesh.prism(base + Vector3.UP * 1.23, 0.28, 0.14, 0.47, 6, color)


func _build_guardian() -> void:
	var mesh: MeshBuilder = MeshBuilder.new()
	var previous: PackedVector3Array = _ring(0.0)
	var segments: int = (SPINE.size() - 1) * 6
	for segment: int in range(1, segments + 1):
		var ring: PackedVector3Array = _ring(float(segment) / 6.0)
		for side: int in SIDES:
			var next: int = (side + 1) % SIDES
			var height: float = sin((side + 0.5) * TAU / SIDES)
			var color: Color = DEEP_JADE.lerp(JADE, clampf(height + 0.4, 0.0, 1.0))
			if height < -0.5:
				color = SAND.lerp(JADE, 0.32)
			elif absf(height) < 0.45 and (segment + side) % 8 < 2 and segment < segments - 14:
				color = SAND.lerp(JADE, 0.46)
			mesh.quad(previous[side], previous[next], ring[next], ring[side], color)
		previous = ring
	_guardian.add_child(mesh.instance("GuardianBody"))
	var eye_material: StandardMaterial3D = StandardMaterial3D.new()
	eye_material.albedo_color = Color("ffd99c")
	var pupil_material: StandardMaterial3D = StandardMaterial3D.new()
	pupil_material.albedo_color = Color("173e39")
	var across: Vector3 = Vector3(0.8, 0, 0.6)
	for side: float in [-1.0, 1.0]:
		var eye: Vector3 = Vector3(-1.45, 4.66, 0.7) + across * side * 1.33
		_guardian.add_child(_sphere(eye, Vector3(0.36, 0.32, 0.36), eye_material))
		var pupil: Vector3 = eye + across * side * 0.25 + Vector3(-0.11, 0.02, 0.11)
		_guardian.add_child(_sphere(pupil, Vector3(0.19, 0.21, 0.19), pupil_material))


func _ring(t: float) -> PackedVector3Array:
	var index: int = mini(floori(t), SPINE.size() - 2)
	var weight: float = t - index
	var forward: Vector3 = SPINE[index].direction_to(SPINE[index + 1])
	var before: Vector3 = SPINE[maxi(0, index - 1)]
	var after: Vector3 = SPINE[mini(index + 2, SPINE.size() - 1)]
	var start: Vector3 = SPINE[index]
	var end: Vector3 = SPINE[index + 1]
	var center: Vector3 = start.cubic_interpolate(end, before, after, weight)
	var near: Vector3 = start.cubic_interpolate(end, before, after, weight + 0.04)
	if not center.is_equal_approx(near):
		forward = center.direction_to(near)
	var side: Vector3 = Vector3.UP.cross(forward).normalized()
	var up: Vector3 = forward.cross(side)
	var width: float = lerpf(WIDTHS[index], WIDTHS[index + 1], weight)
	var height: float = lerpf(HEIGHTS[index], HEIGHTS[index + 1], weight)
	var ring: PackedVector3Array = []
	for step: int in SIDES:
		var angle: float = step * TAU / SIDES
		ring.append(center + side * cos(angle) * width + up * sin(angle) * height)
	return ring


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
