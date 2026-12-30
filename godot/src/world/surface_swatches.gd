class_name SurfaceSwatches
extends RefCounted
## Deterministic albedo swatches generated once per shared waterfront material.

const SIZE: int = 128
const STONE_SIZE: int = 256
const Style = SurfaceMaterials.Style
const CLAY_DARK: Color = Palette.CLAY_TILE
const CLAY_LIGHT: Color = Color("e68859")


static func generate(style: Style) -> Image:
	var image: Image
	if style == Style.STONE:
		image = _stone()
	else:
		image = Image.create_empty(SIZE, SIZE, false, Image.FORMAT_RGB8)
		for y: int in SIZE:
			for x: int in SIZE:
				var uv: Vector2 = (Vector2(x, y) + Vector2.ONE * 0.5) / float(SIZE)
				var grain: float = _grain(x, y)
				var color: Color = _clay(uv, grain) if style == Style.CLAY else Color.WHITE * _finish(style, uv, grain)
				image.set_pixel(x, y, color)
	image.generate_mipmaps()
	return image


static func _stone() -> Image:
	const COLUMNS: int = 6
	const ROWS: int = 8
	const CORNER: float = 0.055
	var shifts: PackedFloat32Array = []
	var joints: PackedFloat32Array = []
	var tints: PackedColorArray = []
	var joint_color: Color = Palette.COBBLE.darkened(0.13)
	var dark_stone: Color = Palette.COBBLE.lerp(Palette.STONE, 0.38)
	var light_stone: Color = Palette.STONE.lerp(Color("bc9e81"), 0.34)
	var moss_color: Color = Color("68694a")
	# Precompute the stagger, width variation and tint of each repeatable block.
	for row: int in ROWS:
		shifts.append(float(row % 2) * 0.45 + _grain(row + 19, 9) * 0.13)
		for column: int in COLUMNS:
			joints.append((_grain(column, row) - 0.5) * 0.25)
			tints.append(dark_stone.lerp(light_stone, _grain(column, row + 12)))

	var image: Image = Image.create_empty(STONE_SIZE, STONE_SIZE, false, Image.FORMAT_RGB8)
	for y: int in STONE_SIZE:
		var v: float = (y + 0.5) / STONE_SIZE
		for x: int in STONE_SIZE:
			var u: float = (x + 0.5) / STONE_SIZE
			var grid_y: float = v * ROWS + sin(TAU * (u * 7.0 + v * 3.0)) * 0.021
			var row: int = floori(grid_y)
			var row_index: int = posmod(row, ROWS)
			var start: int = row_index * COLUMNS
			var grid_x: float = u * COLUMNS + shifts[row_index] + sin(TAU * (v * 7.0 + u * 3.0)) * 0.018
			var column: int = floori(grid_x)
			var left: float = column + joints[start + posmod(column, COLUMNS)]
			var right: float = column + 1 + joints[start + posmod(column + 1, COLUMNS)]
			# Only the block between these two joints can cover this texel.
			if grid_x < left:
				column -= 1
				right = left
				left = column + joints[start + posmod(column, COLUMNS)]
			elif grid_x >= right:
				column += 1
				left = right
				right = column + 1 + joints[start + posmod(column + 1, COLUMNS)]
			var side: float = 0.018 + CORNER - minf(grid_x - left, right - grid_x)
			var end: float = 0.017 + CORNER - minf(grid_y - row, row + 1 - grid_y)
			var outside: Vector2 = Vector2(maxf(side, 0), maxf(end, 0))
			var edge: float = CORNER - outside.length() - minf(maxf(side, end), 0.0)
			var grain: float = _grain(x, y)
			var uv: Vector2 = Vector2(u, v)
			var variation: float = _waves(uv * 8.0) * 0.072 + grain * 0.037
			var block: Color = tints[start + posmod(column, COLUMNS)] * (0.92 + variation)
			block *= lerpf(0.87, 1.0, smoothstep(0.0, 0.055, edge))
			var moss: float = smoothstep(0.48, 0.84, _waves(uv * Vector2(2, 3)))
			image.set_pixel(x, y, joint_color.lerp(moss_color, moss).lerp(block, smoothstep(-0.012, 0.024, edge)))
	return image


static func _clay(uv: Vector2, grain: float) -> Color:
	var tile: Vector2 = uv * Vector2(4, 4)
	var row: int = floori(tile.y)
	var column: int = floori(tile.x + float(row % 2) * 0.5)
	var tube: float = 0.76 + sin(fposmod(tile.x + float(row % 2) * 0.5, 1.0) * PI) * 0.22
	var lip: float = smoothstep(0.015, 0.23, fposmod(tile.y, 1.0))
	var dye: float = _grain(posmod(column, 4), row + 2)
	return CLAY_DARK.lerp(CLAY_LIGHT, dye * 0.55 + 0.24) * (
		tube * lerpf(0.68, 1.02, lip) + grain * 0.045
	)


static func _finish(style: Style, uv: Vector2, grain: float) -> float:
	var mottling: float = _waves(uv)
	match style:
		Style.PLASTER:
			var worn: float = smoothstep(0.59, 0.91, _waves(uv * 3.0))
			return 0.87 + mottling * 0.12 + worn * 0.17 + grain * 0.025
		Style.TIMBER:
			var grain_line: float = sin(TAU * (uv.x * 14.0 + sin(uv.y * TAU * 2.0) * 0.30))
			return 0.84 + mottling * 0.13 + grain_line * 0.061 + grain * 0.024
		Style.WICKER:
			var strand: Vector2 = uv * 16.0
			var over: bool = (floori(strand.x) + floori(strand.y)) % 2 == 0
			var fiber: float = fposmod(strand.x if over else strand.y, 1.0)
			return 0.62 + sin(PI * fiber) * 0.35 + grain * 0.048
		_:
			var weave: float = sin(TAU * uv.x * 23.0) * sin(TAU * uv.y * 23.0)
			return 0.91 + mottling * 0.10 + weave * 0.032 + grain * 0.02


static func _waves(uv: Vector2) -> float:
	return 0.5 + 0.24 * sin(TAU * (uv.x + 2.0 * uv.y)) * cos(TAU * (uv.y - 2.0 * uv.x)) \
		+ 0.16 * sin(TAU * (uv.x * 3.0 + uv.y * 5.0)) * cos(TAU * (uv.y * 4.0 - uv.x))


static func _grain(x: int, y: int) -> float:
	var hash_value: int = (x * 374761393 + y * 668265263 + 1274126177) & 0xffffffff
	hash_value = ((hash_value ^ (hash_value >> 13)) * 1274126177) & 0xffffffff
	return float((hash_value ^ (hash_value >> 16)) & 1023) / 1023.0
