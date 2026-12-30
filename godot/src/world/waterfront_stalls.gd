class_name WaterfrontStalls
extends RefCounted
## The waterfront counters share four batches for wood, canvas, baskets and produce.

const TIMBER: Color = Palette.WOOD
const LIGHT_WOOD: Color = Color("bf8c58")
const FRAME: Color = Palette.DARK_WOOD
const CREAM: Color = Color("e5d7ad")
const STRIPES: Array[Color] = [Color("28684d"), Color("ba713b"), Color("9f4b3b"), Color("317486")]
const HEIGHT: float = 2.38
const COUNTER_DEPTH: float = 0.56


static func timber_steps(builder: MeshBuilder, vendor: bool) -> Array[Callable]:
	builder.material = SurfaceMaterials.painted(SurfaceMaterials.Style.TIMBER)
	builder.casts_shadow = vendor
	return _steps(builder, _timber, vendor)


static func canvas_steps(builder: MeshBuilder, vendor: bool) -> Array[Callable]:
	builder.material = SurfaceMaterials.painted(SurfaceMaterials.Style.CANVAS)
	builder.casts_shadow = true
	return _steps(builder, _canvas, vendor)


static func basket_steps(builder: MeshBuilder, vendor: bool) -> Array[Callable]:
	builder.material = SurfaceMaterials.painted(SurfaceMaterials.Style.WICKER)
	return _steps(builder, _basket, vendor)


static func produce_steps(builder: MeshBuilder, vendor: bool) -> Array[Callable]:
	return _steps(builder, _produce, vendor)


static func attendants(parent: Node3D) -> void:
	for index: int in [2, 3]:
		var stall: Rect2 = WorldLayout.STALLS[index]
		var look: FigureBuilder.Look = FigureBuilder.varied(index + 4)
		look.shirt = Color("7d5360") if index == 2 else Color("526f83")
		var figure: Figure = Figure.new(look, false)
		var middle: Vector2 = stall.get_center()
		figure.position = Vector3(middle.x - 0.36, 0.0, middle.y - 0.47)
		figure.rotation.y = -0.23 if index == 2 else 0.31
		figure.set_draw_distance(30.0)
		parent.add_child(figure)


static func _steps(builder: MeshBuilder, draw: Callable, vendor: bool) -> Array[Callable]:
	if vendor:
		return [draw.bind(builder, WorldLayout.VENDOR_STAND, 0)]
	var result: Array[Callable] = []
	for i: int in WorldLayout.STALLS.size():
		result.append(draw.bind(builder, WorldLayout.STALLS[i], i + 1))
	return result


static func _at(builder: MeshBuilder, rect: Rect2) -> void:
	var middle: Vector2 = rect.get_center()
	builder.frame = Transform3D(Basis.IDENTITY, Vector3(middle.x, 0, middle.y))


## The counter sits at the front, with space behind it under the canopy.
static func _counter_offset(rect: Rect2) -> float:
	return rect.size.y * (1.0 - COUNTER_DEPTH) * 0.5


