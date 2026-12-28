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


## Torso, arms, head and accessories. Legs are apart so that they can swing.
static func body(look: Look) -> ArrayMesh:
	var builder: MeshBuilder = MeshBuilder.new()
	builder.prism(Vector3(0, 0.72, 0), 0.21, 0.26, 0.55, 8, look.shirt)
	builder.prism(Vector3(0, 1.27, 0), 0.26, 0.09, 0.08, 8, look.shirt)
	for x: float in [-0.31, 0.31]:
		builder.prism(Vector3(x, 0.98, 0), 0.075, 0.09, 0.3, 6, look.shirt)
		builder.prism(Vector3(x, 0.7, 0), 0.055, 0.065, 0.3, 6, look.skin)
	builder.prism(Vector3(0, 1.32, 0), 0.07, 0.07, 0.08, 6, look.skin)
	builder.prism(Vector3(0, 1.38, 0), 0.13, 0.17, 0.12, 8, look.skin)
	builder.prism(Vector3(0, 1.5, 0), 0.17, 0.14, 0.12, 8, look.skin)
	builder.dome(
		Vector3(0, 1.53, -0.025), 0.18, 0.15, 3, 8,
		func(_ring: int, _segment: int) -> Color: return look.hair
	)
	for x: float in [-0.065, 0.065]:
		builder.box(Vector3(x, 1.49, 0.155), Vector3(0.035, 0.05, 0.02), look.hair)
	if look.has_hat:
		builder.prism(Vector3(0, 1.58, 0), 0.34, 0.32, 0.03, 10, Color("e3c98a"))
		builder.prism(Vector3(0, 1.61, 0), 0.19, 0.15, 0.13, 10, Color("e3c98a"))
	if look.has_apron:
		builder.box(Vector3(0, 0.55, 0.2), Vector3(0.36, 0.62, 0.06), Palette.WHITE)
	if look.has_backpack:
		builder.box(Vector3(0, 0.82, -0.27), Vector3(0.34, 0.42, 0.2), Palette.MOSAIC_RED)
	return builder.build()


## One leg hanging from the hip at the origin.
static func leg(look: Look) -> ArrayMesh:
	var builder: MeshBuilder = MeshBuilder.new()
	builder.prism(Vector3(0, -0.72, 0), 0.075, 0.1, 0.74, 6, look.trousers)
	builder.box(Vector3(0, -0.76, 0.05), Vector3(0.13, 0.08, 0.26), Palette.DARK_WOOD)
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
	return look
