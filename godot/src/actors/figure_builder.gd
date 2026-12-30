class_name FigureBuilder
extends RefCounted
## Simple people made of primitives, facing +z.

const HEIGHT: float = 1.62


class Look:
	extends RefCounted

	var shirt: Color
	var trousers: Color
	var skin: Color
	var hair: Color = Color("2a1c14")
	var has_hat: bool = false
	var has_apron: bool = false
	var has_backpack: bool = false
	var has_cap: bool = false
	var cap: Color = Color("d92b2b")
	var stripe: Color = Color("f7f2e6")
	var sandal: Color = Color("1e88e5")
	var tailored: bool = false
	var swing_arms: bool = false
	var has_uniform_stripes: bool = false
	var has_headscarf: bool = false
	var has_bun: bool = false
	var width: float = 1.0
	var stature: float = 1.0


## Torso, arms, head and accessories. Legs are apart so that they can swing.
static func body(look: Look) -> ArrayMesh:
	var builder: MeshBuilder = MeshBuilder.new()
	builder.prism(Vector3(0, 0.72, 0), 0.21, 0.26, 0.55, 8, look.shirt)
	builder.prism(Vector3(0, 1.27, 0), 0.26, 0.09, 0.08, 8, look.shirt)
	builder.box(Vector3(0, 0.94, 0.2), Vector3(0.34, 0.09, 0.05), look.stripe)
	builder.box(Vector3(0, 0.68, 0), Vector3(0.4, 0.07, 0.4), look.trousers)
	for x: float in [-0.31, 0.31]:
		builder.prism(Vector3(x, 0.98, 0), 0.085, 0.1, 0.3, 6, look.shirt)
		builder.prism(Vector3(x, 0.72, 0), 0.06, 0.07, 0.28, 6, look.skin)
		builder.prism(Vector3(x, 0.63, 0), 0.075, 0.06, 0.1, 6, look.skin)
	builder.prism(Vector3(0, 1.32, 0), 0.07, 0.07, 0.08, 6, look.skin)
	builder.prism(Vector3(0, 1.36, 0), 0.15, 0.2, 0.14, 8, look.skin)
	builder.prism(Vector3(0, 1.5, 0), 0.2, 0.17, 0.13, 8, look.skin)
	for x: float in [-0.2, 0.2]:
		builder.prism(Vector3(x, 1.46, 0), 0.045, 0.045, 0.09, 6, look.skin)
	builder.box(Vector3(0, 1.42, 0.19), Vector3(0.05, 0.07, 0.04), look.skin)
	builder.box(Vector3(0, 1.37, 0.18), Vector3(0.09, 0.025, 0.03), Color("7a3b2e"))
	builder.dome(
		Vector3(0, 1.55, -0.03), 0.21, 0.16, 3, 8,
		func(_ring: int, _segment: int) -> Color: return look.hair
	)
	for x: float in [-0.075, 0.075]:
		builder.box(Vector3(x, 1.48, 0.185), Vector3(0.045, 0.07, 0.02), Palette.WHITE)
		builder.box(Vector3(x, 1.49, 0.2), Vector3(0.028, 0.045, 0.015), Color("1a1210"))
	if look.has_hat:
		builder.prism(Vector3(0, 1.58, 0), 0.34, 0.32, 0.03, 10, Color("e3c98a"))
		builder.prism(Vector3(0, 1.61, 0), 0.19, 0.15, 0.13, 10, Color("e3c98a"))
		builder.prism(Vector3(0, 1.6, 0), 0.2, 0.19, 0.05, 10, Palette.MOSAIC_RED)
	if look.has_cap:
		builder.dome(Vector3(0, 1.58, -0.01), 0.21, 0.13, 3, 8,
			func(_ring: int, _segment: int) -> Color: return look.cap)
		builder.box(Vector3(0, 1.58, 0.24), Vector3(0.26, 0.03, 0.2), look.cap)
	if look.has_apron:
		builder.box(Vector3(0, 0.52, 0.21), Vector3(0.38, 0.68, 0.06), Palette.WHITE)
		builder.box(Vector3(0, 0.62, 0.25), Vector3(0.2, 0.16, 0.03), Palette.MOSAIC_RED)
		builder.box(Vector3(0, 1.16, 0.2), Vector3(0.3, 0.05, 0.04), Palette.MOSAIC_RED)
	if look.has_backpack:
		builder.box(Vector3(0, 0.82, -0.27), Vector3(0.34, 0.42, 0.2), Palette.MOSAIC_RED)
	return builder.build()


## One leg hanging from the hip at the origin.
static func leg(look: Look) -> ArrayMesh:
	var builder: MeshBuilder = MeshBuilder.new()
	builder.prism(Vector3(0, -0.4, 0), 0.095, 0.11, 0.42, 6, look.trousers)
	builder.prism(Vector3(0, -0.73, 0), 0.06, 0.075, 0.35, 6, look.skin)
	builder.box(Vector3(0, -0.77, 0.06), Vector3(0.15, 0.045, 0.3), look.sandal)
	builder.box(Vector3(0, -0.725, 0.1), Vector3(0.05, 0.03, 0.16), look.sandal)
	return builder.build()


## Dark disc that fades toward the rim, shared by everybody.
static func shadow() -> ArrayMesh:
	var tool: SurfaceTool = SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var steps: int = 14
	for i: int in steps:
		var a: float = TAU * i / steps
		var b: float = TAU * (i + 1) / steps
		tool.set_color(Color(0, 0, 0, 0.42))
		tool.add_vertex(Vector3.ZERO)
		tool.set_color(Color(0, 0, 0, 0))
		tool.add_vertex(Vector3(cos(a), 0, sin(a)) * 0.5)
		tool.add_vertex(Vector3(cos(b), 0, sin(b)) * 0.5)
	var material: StandardMaterial3D = StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	tool.set_material(material)
	return tool.commit()


## A person dressed from a number, always the same for the same number.
static func varied(index: int) -> Look:
	var look: Look = Look.new()
	look.shirt = Palette.CLOTHES[index % Palette.CLOTHES.size()]
	look.trousers = [Color("3b4a63"), Color("5b4636"), Color("42504a")][index % 3]
	look.skin = Palette.SKINS[(index * 2) % Palette.SKINS.size()]
	look.hair = [Color("2a1c14"), Color("16100d"), Color("8c8781")][index % 3]
	look.has_hat = index % 4 == 1
	look.has_cap = index % 4 == 3
	look.has_headscarf = index % 4 == 2 and index % 3 == 0
	look.has_bun = index % 4 == 0
	look.tailored = true
	look.width = [0.94, 1.08, 1.0, 1.17][index % 4]
	look.stature = [0.92, 1.05, 1.00, 0.97, 1.09][index % 5]
	look.cap = [Color("d92b2b"), Color("1d3557"), Color("222222"), Color("f2b705")][index % 4]
	look.stripe = Palette.CLOTHES[(index + 3) % Palette.CLOTHES.size()]
	look.sandal = [Color("1e88e5"), Color("f7f2e6"), Color("43a047"), Color("d92b2b")][index % 4]
	return look