static func _timber(builder: MeshBuilder, rect: Rect2, index: int) -> void:
	_at(builder, rect)
	var half: Vector2 = rect.size * 0.5
	for x: float in [-half.x + 0.08, half.x - 0.08]:
		for z: float in [-half.y + 0.07, half.y - 0.07]:
			builder.box(Vector3(x, 0, z), Vector3(0.13, HEIGHT + 0.06, 0.13), FRAME)
			builder.box(Vector3(x, 0.63, z), Vector3(0.17, 0.12, 0.17), TIMBER)
	var counter_z: float = _counter_offset(rect)
	var depth: float = rect.size.y * COUNTER_DEPTH
	builder.box(Vector3(0, 0.68, counter_z), Vector3(rect.size.x + 0.07, 0.12, depth + 0.045), LIGHT_WOOD)
	builder.box(Vector3(0, 0.10, counter_z), Vector3(rect.size.x - 0.2, 0.58, depth - 0.16), FRAME)
	var slats: int = ceili(rect.size.x / 0.21)
	var pitch: float = (rect.size.x - 0.19) / slats
	for side: float in [-1.0, 1.0]:
		var slat_z: float = counter_z + side * (depth * 0.5 - 0.043)
		for i: int in slats:
			var x: float = (i + 0.5) * pitch - half.x + 0.095
			var stain: Color = TIMBER.lerp(LIGHT_WOOD, 0.12 + 0.35 * absf(sin(i * 2.41 + index)))
			builder.box(Vector3(x, 0.10, slat_z), Vector3(pitch - 0.009, 0.60, 0.08), stain)
		var rail_z: float = counter_z + side * (depth * 0.5 - 0.016)
		for y: float in [0.13, 0.64]:
			builder.box(Vector3(0, y, rail_z), Vector3(rect.size.x - 0.09, 0.075, 0.075), LIGHT_WOOD)
		builder.box(Vector3(0, HEIGHT - 0.08, side * (half.y - 0.016)),
			Vector3(rect.size.x + 0.12, 0.11, 0.09), FRAME, true)
	for side: float in [-1.0, 1.0]:
		var x: float = side * (half.x - 0.092)
		builder.box(Vector3(x, 0.27, 0), Vector3(0.075, 0.075, rect.size.y - 0.14), LIGHT_WOOD)
		builder.beam(Vector3(x, 1.78, -half.y + 0.08), Vector3(x, 2.40, half.y - 0.08),
			0.039, 0.039, 4, LIGHT_WOOD)
	for crate: int in [0, 2]:
		var x: float = (crate - 1) * rect.size.x / 3.1
		_crate(builder, Vector3(x, 0.8, counter_z), Vector2(rect.size.x / 3.2 - 0.10, depth * 0.86))


static func _crate(builder: MeshBuilder, base: Vector3, size: Vector2) -> void:
	builder.box(base, Vector3(size.x, 0.065, size.y), FRAME)
	for side: float in [-1.0, 1.0]:
		for y: float in [0.066, 0.126]:
			builder.box(base + Vector3(0, y, side * size.y / 2.0), Vector3(size.x, 0.049, 0.042), LIGHT_WOOD)
			builder.box(base + Vector3(side * size.x / 2.0, y, 0), Vector3(0.042, 0.049, size.y), TIMBER)
		for z: float in [-size.y * 0.48, size.y * 0.48]:
			builder.box(base + Vector3(side * size.x * 0.47, 0.059, z), Vector3(0.065, 0.143, 0.065), LIGHT_WOOD)


static func _canvas(builder: MeshBuilder, rect: Rect2, index: int) -> void:
	_at(builder, rect)
	var half: Vector2 = rect.size * 0.5 + Vector2(0.29, 0.52)
	var stripe: float = half.x * 2.0 / 9.0
	for i: int in 9:
		var x: float = i * stripe - half.x
		var left: float = 0.027 * sin(i * 1.72)
		var right: float = 0.027 * sin((i + 1) * 1.72)
		var dye: Color = STRIPES[index % STRIPES.size()] if i % 2 == 0 else CREAM
		var a: Vector3 = Vector3(x, HEIGHT + 0.50, 0)
		var b: Vector3 = a + Vector3(stripe, 0, 0)
		for side: float in [-1.0, 1.0]:
			var c: Vector3 = Vector3(x + stripe, HEIGHT + right, side * half.y)
			var d: Vector3 = Vector3(x, HEIGHT + left, side * half.y)
			var m: Vector3 = a.lerp(d, 0.62) - Vector3(0, 0.064, 0)
			var n: Vector3 = b.lerp(c, 0.62) - Vector3(0, 0.064, 0)
			# Paint both sides so the panel reads from under the stall.
			if side > 0.0:
				_cloth_panel(builder, a, m, n, b, dye)
				_cloth_panel(builder, m, d, c, n, dye)
			else:
				_cloth_panel(builder, b, n, m, a, dye)
				_cloth_panel(builder, n, c, d, m, dye)
			var end: Vector3 = Vector3(0, -0.17, side * 0.025)
			var dip: Vector3 = (c + d) * 0.5 + end - Vector3(0, 0.037, 0)
			var top: Vector3 = (c + d) * 0.5
			builder.quad(d + end, dip, top, d, dye)
			builder.quad(dip, c + end, c, top, dye)
			builder.quad(d, top, dip, d + end, dye)
			builder.quad(top, c, c + end, dip, dye)
	for side: float in [-1.0, 1.0]:
		var x: float = side * half.x
		var a: Vector3 = Vector3(x, HEIGHT, side * half.y)
		var b: Vector3 = Vector3(x, HEIGHT, -side * half.y)
		var peak: Vector3 = Vector3(x, HEIGHT + 0.50, 0)
		builder.triangle(a, b, peak, STRIPES[index % STRIPES.size()].darkened(0.06))
		builder.triangle(b, a, peak, STRIPES[index % STRIPES.size()].darkened(0.17))


