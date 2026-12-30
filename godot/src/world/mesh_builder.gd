class_name MeshBuilder
extends RefCounted
## Collects painted primitives and turns them into one mesh with vertex colours,
## so that a whole building costs a single draw call.
##
## `frame` moves and turns everything added after it is set. Facades are written
## facing +z and placed with facing().

static var _material: StandardMaterial3D

var frame: Transform3D = Transform3D.IDENTITY
var material: Material
var casts_shadow: bool = false
## Optional world-scale UV projection for flat, static meshes.
var planar_uv_scale: float = 0.0

var _vertices: PackedVector3Array = []
var _normals: PackedVector3Array = []
var _colors: PackedColorArray = []
var _uvs: PackedVector2Array = []


static func paint() -> StandardMaterial3D:
	if _material == null:
		_material = StandardMaterial3D.new()
		_material.vertex_color_use_as_albedo = true
		_material.vertex_color_is_srgb = true
		_material.roughness = 1.0
		_material.metallic_specular = 0.0
		_material.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX
	return _material


## Frame whose +z points out of a wall. quarter_turns: 0 south, 1 east, 2 north, 3 west.
static func facing(origin: Vector3, quarter_turns: int) -> Transform3D:
	return Transform3D(Basis(Vector3.UP, quarter_turns * PI / 2.0), origin)


func triangle_count() -> int:
	@warning_ignore("integer_division")
	return _vertices.size() / 3


## Corners counterclockwise when seen from outside.
func triangle(
	a: Vector3, b: Vector3, c: Vector3, color: Color, normals: PackedVector3Array = []
) -> void:
	var p: Vector3 = frame * a
	var q: Vector3 = frame * b
	var r: Vector3 = frame * c
	var normal: Vector3 = (q - p).cross(r - p).normalized()
	# Godot draws the clockwise side.
	_vertices.append(p)
	_vertices.append(r)
	_vertices.append(q)
	for index: int in [0, 2, 1]:
		_normals.append(normal if normals.is_empty() else (frame.basis * normals[index]).normalized())
		_colors.append(color)


func quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, color: Color) -> void:
	triangle(a, b, c, color)
	triangle(a, c, d, color)


## Paints a whole slope with a repeatable UV rectangle.
func tiled_quad(
	a: Vector3, b: Vector3, c: Vector3, d: Vector3, repeat: Vector2, color: Color
) -> void:
	_uvs.resize(_vertices.size())
	quad(a, b, c, d, color)
	_uvs.append_array([Vector2.ZERO, repeat, Vector2(repeat.x, 0),
		Vector2.ZERO, Vector2(0, repeat.y), repeat])


## Round profile with an axis between two points.
func beam(
	from: Vector3, to: Vector3, bottom: float, top: float, sides: int, color: Color
) -> void:
	var axis: Vector3 = to - from
	var held: Transform3D = frame
	frame *= Transform3D(Basis(Quaternion(Vector3.UP, axis.normalized())), from)
	prism(Vector3.ZERO, bottom, top, axis.length(), sides, color)
	frame = held


## Smooth original silhouettes with a small, controllable mesh budget.
func ellipsoid(
	center: Vector3, radii: Vector3, color: Color, rings: int = 5, segments: int = 10
) -> void:
	for ring: int in rings:
		var low_angle: float = -PI / 2.0 + PI * ring / rings
		var high_angle: float = -PI / 2.0 + PI * (ring + 1) / rings
		for segment: int in segments:
			var a: Vector3 = _spoke(TAU * segment / segments)
			var b: Vector3 = _spoke(TAU * (segment + 1) / segments)
			var lower_a: Vector3 = a * cos(low_angle) + Vector3.UP * sin(low_angle)
			var lower_b: Vector3 = b * cos(low_angle) + Vector3.UP * sin(low_angle)
			var upper_a: Vector3 = a * cos(high_angle) + Vector3.UP * sin(high_angle)
			var upper_b: Vector3 = b * cos(high_angle) + Vector3.UP * sin(high_angle)
			var p: Vector3 = center + lower_a * radii
			var q: Vector3 = center + lower_b * radii
			var r: Vector3 = center + upper_b * radii
			var t: Vector3 = center + upper_a * radii
			if ring > 0:
				triangle(p, q, r, color, [lower_a / radii, lower_b / radii, upper_b / radii])
			if ring < rings - 1:
				triangle(p, r, t, color, [lower_a / radii, upper_b / radii, upper_a / radii])


