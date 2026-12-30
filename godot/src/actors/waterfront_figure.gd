class_name WaterfrontFigure
extends RefCounted
## Ring-built silhouettes share the existing figure pivots and vertex paint.
## Each profile row stores height, half-width, half-depth and centre depth.

const SHIRT: Array[Vector4] = [
	Vector4(0.690, 0.155, 0.108, 0.0), Vector4(0.706, 0.218, 0.129, 0.007),
	Vector4(0.763, 0.218, 0.130, 0.005), Vector4(0.841, 0.204, 0.132, 0.005),
	Vector4(0.881, 0.204, 0.132, 0.006), Vector4(0.900, 0.205, 0.131, 0.006),
	Vector4(0.942, 0.208, 0.131, 0.005), Vector4(1.070, 0.219, 0.131, -0.002),
	Vector4(1.191, 0.231, 0.120, -0.006), Vector4(1.232, 0.199, 0.111, -0.007),
	Vector4(1.271, 0.097, 0.079, 0.003), Vector4(1.282, 0.082, 0.062, 0.005),
]
const HEAD: Array[Vector4] = [
	Vector4(1.293, 0.005, 0.014, 0.060), Vector4(1.313, 0.083, 0.074, 0.049),
	Vector4(1.355, 0.132, 0.113, 0.027), Vector4(1.422, 0.166, 0.142, 0.010),
	Vector4(1.499, 0.172, 0.148, 0.001), Vector4(1.565, 0.160, 0.141, -0.006),
	Vector4(1.609, 0.114, 0.105, -0.013), Vector4(1.643, 0.002, 0.002, -0.023),
]
const HAIR: Array[Vector4] = [
	Vector4(1.485, 0.152, 0.130, -0.027), Vector4(1.536, 0.181, 0.153, -0.015),
	Vector4(1.587, 0.176, 0.153, -0.016), Vector4(1.641, 0.136, 0.116, -0.021),
	Vector4(1.668, 0.002, 0.006, -0.029),
]
const SEGMENTS: int = 16


static func body(look: FigureBuilder.Look) -> ArrayMesh:
	var builder: MeshBuilder = _builder()
	var shirt_rows: Array[Color] = []
	for i: int in SHIRT.size() - 1:
		var dye: Color = look.shirt
		if i == 0 or i == 10:
			dye = dye.darkened(0.10)
		if look.has_uniform_stripes and i in [3, 5]:
			dye = look.stripe
		shirt_rows.append(dye)
	_profile(builder, SHIRT, shirt_rows, look.width, SEGMENTS)
	builder.ellipsoid(Vector3(0, 0.721, 0), Vector3(0.203 * look.width, 0.081, 0.122), look.trousers, 4, 10)
	builder.prism(Vector3(0, 1.221, 0.005), 0.076, 0.082, 0.135, 12, look.skin.darkened(0.05))
	_head(builder, look)
	if look.has_apron:
		_apron(builder, look.width)
	if look.has_backpack:
		_pack(builder)
	if not look.swing_arms:
		for side: float in [-1.0, 1.0]:
			_arm(builder, look, side, shoulder(look, side))
	return builder.build()


static func shoulder(look: FigureBuilder.Look, side: float) -> Vector3:
	return Vector3(side * 0.218 * look.width, 1.185, -0.003)


static func arm(look: FigureBuilder.Look, side: float) -> ArrayMesh:
	var builder: MeshBuilder = _builder()
	_arm(builder, look, side, Vector3.ZERO)
	return builder.build()


static func _arm(builder: MeshBuilder, look: FigureBuilder.Look, side: float, origin: Vector3) -> void:
	var saved: Transform3D = builder.frame
	builder.frame *= Transform3D(Basis(Vector3.BACK, side * 0.23), origin)
	_profile(builder, [
		Vector4(-0.220, 0.002, 0.002, 0.014), Vector4(-0.196, 0.061, 0.069, 0.012),
		Vector4(-0.172, 0.084, 0.086, 0.007), Vector4(-0.088, 0.091, 0.093, 0),
		Vector4(-0.015, 0.087, 0.087, 0), Vector4(0.046, 0.050, 0.057, 0.0),
		Vector4(0.061, 0.002, 0.006, 0.0),
	], [look.shirt, look.shirt.darkened(0.12), look.shirt], 1.0, 12)
	_profile(builder, [
		Vector4(-0.458, 0.028, 0.030, 0.048), Vector4(-0.408, 0.036, 0.036, 0.044),
		Vector4(-0.325, 0.047, 0.041, 0.028), Vector4(-0.275, 0.053, 0.052, 0.018),
		Vector4(-0.182, 0.059, 0.060, 0.010),
	], [look.skin], 1.0, 10)
	builder.ellipsoid(Vector3(0, -0.469, 0.052), Vector3(0.040, 0.060, 0.038), look.skin, 5, 10)
	builder.ellipsoid(Vector3(-side * 0.028, -0.464, 0.076), Vector3(0.018, 0.034, 0.018), look.skin.lightened(0.02), 4, 7)
	builder.frame = saved


