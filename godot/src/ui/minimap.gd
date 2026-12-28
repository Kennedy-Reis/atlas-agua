class_name Minimap
extends Control
## A north-up view of the shared layout. Distant landmarks stay on the rim.

const SIZE: Vector2 = Vector2(254, 270)
const PLOT: Rect2 = Rect2(10, 37, 234, 171)
const METRE_SCALE: float = 2.0
const PIN_RADIUS: float = 7.0
const PIN_SPACING: float = 19.0
const WATER: Color = Color("153a46")
const LAND: Color = Color("365b4c")
const BUILDING: Color = Color("233e36")
const PAVING: Color = Color("587463")

static var landmarks: Dictionary[String, Vector2] = {
	"Porto": WorldLayout.PIER_SPOT_2D,
	"Mercado": WorldLayout.MARKET.get_center(),
	"Teatro": WorldLayout.THEATRE.get_center(),
	"Feira": (WorldLayout.STALLS[0].get_center() + WorldLayout.STALLS[3].get_center()) * 0.5,
}
const COLORS: Array[Color] = [Color("8cdbf2"), UiKit.HUD_HINT, Color("f6b3c3"), UiKit.HUD_RIGHT]

var _player: Vector2
var _objective: Vector2
var _has_objective: bool = false
var _yaw: float
var _panel: StyleBoxFlat = UiKit.box(UiKit.HUD_PANEL, 14, 0.0)


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_panel.set_border_width_all(1)
	_panel.border_color = Color(UiKit.HUD_TEXT, 0.32)


func track(player: Vector2, yaw: float) -> void:
	if _player != player or _yaw != yaw:
		_player = player
		_yaw = yaw
		queue_redraw()


## Gold diamond where the current chapter step happens; hidden when done.
func set_objective(spot: Vector2, shown: bool) -> void:
	if _has_objective != shown or (shown and _objective != spot):
		_objective = spot
		_has_objective = shown
		queue_redraw()


static func project(spot: Vector2, player: Vector2) -> Vector2:
	return PLOT.get_center() + (spot - player) * METRE_SCALE


static func direction(yaw: float) -> Vector2:
	return Vector2(sin(yaw), cos(yaw))


## Limits the marker along its bearing so it stays on the map in every direction.
static func marker_position(spot: Vector2, player: Vector2) -> Vector2:
	var center: Vector2 = PLOT.get_center()
	var half: Vector2 = PLOT.grow(-PIN_RADIUS - 3.0).size * 0.5
	var offset: Vector2 = project(spot, player) - center
	var scale_factor: float = maxf(1.0, maxf(absf(offset.x) / half.x, absf(offset.y) / half.y))
	return center + offset / scale_factor


