class_name JiminBuilder
extends RefCounted
## Original low-poly cat, facing +Z, built to real cat proportions:
## withers near 0.30 m, trunk 0.46 m long, head about 1:4.6 of the trunk
## so it reads as a slim adult cat beside people, not a toy. The coat is
## near-black blue-grey (never pure black, which turns into a hole on a
## phone screen) and the red bow tie is the identity anchor. A ready-made
## CC0 cat was checked and rejected for its oversized toy head.

const COAT: Color = Color("1e222b")
const BACK: Color = Color("2a3140")
const CHEST: Color = Color("2e3545")
const MUZZLE: Color = Color("2e3442")
const PAW: Color = Color("141720")
const PINK: Color = Color("a85860")
const INNER_EAR: Color = Color("5a3b42")
const IRIS: Color = Color("e8a824")
const BOW: Color = Color("b82924")
const BOW_DARK: Color = Color("8c1c18")
const LEG_LENGTH: float = 0.195


static func body() -> ArrayMesh:
	var mesh: MeshBuilder = MeshBuilder.new()
	# Trunk and chest; the node sits at withers height minus half depth.
	mesh.ellipsoid(Vector3(0, 0, -0.02), Vector3(0.065, 0.070, 0.230), COAT, 5, 12)
	mesh.ellipsoid(Vector3(0, 0.012, 0.10), Vector3(0.058, 0.064, 0.120), BACK, 5, 10)
	mesh.ellipsoid(Vector3(0, -0.008, 0.175), Vector3(0.052, 0.058, 0.075), CHEST, 5, 10)
	# Red bow tie under the throat: knot plus two wings, 0.09 m across.
	var knot: Vector3 = Vector3(0, -0.052, 0.238)
	for side: float in [-1.0, 1.0]:
		var low: Vector3 = knot + Vector3(side * 0.045, -0.020, -0.006)
		var high: Vector3 = knot + Vector3(side * 0.045, 0.020, -0.004)
		var fold: Vector3 = knot + Vector3(side * 0.010, 0.0, 0.010)
		mesh.triangle(fold, low, high, BOW)
		mesh.triangle(fold, high, knot + Vector3(0, 0.014, 0.002), BOW_DARK)
		mesh.triangle(fold, knot + Vector3(0, -0.014, 0.002), low, BOW_DARK)
	mesh.ellipsoid(knot + Vector3(0, 0, 0.006), Vector3(0.013, 0.013, 0.010), BOW_DARK, 4, 8)
	return mesh.build()


static func head() -> ArrayMesh:
	var mesh: MeshBuilder = MeshBuilder.new()
	# Wedge head, 0.095 m wide; muzzle projection stays under 0.022 m so
	# the silhouette never turns into a small dog.
	mesh.ellipsoid(Vector3.ZERO, Vector3(0.0475, 0.0425, 0.050), COAT, 6, 12)
	mesh.ellipsoid(Vector3(0, 0.018, -0.012), Vector3(0.044, 0.034, 0.042), BACK, 5, 10)
	for side: float in [-1.0, 1.0]:
		mesh.ellipsoid(Vector3(side * 0.018, -0.014, 0.040), Vector3(0.020, 0.015, 0.016), MUZZLE, 4, 8)
		_eye(mesh, side)
		for i: int in 2:
			var root: Vector3 = Vector3(side * 0.030, -0.010 - i * 0.008, 0.048)
			var tip: Vector3 = Vector3(side * 0.085, -0.002 - i * 0.016, 0.040)
			mesh.beam(root, tip, 0.0016, 0.0007, 4, Color("7a8496"))
	# Small triangular nose and mouth line.
	var left: Vector3 = Vector3(-0.007, -0.004, 0.056)
	var right: Vector3 = Vector3(0.007, -0.004, 0.056)
	var tip: Vector3 = Vector3(0, -0.011, 0.057)
	mesh.triangle(left, right, tip, PINK)
	mesh.beam(tip, Vector3(0, -0.020, 0.052), 0.0018, 0.0018, 4, PAW)
	return mesh.build()