static func leg(look: FigureBuilder.Look) -> ArrayMesh:
	var builder: MeshBuilder = _builder()
	_profile(builder, [
		Vector4(-0.325, 0.095, 0.095, 0.009), Vector4(-0.305, 0.098, 0.098, 0.009),
		Vector4(-0.225, 0.100, 0.102, 0.005), Vector4(-0.065, 0.105, 0.107, 0.000),
		Vector4(0.001, 0.092, 0.095, -0.001),
	], [look.trousers.darkened(0.15), look.trousers, look.trousers, look.trousers], look.width, 12)
	_profile(builder, [
		Vector4(-0.743, 0.049, 0.048, -0.012), Vector4(-0.695, 0.047, 0.047, -0.013),
		Vector4(-0.574, 0.068, 0.063, -0.016), Vector4(-0.486, 0.070, 0.066, -0.003),
		Vector4(-0.390, 0.063, 0.061, 0.014), Vector4(-0.290, 0.073, 0.071, 0.004),
	], [look.skin], 1.0, 12)
	builder.ellipsoid(Vector3(0, -0.751, 0.061), Vector3(0.076, 0.028, 0.129), look.sandal.darkened(0.26), 5, 12)
	builder.ellipsoid(Vector3(0, -0.723, 0.067), Vector3(0.067, 0.047, 0.110), look.skin, 5, 12)
	for z: float in [0.043, 0.122]:
		_strap(builder, Vector3(0, -0.731, z), 0.069, 0.057 if z < 0.1 else 0.042, look.sandal)
	return builder.build()


static func _strap(builder: MeshBuilder, at: Vector3, width: float, height: float, dye: Color) -> void:
	for i: int in 8:
		var a: float = PI * i / 8.0
		var b: float = PI * (i + 1) / 8.0
		var p: Vector3 = at + Vector3(cos(a) * width, sin(a) * height, 0)
		var q: Vector3 = at + Vector3(cos(b) * width, sin(b) * height, 0)
		var depth: Vector3 = Vector3(0, 0, 0.023)
		builder.quad(q - depth, q + depth, p + depth, p - depth, dye)


static func _head(builder: MeshBuilder, look: FigureBuilder.Look) -> void:
	_profile(builder, HEAD, [look.skin.darkened(0.07), look.skin], 1.0, SEGMENTS)
	_profile(builder, HAIR, [look.hair, look.hair, look.hair.lightened(0.057), look.hair], 1.0, SEGMENTS)
	for side: float in [-1.0, 1.0]:
		var ear: Vector3 = Vector3(side * 0.164, 1.436, 0.004)
		builder.ellipsoid(ear, Vector3(0.034, 0.049, 0.027), look.skin, 6, 10)
		builder.ellipsoid(ear + Vector3(side * 0.014, 0, 0.020), Vector3(0.014, 0.031, 0.009), look.skin.darkened(0.18), 4, 8)
		builder.ellipsoid(Vector3(side * 0.146, 1.53, 0.091), Vector3(0.032, 0.062, 0.038), look.hair, 4, 9)
		_eye(builder, look, side)
		if look.has_apron:
			builder.ellipsoid(ear + Vector3(side * 0.012, -0.042, 0.02), Vector3.ONE * 0.013, Palette.GOLD, 4, 8)
	builder.ellipsoid(Vector3(0, 1.429, 0.152), Vector3(0.027, 0.042, 0.033), look.skin.lightened(0.04), 6, 10)
	builder.ellipsoid(Vector3(0, 1.417, 0.169), Vector3(0.029, 0.017, 0.019), look.skin, 4, 8)
	_smile(builder, look)
	if look.has_hat:
		_hat(builder)
	elif look.has_cap:
		builder.ellipsoid(Vector3(0, 1.601, -0.02), Vector3(0.181, 0.092, 0.170), look.cap, 6, 12)
		builder.ellipsoid(Vector3(0, 1.580, 0.127), Vector3(0.148, 0.018, 0.132), look.cap.darkened(0.13), 4, 12)
	elif look.has_headscarf:
		_headscarf(builder, look)
	elif look.has_bun:
		builder.ellipsoid(Vector3(0, 1.50, -0.148), Vector3(0.108, 0.092, 0.085), look.hair, 6, 10)
	else:
		for i: int in 5:
			var x: float = (i - 2) * 0.059
			builder.ellipsoid(Vector3(x, 1.559 - absf(x) * 0.1, 0.11),
				Vector3(0.052, 0.057, 0.040), look.hair.lightened(0.027 * i), 4, 8)


