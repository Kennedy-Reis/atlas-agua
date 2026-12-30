class_name JiminBuilder
extends RefCounted
## Original low-poly cat, facing +Z. Each animated part is one painted surface.

const COAT: Color = Color("242731")
const CHEST: Color = Color("2d2f39")
const MUZZLE: Color = Color("343640")
const PAW: Color = Color("20222b")
const PINK: Color = Color("b77a87")
const BOW: Color = Palette.MOSAIC_RED
const LEG_LENGTH: float = 0.30


static func body() -> ArrayMesh:
	var mesh: MeshBuilder = MeshBuilder.new()
	mesh.ellipsoid(Vector3(0, 0, -0.045), Vector3(0.174, 0.169, 0.356), COAT, 5, 12)
	mesh.ellipsoid(Vector3(0, 0.04, 0.206), Vector3(0.151, 0.185, 0.181), CHEST, 5, 10)
	var knot: Vector3 = Vector3(0, -0.065, 0.374)
	for side: float in [-1.0, 1.0]:
		var low: Vector3 = knot + Vector3(side * 0.114, -0.052, -0.014)
		var high: Vector3 = knot + Vector3(side * 0.114, 0.052, -0.012)
		var edge: Vector3 = knot + Vector3(side * 0.137, 0.035, -0.017)
		var hem: Vector3 = knot + Vector3(side * 0.134, -0.039, -0.019)
		var fold: Vector3 = knot + Vector3(side * 0.082, 0.004, 0.015)
		var border: Array[Vector3] = [knot, low, hem, edge, high]
		for i: int in border.size():
			var a: Vector3 = border[i]
			var b: Vector3 = border[(i + 1) % border.size()]
			var dye: Color = BOW.darkened(0.17) if i < 2 else BOW
			mesh.triangle(fold, a if side > 0 else b, b if side > 0 else a, dye)
			mesh.triangle(knot - Vector3(0, 0, 0.026), b if side > 0 else a, a if side > 0 else b, dye)
	mesh.ellipsoid(knot + Vector3(0, 0, 0.013), Vector3(0.033, 0.036, 0.023), BOW.lightened(0.08), 4, 8)
	return mesh.build()


static func head() -> ArrayMesh:
	var mesh: MeshBuilder = MeshBuilder.new()
	mesh.ellipsoid(Vector3(0, 0.050, 0.048), Vector3(0.229, 0.177, 0.188), COAT, 6, 14)
	for side: float in [-1.0, 1.0]:
		mesh.ellipsoid(Vector3(side * 0.056, 0.009, 0.197), Vector3(0.080, 0.055, 0.057), MUZZLE, 4, 8)
		_eye(mesh, side)
		for i: int in 3:
			var root: Vector3 = Vector3(side * 0.102, 0.026 - i * 0.014, 0.232 - i * 0.003)
			var tip: Vector3 = Vector3(side * (0.300 - i * 0.016), 0.056 - i * 0.049, 0.206)
			mesh.beam(root, tip, 0.0038, 0.0012, 4, Color("8e8490"))
	var left: Vector3 = Vector3(-0.039, 0.053, 0.244)
	var right: Vector3 = Vector3(0.039, 0.053, 0.244)
	var tip: Vector3 = Vector3(0, 0.017, 0.249)
	var bridge: Vector3 = Vector3(0, 0.062, 0.244)
	var front: Vector3 = Vector3(0, 0.044, 0.265)
	mesh.triangle(tip, right, front, PINK.darkened(0.29))
	mesh.triangle(right, bridge, front, PINK.darkened(0.19))
	mesh.triangle(bridge, left, front, PINK.darkened(0.19))
	mesh.triangle(left, tip, front, PINK.darkened(0.29))
	var mouth: Vector3 = Vector3(0, -0.016, 0.252)
	mesh.beam(tip, mouth, 0.005, 0.006, 4, PAW)
	for side: float in [-1.0, 1.0]:
		mesh.beam(mouth, Vector3(side * 0.040, -0.027, 0.244), 0.006, 0.0025, 4, PAW)
	return mesh.build()


static func _eye(mesh: MeshBuilder, side: float) -> void:
	mesh.frame = Transform3D(Basis(Vector3.UP, side * 0.37), Vector3(side * 0.109, 0.099, 0.201))
	mesh.ellipsoid(Vector3.ZERO, Vector3(0.068, 0.050, 0.024), Color("191922"), 5, 10)
	mesh.ellipsoid(Vector3(0, 0.002, 0.014), Vector3(0.053, 0.037, 0.018), Color("af9458"), 5, 10)
	mesh.ellipsoid(Vector3(-side * 0.006, 0.003, 0.029), Vector3(0.039, 0.033, 0.010), PAW, 4, 10)
	mesh.ellipsoid(Vector3(-0.015, 0.015, 0.039), Vector3(0.009, 0.010, 0.004), Palette.WHITE, 3, 6)
	mesh.frame = Transform3D.IDENTITY