## Box standing on `base`, the centre of its lower face. The underside is left out.
func box(base: Vector3, size: Vector3, color: Color, underside: bool = false) -> void:
	var x: float = size.x / 2.0
	var z: float = size.z / 2.0
	var h: Vector3 = Vector3(0, size.y, 0)
	var sw: Vector3 = base + Vector3(-x, 0, z)
	var se: Vector3 = base + Vector3(x, 0, z)
	var ne: Vector3 = base + Vector3(x, 0, -z)
	var nw: Vector3 = base + Vector3(-x, 0, -z)
	quad(sw, se, se + h, sw + h, color)
	quad(se, ne, ne + h, se + h, color)
	quad(ne, nw, nw + h, ne + h, color)
	quad(nw, sw, sw + h, nw + h, color)
	quad(sw + h, se + h, ne + h, nw + h, color)
	if underside:
		quad(nw, ne, se, sw, color)


## Column, cone or tapered tower standing on `base`.
func prism(
	base: Vector3, bottom: float, top: float, height: float, sides: int, color: Color,
	turn: float = 0.0
) -> void:
	var up: Vector3 = Vector3(0, height, 0)
	for i: int in sides:
		var a: Vector3 = _spoke(turn + TAU * i / sides)
		var b: Vector3 = _spoke(turn + TAU * (i + 1) / sides)
		if top > 0.001:
			quad(base + a * bottom, base + b * bottom, base + b * top + up, base + a * top + up, color)
			triangle(base + up, base + a * top + up, base + b * top + up, color)
		else:
			triangle(base + a * bottom, base + b * bottom, base + up, color)


## Triangular roof standing on `base`, with the ridge along z, or along x.
func gable(base: Vector3, size: Vector3, color: Color, ridge_along_x: bool = false) -> void:
	var held: Transform3D = frame
	var span: Vector3 = size
	if ridge_along_x:
		frame = frame * Transform3D(Basis(Vector3.UP, PI / 2.0), base)
		span = Vector3(size.z, size.y, size.x)
	else:
		frame = frame * Transform3D(Basis.IDENTITY, base)
	var x: float = span.x / 2.0
	var z: float = span.z / 2.0
	var front: Vector3 = Vector3(0, span.y, z)
	var back: Vector3 = Vector3(0, span.y, -z)
	triangle(Vector3(-x, 0, z), Vector3(x, 0, z), front, color)
	triangle(Vector3(x, 0, -z), Vector3(-x, 0, -z), back, color)
	quad(Vector3(x, 0, z), Vector3(x, 0, -z), back, front, color)
	quad(Vector3(-x, 0, -z), Vector3(-x, 0, z), front, back, color)
	frame = held


## Flat panel on a wall facing +z; `base` is the middle of its lower edge.
func panel(base: Vector3, width: float, height: float, color: Color) -> void:
	var x: Vector3 = Vector3(width / 2.0, 0, 0)
	var up: Vector3 = Vector3(0, height, 0)
	quad(base - x, base + x, base + x + up, base - x + up, color)


## Half disc on a wall facing +z, coloured in wedges.
func fan(center: Vector3, radius: float, colors: Array[Color], steps: int = 8) -> void:
	for i: int in steps:
		var a: float = PI * i / steps
		var b: float = PI * (i + 1) / steps
		@warning_ignore("integer_division")
		var color: Color = colors[i * colors.size() / steps]
		triangle(
			center,
			center + Vector3(cos(a), sin(a), 0) * radius,
			center + Vector3(cos(b), sin(b), 0) * radius,
			color
		)