static func _eye(builder: MeshBuilder, look: FigureBuilder.Look, side: float) -> void:
	var eye: Vector3 = Vector3(side * 0.069, 1.480, 0.133)
	if not look.swing_arms and not look.has_apron:
		builder.ellipsoid(eye + Vector3(0, 0, 0.008), Vector3(0.029, 0.026, 0.014), Color("efe1ca"), 4, 7)
		builder.ellipsoid(eye + Vector3(0, 0, 0.020), Vector3(0.016, 0.021, 0.010), Color("32261c"), 4, 7)
		return
	builder.ellipsoid(eye, Vector3(0.038, 0.037, 0.012), look.skin.darkened(0.28), 5, 10)
	builder.ellipsoid(eye + Vector3(0, -0.001, 0.008), Vector3(0.030, 0.028, 0.012), Color("efe1ca"), 5, 10)
	builder.ellipsoid(eye + Vector3(-side * 0.002, -0.002, 0.019), Vector3(0.018, 0.023, 0.008), Color("5b3926"), 5, 9)
	builder.ellipsoid(eye + Vector3(-side * 0.002, 0, 0.025), Vector3(0.011, 0.016, 0.007), Color("251b16"), 4, 8)
	builder.ellipsoid(eye + Vector3(-0.007, 0.010, 0.033), Vector3.ONE * 0.006, Palette.WHITE, 3, 6)
	var inner: Vector3 = eye + Vector3(-side * 0.035, 0.053, 0.009)
	var outer: Vector3 = eye + Vector3(side * 0.035, 0.051, -0.011)
	var arch: Vector3 = eye + Vector3(side * 0.004, 0.064, 0.010)
	builder.beam(inner, arch, 0.009, 0.012, 6, look.hair)
	builder.beam(arch, outer, 0.012, 0.006, 6, look.hair)


static func _smile(builder: MeshBuilder, look: FigureBuilder.Look) -> void:
	for i: int in 8:
		var a: float = (i - 4) / 4.0
		var b: float = (i - 3) / 4.0
		var p: Vector3 = Vector3(a * 0.058, 1.373 + a * a * 0.016, 0.157 - absf(a) * 0.013)
		var q: Vector3 = Vector3(b * 0.058, 1.373 + b * b * 0.016, 0.157 - absf(b) * 0.013)
		var upper: Vector3 = Vector3.UP * 0.004
		var lower: Vector3 = Vector3.UP * 0.004 * (1.0 - absf((a + b) * 0.5))
		builder.quad(p - lower, q - lower, q + upper, p + upper, look.skin.darkened(0.35))


static func _hat(builder: MeshBuilder) -> void:
	var straw: Color = Color("c9a262")
	var bright: Color = Color("dfbd79")
	var band: Color = Color("9e4532")
	_profile(builder, [
		Vector4(1.574, 0.197, 0.177, 0.0), Vector4(1.559, 0.303, 0.260, 0.004),
		Vector4(1.577, 0.323, 0.280, 0.005), Vector4(1.588, 0.303, 0.264, 0.004),
		Vector4(1.603, 0.245, 0.215, -0.003), Vector4(1.615, 0.190, 0.168, -0.005),
		Vector4(1.648, 0.190, 0.168, -0.005), Vector4(1.659, 0.186, 0.166, -0.005),
		Vector4(1.684, 0.178, 0.157, -0.007), Vector4(1.724, 0.163, 0.143, -0.007),
		Vector4(1.750, 0.120, 0.108, -0.008), Vector4(1.754, 0.002, 0.002, -0.008),
	], [straw.darkened(0.13), straw, bright, straw, bright, band, band.darkened(0.13),
		straw, bright, straw, bright], 1.0, 24)


