class_name TheatreBuilder
extends RefCounted
## Teatro Amazonas: salmon-pink walls, white trim and columns, and the dome with
## its mosaic of coloured tiles.

const PLINTH: float = 1.6
const BODY_TOP: float = 12.0
const DOME_Y: float = 18.6


static func center() -> Vector3:
	var middle: Vector2 = WorldLayout.THEATRE.get_center()
	return Vector3(middle.x, 0, middle.y)


static func steps(builder: MeshBuilder, parent: Node3D) -> Array[Callable]:
	return [
		masses.bind(builder),
		dome.bind(builder, 9, 28),
		portico.bind(builder),
		_front_windows.bind(builder),
		_side_windows.bind(builder, 1),
		_side_windows.bind(builder, 3),
		_signs.bind(builder, parent),
	]


static func masses(builder: MeshBuilder) -> void:
	builder.frame = Transform3D(Basis.IDENTITY, center())
	builder.box(Vector3.ZERO, Vector3(30, PLINTH, 20), Palette.STONE)
	builder.box(Vector3(0, PLINTH, -0.8), Vector3(28, 10.4, 17), Palette.THEATRE_PINK)
	builder.box(Vector3(0, BODY_TOP, -0.8), Vector3(29, 0.5, 18), Palette.WHITE, true)
	builder.box(Vector3(0, BODY_TOP + 0.5, -1.5), Vector3(17, 3.6, 13), Palette.THEATRE_ROSE)
	builder.box(Vector3(0, BODY_TOP + 4.1, -1.5), Vector3(18, 0.4, 14), Palette.WHITE, true)
	# Drum and lantern
	builder.prism(Vector3(0, 16.5, -1.5), 6.5, 6.2, 2.1, 16, Palette.WHITE)
	builder.prism(Vector3(0, DOME_Y + 6.0, -1.5), 1.1, 1.0, 1.6, 8, Palette.WHITE)
	builder.prism(Vector3(0, DOME_Y + 7.6, -1.5), 1.35, 0.0, 1.5, 8, Palette.GOLD)
	builder.prism(Vector3(0, DOME_Y + 9.0, -1.5), 0.1, 0.0, 1.6, 4, Palette.GOLD)


static func dome(builder: MeshBuilder, rings: int, segments: int) -> void:
	builder.frame = Transform3D(Basis.IDENTITY, center())
	builder.dome(Vector3(0, DOME_Y, -1.5), 6.1, 6.4, rings, segments, _tile)


## Diamonds of yellow, blue and red over green, between two yellow bands.
static func _tile(ring: int, segment: int) -> Color:
	if ring == 0:
		return Palette.MOSAIC_YELLOW if segment % 2 == 0 else Palette.MOSAIC_BLUE
	if (ring + segment) % 4 == 0 or (ring - segment + 28) % 4 == 0:
		return Palette.MOSAIC_YELLOW
	if ring % 4 == 2 and segment % 4 == 0:
		return Palette.MOSAIC_RED
	if ring % 2 == 1 and segment % 4 == 2:
		return Palette.MOSAIC_BLUE
	return Palette.MOSAIC_GREEN


static func portico(builder: MeshBuilder) -> void:
	builder.frame = Transform3D(Basis.IDENTITY, center())
	# Steps down to the square
	for i: int in 4:
		builder.box(
			Vector3(0, 0, 10.0 + (2.4 - i * 0.6) / 2.0),
			Vector3(14.0 - i * 0.6, 0.4 * (i + 1), 2.4 - i * 0.6),
			Palette.STONE.lightened(0.06 * i)
		)
	# Two floors of columns ahead of a recessed wall
	for x: float in [-6.2, -3.9, -1.6, 1.6, 3.9, 6.2]:
		builder.prism(Vector3(x, PLINTH, 9.4), 0.38, 0.32, 4.6, 8, Palette.WHITE)
		builder.prism(Vector3(x, 6.8, 9.4), 0.34, 0.28, 4.4, 8, Palette.WHITE)
	builder.box(Vector3(0, 6.2, 8.9), Vector3(14, 0.6, 2.1), Palette.WHITE, true)
	builder.box(Vector3(0, 11.2, 8.9), Vector3(14.4, 0.8, 2.2), Palette.WHITE, true)
	builder.gable(Vector3(0, 12.0, 8.9), Vector3(14.6, 2.9, 2.2), Palette.WHITE)
	builder.triangle(
		Vector3(-5.6, 12.35, 10.03), Vector3(5.6, 12.35, 10.03), Vector3(0, 14.4, 10.03),
		Palette.THEATRE_PINK
	)
	builder.disc(Vector3(0, 13.1, 10.06), 0.6, Palette.GOLD)
	for x: float in [-6.6, 6.6]:
		builder.prism(Vector3(x, 14.0 - 1.6, 9.2), 0.3, 0.12, 1.5, 6, Palette.WHITE)


static func _front_windows(builder: MeshBuilder) -> void:
	builder.frame = Transform3D(Basis.IDENTITY, center() + Vector3(0, 0, 7.73))
	for x: float in [-4.9, -2.75, 0.0, 2.75, 4.9]:
		builder.arch(Vector3(x, PLINTH, 0), 1.3, 3.9, Palette.WHITE, Palette.DARK_WOOD)
		builder.arch(Vector3(x, 7.0, 0), 1.2, 3.4, Palette.WHITE, Palette.GLASS)
	for x: float in [-12.2, -9.2, 9.2, 12.2]:
		_window_pair(builder, x)
	_balustrade(builder, 28.6)


static func _side_windows(builder: MeshBuilder, quarter_turns: int) -> void:
	var out: float = 14.03 if quarter_turns == 1 else -14.03
	builder.frame = MeshBuilder.facing(center() + Vector3(out, 0, -0.8), quarter_turns)
	for x: float in [-6.6, -3.3, 0.0, 3.3, 6.6]:
		_window_pair(builder, x)
	_balustrade(builder, 17.6)


static func _window_pair(builder: MeshBuilder, x: float) -> void:
	builder.arch(Vector3(x, 2.6, 0), 1.3, 2.9, Palette.WHITE, Palette.GLASS)
	builder.arch(Vector3(x, 7.4, 0), 1.3, 3.0, Palette.WHITE, Palette.GLASS)
	builder.panel(Vector3(x + 1.5, PLINTH, 0.02), 0.35, 10.4, Palette.WHITE)
	builder.box(Vector3(x, 7.0, 0.25), Vector3(2.0, 0.2, 0.5), Palette.WHITE, true)


static func _balustrade(builder: MeshBuilder, width: float) -> void:
	builder.panel(Vector3(0, 6.2, 0.03), width - 0.8, 0.4, Palette.WHITE)
	builder.box(Vector3(0, 13.2, 0.1), Vector3(width, 0.2, 0.3), Palette.WHITE, true)
	var posts: int = roundi(width / 1.6)
	for i: int in posts + 1:
		builder.box(
			Vector3(width * (float(i) / posts - 0.5), 12.5, 0.1), Vector3(0.2, 0.7, 0.2), Palette.WHITE
		)


static func _signs(_builder: MeshBuilder, parent: Node3D) -> void:
	parent.add_child(
		SignLabel.create(
			Transform3D(Basis.IDENTITY, center() + Vector3(0, 11.6, 10.06)),
			"TEATRO AMAZONAS",
			0.62,
			Palette.DARK_WOOD
		)
	)