## Disc on a wall facing +z.
func disc(center: Vector3, radius: float, color: Color, steps: int = 14) -> void:
	for i: int in steps:
		var a: float = TAU * i / steps
		var b: float = TAU * (i + 1) / steps
		triangle(
			center,
			center + Vector3(cos(a), sin(a), 0) * radius,
			center + Vector3(cos(b), sin(b), 0) * radius,
			color
		)


## Window or door with a round top and a painted frame around it.
func arch(
	base: Vector3, width: float, height: float, trim: Color, inside: Color, border: float = 0.18
) -> void:
	var straight: float = height - width / 2.0
	panel(base, width + border * 2.0, straight, trim)
	fan(base + Vector3(0, straight, 0), width / 2.0 + border, [trim])
	var front: Vector3 = base + Vector3(0, 0, 0.03)
	panel(front, width, straight, inside)
	fan(front + Vector3(0, straight, 0), width / 2.0, [inside])


## Dome of revolution; `color_at` receives ring and segment and returns a Color.
func dome(
	base: Vector3, radius: float, height: float, rings: int, segments: int, color_at: Callable
) -> void:
	for ring: int in rings:
		var low: float = PI / 2.0 * ring / rings
		var high: float = PI / 2.0 * (ring + 1) / rings
		var low_up: Vector3 = Vector3(0, sin(low) * height, 0)
		var high_up: Vector3 = Vector3(0, sin(high) * height, 0)
		for segment: int in segments:
			var a: Vector3 = _spoke(TAU * segment / segments) * radius
			var b: Vector3 = _spoke(TAU * (segment + 1) / segments) * radius
			var color: Color = color_at.call(ring, segment)
			quad(
				base + a * cos(low) + low_up,
				base + b * cos(low) + low_up,
				base + b * cos(high) + high_up,
				base + a * cos(high) + high_up,
				color
			)


func build() -> ArrayMesh:
	var mesh: ArrayMesh = ArrayMesh.new()
	if _vertices.is_empty():
		return mesh
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = _vertices
	arrays[Mesh.ARRAY_NORMAL] = _normals
	arrays[Mesh.ARRAY_COLOR] = _colors
	if not _uvs.is_empty():
		_uvs.resize(_vertices.size())
		arrays[Mesh.ARRAY_TEX_UV] = _uvs
	elif planar_uv_scale > 0.0:
		arrays[Mesh.ARRAY_TEX_UV] = _planar_uvs()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	mesh.surface_set_material(0, material if material != null else paint())
	return mesh


func _planar_uvs() -> PackedVector2Array:
	var uvs: PackedVector2Array = []
	uvs.resize(_vertices.size())
	for triangle_start: int in range(0, _vertices.size(), 3):
		var axis: int = _normals[triangle_start].abs().max_axis_index()
		for i: int in range(triangle_start, triangle_start + 3):
			var vertex: Vector3 = _vertices[i]
			var uv: Vector2
			match axis:
				Vector3.AXIS_X: uv = Vector2(vertex.z, -vertex.y)
				Vector3.AXIS_Y: uv = Vector2(vertex.x, vertex.z)
				_: uv = Vector2(vertex.x, -vertex.y)
			uvs[i] = uv * planar_uv_scale
	return uvs


func instance(node_name: String) -> MeshInstance3D:
	var node: MeshInstance3D = MeshInstance3D.new()
	node.name = node_name
	node.mesh = build()
	node.cast_shadow = (GeometryInstance3D.SHADOW_CASTING_SETTING_ON if casts_shadow
		else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF)
	return node


## Counterclockwise from above, starting at +x.
func _spoke(angle: float) -> Vector3:
	return Vector3(cos(angle), 0, -sin(angle))