static func _headscarf(builder: MeshBuilder, look: FigureBuilder.Look) -> void:
	var linen: Color = Color("d9b97d")
	var gold: Color = Color("b99155")
	_profile(builder, [
		Vector4(1.546, 0.181, 0.153, -0.019), Vector4(1.565, 0.191, 0.160, -0.015),
		Vector4(1.598, 0.188, 0.159, -0.015), Vector4(1.637, 0.151, 0.138, -0.018),
		Vector4(1.670, 0.081, 0.090, -0.025), Vector4(1.680, 0.002, 0.002, -0.032),
	], [gold, linen, gold.lightened(0.13), linen, linen], 1.0, SEGMENTS)
	builder.ellipsoid(Vector3(0.105, 1.555, -0.147), Vector3(0.062, 0.036, 0.045), linen, 5, 9)
	builder.ellipsoid(Vector3(0.093, 1.462, -0.128), Vector3(0.093, 0.088, 0.069), look.hair, 5, 9)


static func _apron(builder: MeshBuilder, width: float) -> void:
	var linen: Color = Color("d9c7a1")
	for side: float in [-1.0, 1.0]:
		builder.beam(Vector3(side * 0.153 * width, 1.240, 0.071),
			Vector3(side * 0.104 * width, 1.098, 0.143), 0.025, 0.025, 4, linen)
	builder.quad(Vector3(-0.193 * width, 0.590, 0.131), Vector3(0.193 * width, 0.590, 0.131),
		Vector3(0.116 * width, 1.121, 0.150), Vector3(-0.116 * width, 1.121, 0.150), linen)
	builder.panel(Vector3(0, 0.692, 0.152), 0.203 * width, 0.113, linen.darkened(0.12))
	builder.panel(Vector3(0, 0.789, 0.153), 0.203 * width, 0.014, linen.lightened(0.14))


static func _pack(builder: MeshBuilder) -> void:
	var leather: Color = Color("865134")
	var fabric: Color = Color("a65338")
	builder.ellipsoid(Vector3(0, 0.960, -0.172), Vector3(0.167, 0.213, 0.106), leather, 6, 12)
	builder.ellipsoid(Vector3(0, 0.957, -0.224), Vector3(0.148, 0.190, 0.084), fabric, 6, 12)
	builder.ellipsoid(Vector3(0, 0.882, -0.284), Vector3(0.105, 0.088, 0.048), fabric.darkened(0.14), 5, 10)
	for side: float in [-1.0, 1.0]:
		builder.beam(Vector3(side * 0.135, 1.228, -0.076), Vector3(side * 0.152, 1.162, 0.088),
			0.018, 0.026, 4, leather)
		builder.beam(Vector3(side * 0.152, 1.162, 0.088), Vector3(side * 0.176, 0.951, 0.094),
			0.026, 0.021, 4, leather)


static func _profile(
	builder: MeshBuilder, rows: Array[Vector4], dyes: Array[Color], width: float, segments: int
) -> void:
	for i: int in rows.size() - 1:
		var low: Vector4 = rows[i]
		var high: Vector4 = rows[i + 1]
		var dye: Color = dyes[mini(i, dyes.size() - 1)]
		for sector: int in segments:
			var a: float = TAU * sector / segments
			var b: float = TAU * (sector + 1) / segments
			var p: Vector3 = _point(low, a, width)
			var q: Vector3 = _point(low, b, width)
			var r: Vector3 = _point(high, b, width)
			var t: Vector3 = _point(high, a, width)
			var n1: Vector3 = _normal(rows, i, a, width)
			var n2: Vector3 = _normal(rows, i, b, width)
			var n3: Vector3 = _normal(rows, i + 1, b, width)
			var n4: Vector3 = _normal(rows, i + 1, a, width)
			var shade: Color = dye.darkened(0.024 * absf(sin(float(sector) * 1.8)))
			builder.triangle(p, q, r, shade, [n1, n2, n3])
			builder.triangle(p, r, t, shade, [n1, n3, n4])


static func _point(row: Vector4, angle: float, width: float) -> Vector3:
	return Vector3(row.y * cos(angle) * width, row.x, row.w - row.z * sin(angle))


static func _normal(rows: Array[Vector4], index: int, angle: float, width: float) -> Vector3:
	var row: Vector4 = rows[index]
	var tangent: Vector3 = Vector3(-row.y * sin(angle) * width, 0, -row.z * cos(angle))
	var down: Vector3 = _point(rows[maxi(0, index - 1)], angle, width)
	var up: Vector3 = _point(rows[mini(index + 1, rows.size() - 1)], angle, width)
	return tangent.cross(up - down).normalized()


static func _builder() -> MeshBuilder:
	var builder: MeshBuilder = MeshBuilder.new()
	builder.material = SurfaceMaterials.character()
	return builder