static func _cloth_panel(
	builder: MeshBuilder, a: Vector3, b: Vector3, c: Vector3, d: Vector3, color: Color
) -> void:
	builder.quad(a, b, c, d, color)
	builder.quad(d, c, b, a, color.darkened(0.18))


static func _basket(builder: MeshBuilder, rect: Rect2, _index: int) -> void:
	_at(builder, rect)
	var base: Vector3 = Vector3(0, 0.80, _counter_offset(rect))
	builder.prism(base, 0.22, 0.30, 0.21, 12, Color("b08446"))
	builder.prism(base + Vector3(0, 0.185, 0), 0.307, 0.312, 0.043, 12, Color("d5ac63"))


static func _produce(builder: MeshBuilder, rect: Rect2, index: int) -> void:
	_at(builder, rect)
	var spacing: float = rect.size.x / 3.1
	var counter_z: float = _counter_offset(rect)
	_bananas(builder, Vector3(-spacing, 0.885, counter_z), index)
	_acai(builder, Vector3(0, 1.038, counter_z))
	_tucuma(builder, Vector3(spacing, 0.895, counter_z), index)


static func _acai(builder: MeshBuilder, at: Vector3) -> void:
	builder.ellipsoid(at - Vector3(0, 0.022, 0), Vector3(0.285, 0.105, 0.285), Color("2f2037"), 4, 12)
	for i: int in 39:
		var angle: float = i * 2.399963
		var reach: float = sqrt(float(i) / 39.0)
		var offset: Vector3 = Vector3(cos(angle) * reach * 0.25, (1.0 - reach * reach) * 0.093, sin(angle) * reach * 0.25)
		var plum: Color = Palette.ACAI.lerp(Color("82556b"), 0.54 * absf(sin(i * 4.13)))
		builder.ellipsoid(at + offset, Vector3.ONE * (0.04 + 0.009 * absf(cos(angle))), plum, 3, 6)


static func _tucuma(builder: MeshBuilder, base: Vector3, index: int) -> void:
	for i: int in 11:
		var angle: float = i * 2.399963
		var spread: float = sqrt(fmod(i * 0.73, 1.0)) * 0.25
		var center: Vector3 = base + Vector3(cos(angle) * spread, 0.070 + (0.26 - spread) * 0.34, sin(angle) * spread)
		var shade: Color = Palette.TUCUMA.lerp(Color("edaa47"), 0.25 + 0.75 * absf(sin(i * 1.9 + index)))
		builder.ellipsoid(center, Vector3(0.077, 0.088, 0.074), shade, 4, 7)
		if i % 3 == 0:
			builder.prism(center + Vector3(0, 0.077, 0), 0.022, 0.015, 0.024, 5, Color("725334"))


static func _bananas(builder: MeshBuilder, base: Vector3, index: int) -> void:
	for i: int in 7:
		var held: Transform3D = builder.frame
		var angle: float = 0.08 * sin(i * 2.0 + index)
		var anchor: Vector3 = base + Vector3(0.06, 0.042 + (3 - absf(i - 3)) * 0.017, (i - 3) * 0.064)
		builder.frame *= Transform3D(Basis(Vector3.UP, angle), anchor)
		var ripe: Color = Color("c7912e").lerp(Palette.BANANA, 0.32 + 0.50 * absf(sin(i + index)))
		for segment: int in 4:
			var t: float = float(segment) / 4.0
			var next: float = float(segment + 1) / 4.0
			var from: Vector3 = Vector3((t - 0.5) * 0.43, 0.13 * pow(2.0 * t - 1.0, 2), 0)
			var to: Vector3 = Vector3((next - 0.5) * 0.43, 0.13 * pow(2.0 * next - 1.0, 2), 0)
			builder.beam(from, to, 0.019 + 0.023 * sin(PI * t), 0.019 + 0.023 * sin(PI * next), 7, ripe)
		builder.ellipsoid(Vector3(0.219, 0.131, 0), Vector3(0.02, 0.018, 0.017), Color("776230"), 3, 5)
		builder.frame = held