static func ear() -> ArrayMesh:
	var mesh: MeshBuilder = MeshBuilder.new()
	var left: Vector3 = Vector3(-0.091, -0.021, 0.035)
	var right: Vector3 = Vector3(0.092, -0.020, 0.026)
	var shoulder: Vector3 = Vector3(0.064, 0.121, 0.013)
	var tip: Vector3 = Vector3(0.030, 0.192, -0.010)
	var back: Vector3 = Vector3(0.020, 0.008, -0.064)
	var cup: Vector3 = Vector3(0.009, 0.055, 0.036)
	var border: Array[Vector3] = [left, right, shoulder, tip]
	for i: int in border.size():
		var a: Vector3 = border[i]
		var b: Vector3 = border[(i + 1) % border.size()]
		mesh.triangle(cup, a, b, CHEST)
		mesh.triangle(back, b, a, COAT)
	var inside_left: Vector3 = Vector3(-0.054, 0.009, 0.044)
	var inside_right: Vector3 = Vector3(0.058, 0.011, 0.042)
	var inside_tip: Vector3 = Vector3(0.028, 0.151, 0.010)
	var ridge: Vector3 = Vector3(0.026, 0.062, 0.043)
	mesh.triangle(inside_left, inside_right, ridge, PINK.darkened(0.13))
	mesh.triangle(inside_right, inside_tip, ridge, PINK)
	mesh.triangle(inside_tip, inside_left, ridge, PINK.darkened(0.07))
	return mesh.build()


static func purr() -> AudioStreamWAV:
	# A soft pulsing carrier, baked once on the first pet into a short mono sample.
	var stream: AudioStreamWAV = AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = 16000
	var duration: float = 0.92
	var samples: int = roundi(stream.mix_rate * duration)
	var pcm: PackedByteArray = []
	pcm.resize(samples * 2)
	for i: int in samples:
		var t: float = float(i) / stream.mix_rate
		var envelope: float = smoothstep(0.0, 0.10, t) * (1.0 - smoothstep(0.44, duration, t))
		var pulse: float = pow(0.5 + 0.5 * sin(TAU * (23.0 * t + 1.8 * t * t)), 2.0)
		var rumble: float = sin(TAU * 91.0 * t) + 0.36 * sin(TAU * 133.0 * t)
		pcm.encode_s16(i * 2, roundi(2400.0 * envelope * pulse * rumble))
	stream.data = pcm
	return stream


static func leg(hind: bool) -> ArrayMesh:
	var mesh: MeshBuilder = MeshBuilder.new()
	if hind:
		mesh.ellipsoid(Vector3(0, -0.032, -0.027), Vector3(0.093, 0.143, 0.113), COAT, 5, 9)
	else:
		mesh.ellipsoid(Vector3(0, -0.023, 0.005), Vector3(0.065, 0.107, 0.066), CHEST, 4, 8)
	mesh.beam(Vector3(0, -0.063, -0.018 if hind else 0.0), Vector3(0, -0.256, 0.010),
		0.065 if hind else 0.052, 0.040, 7, COAT)
	mesh.ellipsoid(Vector3(0, -LEG_LENGTH + 0.041, 0.030), Vector3(0.061, 0.041, 0.078), PAW, 4, 8)
	return mesh.build()


static func tail() -> ArrayMesh:
	var mesh: MeshBuilder = MeshBuilder.new()
	var curve: Array[Vector3] = [
		Vector3.ZERO, Vector3(0.012, 0.017, -0.113), Vector3(0.030, 0.056, -0.231),
		Vector3(0.050, 0.133, -0.327), Vector3(0.067, 0.234, -0.385),
		Vector3(0.071, 0.331, -0.391), Vector3(0.069, 0.399, -0.358),
	]
	var rings: Array[PackedVector3Array] = []
	for i: int in curve.size():
		var axis: Vector3 = (curve[mini(i + 1, curve.size() - 1)] - curve[maxi(i - 1, 0)]).normalized()
		var along: Vector3 = axis.cross(Vector3.RIGHT).normalized()
		var across: Vector3 = along.cross(axis)
		var radius: float = lerpf(0.059, 0.019, float(i) / (curve.size() - 1))
		var ring: PackedVector3Array = []
		for j: int in 7:
			var angle: float = j * TAU / 7.0
			ring.append(curve[i] + (across * cos(angle) + along * sin(angle)) * radius)
		rings.append(ring)
	for i: int in rings.size() - 1:
		for j: int in 7:
			var k: int = (j + 1) % 7
			mesh.quad(rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j], COAT)
	var base: PackedVector3Array = rings[0]
	var end: PackedVector3Array = rings[-1]
	for j: int in 7:
		var k: int = (j + 1) % 7
		mesh.triangle(curve[0], base[k], base[j], COAT)
		mesh.triangle(curve[-1] + Vector3(0, 0.014, 0.010), end[j], end[k], CHEST)
	return mesh.build()


static func heart() -> ArrayMesh:
	var mesh: MeshBuilder = MeshBuilder.new()
	var material: StandardMaterial3D = StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	material.billboard_keep_scale = true
	material.vertex_color_use_as_albedo = true
	material.vertex_color_is_srgb = true
	mesh.material = material
	var edge: Array[Vector2] = [
		Vector2(0, -0.105), Vector2(0.107, -0.005), Vector2(0.121, 0.053),
		Vector2(0.087, 0.093), Vector2(0.041, 0.092), Vector2(0, 0.059),
		Vector2(-0.041, 0.092), Vector2(-0.087, 0.093), Vector2(-0.121, 0.053),
		Vector2(-0.107, -0.005),
	]
	for i: int in edge.size():
		var a: Vector2 = edge[i]
		var b: Vector2 = edge[(i + 1) % edge.size()]
		mesh.triangle(Vector3.ZERO, Vector3(a.x, a.y, 0), Vector3(b.x, b.y, 0), Color("e26674"))
	return mesh.build()