static func _eye(mesh: MeshBuilder, side: float) -> void:
	# Almond amber eye with a vertical pupil; the highlight keeps it alive
	# at phone distance without making the eye cartoon-large.
	mesh.frame = Transform3D(
		Basis(Vector3.UP, side * 0.42) * Basis(Vector3.BACK, side * -0.26),
		Vector3(side * 0.026, 0.009, 0.041)
	)
	mesh.ellipsoid(Vector3.ZERO, Vector3(0.0125, 0.0095, 0.006), IRIS, 5, 10)
	mesh.ellipsoid(Vector3(0, 0, 0.0045), Vector3(0.0032, 0.0085, 0.003), PAW, 4, 8)
	mesh.ellipsoid(Vector3(-0.004, 0.004, 0.006), Vector3(0.003, 0.003, 0.002), Color("fff4d2"), 3, 6)
	mesh.frame = Transform3D.IDENTITY


static func ear() -> ArrayMesh:
	var mesh: MeshBuilder = MeshBuilder.new()
	# 0.055 m tall, 0.045 m base, cupped front with a dark plum inner ear.
	var left: Vector3 = Vector3(-0.022, 0, 0.006)
	var right: Vector3 = Vector3(0.022, 0, 0.004)
	var tip: Vector3 = Vector3(0.004, 0.055, -0.004)
	var cup: Vector3 = Vector3(0, 0.016, 0.012)
	var back: Vector3 = Vector3(0, 0.004, -0.014)
	mesh.triangle(cup, left, tip, CHEST)
	mesh.triangle(cup, tip, right, CHEST)
	mesh.triangle(back, tip, left, COAT)
	mesh.triangle(back, right, tip, COAT)
	var inner_left: Vector3 = Vector3(-0.013, 0.008, 0.013)
	var inner_right: Vector3 = Vector3(0.013, 0.008, 0.012)
	var inner_tip: Vector3 = Vector3(0.003, 0.042, 0.002)
	mesh.triangle(inner_left, inner_right, inner_tip, INNER_EAR)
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
		# Flattened thigh, then a slim cannon down to the paw.
		mesh.ellipsoid(Vector3(0, -0.045, -0.018), Vector3(0.030, 0.062, 0.048), COAT, 5, 9)
	else:
		mesh.ellipsoid(Vector3(0, -0.035, 0.002), Vector3(0.021, 0.048, 0.026), CHEST, 4, 8)
	mesh.beam(
		Vector3(0, -0.055, -0.010 if hind else 0.0), Vector3(0, -0.172, 0.004),
		0.019 if hind else 0.015, 0.011, 7, COAT
	)
	mesh.ellipsoid(Vector3(0, -LEG_LENGTH + 0.009, 0.010), Vector3(0.015, 0.009, 0.021), PAW, 4, 8)
	return mesh.build()


static func tail() -> ArrayMesh:
	var mesh: MeshBuilder = MeshBuilder.new()
	# About 0.34 m in an upright S, thin at the base like a real tail.
	var curve: Array[Vector3] = [
		Vector3.ZERO, Vector3(0.004, 0.010, -0.070), Vector3(0.010, 0.038, -0.128),
		Vector3(0.016, 0.092, -0.162), Vector3(0.020, 0.162, -0.168),
		Vector3(0.018, 0.226, -0.150), Vector3(0.012, 0.272, -0.118),
	]
	var rings: Array[PackedVector3Array] = []
	for i: int in curve.size():
		var axis: Vector3 = (curve[mini(i + 1, curve.size() - 1)] - curve[maxi(i - 1, 0)]).normalized()
		var along: Vector3 = axis.cross(Vector3.RIGHT).normalized()
		var across: Vector3 = along.cross(axis)
		var radius: float = lerpf(0.018, 0.010, float(i) / (curve.size() - 1))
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
		mesh.triangle(curve[-1] + Vector3(0, 0.012, 0.008), end[j], end[k], BACK)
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
		Vector2(0, -0.068), Vector2(0.070, -0.003), Vector2(0.079, 0.034),
		Vector2(0.057, 0.060), Vector2(0.027, 0.060), Vector2(0, 0.038),
		Vector2(-0.027, 0.060), Vector2(-0.057, 0.060), Vector2(-0.079, 0.034),
		Vector2(-0.070, -0.003),
	]
	for i: int in edge.size():
		var a: Vector2 = edge[i]
		var b: Vector2 = edge[(i + 1) % edge.size()]
		mesh.triangle(Vector3.ZERO, Vector3(a.x, a.y, 0), Vector3(b.x, b.y, 0), Color("e26674"))
	return mesh.build()
