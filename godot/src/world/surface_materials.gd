class_name SurfaceMaterials
extends RefCounted
## Reusable original, mipmapped swatches. Vertex paint sets the local palette.
## Stone, clay and plaster use mesh UVs. Small props use world-aligned projection.

enum Style { STONE, PLASTER, CLAY, TIMBER, CANVAS, WICKER }

static var _character: StandardMaterial3D
static var _materials: Dictionary[int, StandardMaterial3D] = {}


static func painted(style: Style) -> StandardMaterial3D:
	if not _materials.has(style):
		var material: StandardMaterial3D = MeshBuilder.paint().duplicate() as StandardMaterial3D
		material.shading_mode = BaseMaterial3D.SHADING_MODE_PER_PIXEL
		material.metallic_specular = 0.16
		material.roughness = 0.9
		material.albedo_texture = ImageTexture.create_from_image(SurfaceSwatches.generate(style))
		material.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		if style == Style.STONE or style == Style.CLAY:
			material.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
		if style in [Style.TIMBER, Style.WICKER, Style.CANVAS]:
			material.uv1_triplanar = true
			material.uv1_world_triplanar = true
			material.uv1_triplanar_sharpness = 12.0
		match style:
			Style.TIMBER: material.uv1_scale = Vector3(1.25, 0.45, 1.25)
			Style.WICKER: material.uv1_scale = Vector3.ONE * 1.25
			Style.CANVAS: material.uv1_scale = Vector3.ONE * 0.85
		_materials[style] = material
	return _materials[style]


static func character() -> StandardMaterial3D:
	if _character == null:
		_character = MeshBuilder.paint().duplicate() as StandardMaterial3D
		_character.shading_mode = BaseMaterial3D.SHADING_MODE_PER_PIXEL
		_character.roughness = 0.85
		_character.metallic_specular = 0.18
	return _character