func _draw() -> void:
	draw_style_box(_panel, Rect2(Vector2.ZERO, size))
	draw_rect(PLOT, UiKit.HUD_DARK)
	var bank: float = clampf(project(WorldLayout.GROUND.end, _player).y, PLOT.position.y, PLOT.end.y)
	if bank < PLOT.end.y:
		draw_rect(Rect2(PLOT.position.x, bank, PLOT.size.x, PLOT.end.y - bank), WATER)
	_patch(WorldLayout.GROUND, LAND)
	_patch(WorldLayout.GANGWAY, PAVING)
	_patch(WorldLayout.PONTOON, PAVING)
	_patch(WorldLayout.DECK, PAVING)
	_patch(WorldLayout.PLAZA, PAVING)
	for block: Rect2 in WorldLayout.BLOCKS_WATERFRONT + WorldLayout.BLOCKS_INLAND:
		_patch(block, BUILDING)
	for building: Rect2 in [WorldLayout.MARKET, WorldLayout.CUSTOMS_HOUSE, WorldLayout.THEATRE]:
		_patch(building, BUILDING)
	for stall: Rect2 in WorldLayout.STALLS:
		_patch(stall, BUILDING)
	draw_rect(PLOT, Color(UiKit.HUD_TEXT, 0.28), false, 1.0)

	var font: Font = get_theme_default_font()
	_arrow(Vector2(21, 19), Vector2.UP, UiKit.HUD_TEXT, 0.65)
	draw_string(font, Vector2(35, 27), "N", HORIZONTAL_ALIGNMENT_LEFT, -1, UiKit.SMALL, UiKit.HUD_TEXT)

	var keys: Array[String] = landmarks.keys()
	var drawn: Array[Vector2] = []
	for spot: Vector2 in landmarks.values():
		var at: Vector2 = project(spot, _player)
		if marker_position(spot, _player).is_equal_approx(at):
			drawn.append(at)
	for i: int in keys.size():
		var spot: Vector2 = landmarks[keys[i]]
		var at: Vector2 = marker_position(spot, _player)
		var distant: bool = not at.is_equal_approx(project(spot, _player))
		if distant:
			at = _space_rim_marker(at, drawn)
			drawn.append(at)
		var color: Color = COLORS[i]
		var radius: float = 15.0 if at.distance_to(PLOT.get_center()) < 14.0 else PIN_RADIUS
		draw_circle(at, radius + 2.0, UiKit.HUD_DARK, true, -1.0, true)
		draw_circle(at, radius, color, true, -1.0, true)
		if distant:
			draw_circle(at, radius - 3.0, UiKit.HUD_DARK, true, -1.0, true)
		var legend: Vector2 = Vector2(19.0 + float(i % 2) * 106.0, 229.0 + floorf(i / 2.0) * 25.0)
		draw_circle(legend, 5.0, color, true, -1.0, true)
		draw_string(font, legend + Vector2(11, 7), keys[i], HORIZONTAL_ALIGNMENT_LEFT, -1,
			UiKit.SMALL, UiKit.HUD_TEXT)

	if _has_objective:
		var at: Vector2 = marker_position(_objective, _player)
		var diamond: PackedVector2Array = PackedVector2Array([
			at + Vector2(0, -11), at + Vector2(8, 0), at + Vector2(0, 11), at + Vector2(-8, 0),
		])
		draw_colored_polygon(diamond, UiKit.HUD_ACCENT)
		draw_polyline(
			PackedVector2Array([diamond[0], diamond[1], diamond[2], diamond[3], diamond[0]]),
			UiKit.HUD_DARK, 2.0, true
		)
	_arrow(PLOT.get_center(), direction(_yaw), UiKit.HUD_TEXT, 1.0)


func _patch(world: Rect2, color: Color) -> void:
	var on_map: Rect2 = Rect2(project(world.position, _player), world.size * METRE_SCALE)
	var clipped: Rect2 = PLOT.intersection(on_map)
	if clipped.has_area():
		draw_rect(clipped, color)


func _space_rim_marker(at: Vector2, drawn: Array[Vector2]) -> Vector2:
	var rim: Rect2 = PLOT.grow(-PIN_RADIUS - 3.0)
	var side: bool = is_equal_approx(at.x, rim.position.x) or is_equal_approx(at.x, rim.end.x)
	var tangent: Vector2 = Vector2.DOWN if side else Vector2.RIGHT
	for i: int in landmarks.size():
		for sign_value: float in [1.0, -1.0]:
			var candidate: Vector2 = (at + tangent * i * PIN_SPACING * sign_value).clamp(
				rim.position, rim.end
			)
			if drawn.all(func(other: Vector2) -> bool:
				return other.distance_to(candidate) >= PIN_SPACING - 0.01
			):
				return candidate
	return at


func _arrow(at: Vector2, heading: Vector2, color: Color, scale_factor: float) -> void:
	var side: Vector2 = heading.orthogonal()
	var tip: Vector2 = at + heading * 13.0 * scale_factor
	var tail: Vector2 = at - heading * 9.0 * scale_factor
	var left: Vector2 = tail - side * 8.0 * scale_factor
	var right: Vector2 = tail + side * 8.0 * scale_factor
	var notch: Vector2 = at - heading * 4.0 * scale_factor
	draw_colored_polygon(PackedVector2Array([tip, left, notch, right]), color)
	draw_polyline(PackedVector2Array([tip, left, notch, right, tip]), UiKit.HUD_DARK, 2.0, true)
