class_name Minimap
extends Control
## A north-up view of the shared layout. Distant landmarks stay on the rim.
## Coloured landmark pins and a single label for the current objective.

const SIZE: Vector2 = Vector2(190, 186)
const PLOT: Rect2 = Rect2(8, 28, 174, 130)
const METRE_SCALE: float = 1.5
const PIN_RADIUS: float = 6.0
const PIN_SPACING: float = 16.0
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
const CAREIRO_LANDMARKS: Dictionary[String, Vector2] = {
	"Atracadouro": WorldLayout.CAREIRO_LANDING,
	"Feira": WorldLayout.CAREIRO_FAIR,
}
const NOVO_LANDMARKS: Dictionary[String, Vector2] = {
	"Atracadouro": WorldLayout.NOVO_LANDING,
	"Iara": WorldLayout.NOVO_FISH,
}
const ITA_LANDMARKS: Dictionary[String, Vector2] = {
	"Porto": WorldLayout.ITA_LANDING,
	"Pedra Pintada": Vector2(928, 34),
}
const COLORS: Array[Color] = [Color("8cdbf2"), UiKit.HUD_HINT, Color("f6b3c3"), UiKit.HUD_RIGHT]

var _player: Vector2
var _objective: Vector2
var _has_objective: bool = false
var _objective_bearing: Vector2
var _objective_marker: Control = Control.new()
var _objective_label: Label = UiKit.label("", 16, UiKit.HUD_ACCENT)
var _sailing: bool = false
var _careiro: bool = false
var _novo: bool = false
var _ita: bool = false
var _yaw: float
var _panel: StyleBoxFlat = UiKit.box(UiKit.HUD_PANEL, 14, 0.0)


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	tooltip_text = "Mapa: Porto, Mercado, Teatro, Feira"
	accessibility_name = tooltip_text
	_panel.set_border_width_all(1)
	_panel.border_color = Color(UiKit.HUD_TEXT, 0.32)
	_objective_marker.mouse_filter = Control.MOUSE_FILTER_PASS
	_objective_marker.size = Vector2(24, 24)
	add_child(_objective_marker)
	_objective_marker.hide()
	_objective_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_objective_label.autowrap_mode = TextServer.AUTOWRAP_OFF
	_objective_label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	_objective_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_objective_label.position = Vector2(PLOT.position.x, PLOT.end.y + 2.0)
	_objective_label.size.x = PLOT.size.x
	add_child(_objective_label)
	_objective_label.hide()


func track(player: Vector2, yaw: float, sailing: bool = false) -> void:
	if _player != player or _yaw != yaw or _sailing != sailing:
		_player = player
		_yaw = yaw
		_sailing = sailing
		var near_ita: bool = player.x > WorldLayout.CAREIRO_DOCK.x + 68.0
		var near_careiro: bool = player.x > WorldLayout.ARRIVAL.x + 38.0 and not near_ita
		var near_novo: bool = player.x < -120.0
		if near_careiro != _careiro or near_novo != _novo or near_ita != _ita:
			_careiro = near_careiro
			_novo = near_novo
			_ita = near_ita
			tooltip_text = "Mapa: Porto, Pedra Pintada em Itacoatiara" if _ita else "Mapa: Atracadouro, Iara em Novo Airão" if _novo else "Mapa: Atracadouro, Feira do Careiro" if _careiro else "Mapa: Porto, Mercado, Teatro, Feira"
			accessibility_name = tooltip_text
		_update_objective_marker()
		queue_redraw()


func set_objective(objective: ObjectiveGuidance) -> void:
	var shown: bool = objective.has_position()
	var target: String = objective.target_name if shown else ""
	if _has_objective == shown and _objective == objective.target_position and _objective_label.text == target:
		return
	_has_objective = shown
	_objective = objective.target_position
	_objective_label.text = target
	_objective_label.visible = shown
	_objective_marker.visible = shown
	_objective_marker.tooltip_text = "Objetivo: " + target if shown else ""
	_objective_marker.accessibility_name = _objective_marker.tooltip_text
	var font: Font = _objective_label.get_theme_font("font")
	var width: float = font.get_string_size(target, HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x
	_objective_label.add_theme_font_size_override("font_size", 16 if width <= PLOT.size.x else 14)
	_update_objective_marker()
	queue_redraw()


func _update_objective_marker() -> void:
	_objective_bearing = Vector2.ZERO
	if not _has_objective:
		return
	var at: Vector2 = marker_position(_objective, _player)
	_objective_marker.position = at - _objective_marker.size * 0.5
	if not at.is_equal_approx(project(_objective, _player)):
		_objective_bearing = (_objective - _player).normalized()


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
	if _sailing or WorldLayout.CAREIRO_DECK.has_point(_player) or WorldLayout.NOVO_DECK.has_point(_player):
		draw_rect(PLOT, WATER)
		_draw_bank(WorldLayout.NORTH_BANK, PLOT.position.y)
		_draw_bank(WorldLayout.SOUTH_BANK, PLOT.end.y)
	else:
		var bank: float = clampf(project(WorldLayout.GROUND.end, _player).y, PLOT.position.y, PLOT.end.y)
		if bank < PLOT.end.y:
			draw_rect(Rect2(PLOT.position.x, bank, PLOT.size.x, PLOT.end.y - bank), WATER)
	_patch(WorldLayout.GROUND, LAND)
	_patch(WorldLayout.GANGWAY, PAVING)
	_patch(WorldLayout.PONTOON, PAVING)
	_patch(WorldLayout.CAREIRO_DECK, PAVING)
	_patch(WorldLayout.NOVO_DECK, PAVING)
	for stall: Rect2 in WorldLayout.CAREIRO_STALLS:
		_patch(stall, BUILDING)
	if not _sailing:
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
	_arrow(Vector2(17, 15), Vector2.UP, UiKit.HUD_TEXT, 0.55)
	draw_string(font, Vector2(28, 21), "N", HORIZONTAL_ALIGNMENT_LEFT, -1, UiKit.HUD_TINY, UiKit.HUD_TEXT)

	var pins: Array[Vector2] = ITA_LANDMARKS.values() if _ita else NOVO_LANDMARKS.values() if _novo else CAREIRO_LANDMARKS.values() if _careiro else landmarks.values()
	var drawn: Array[Vector2] = []
	var objective_at: Vector2 = _objective_marker.get_rect().get_center()
	var objective_offset: float = objective_at.distance_to(PLOT.get_center())
	var close_objective: bool = _has_objective and objective_offset < 19.0
	if _has_objective:
		drawn.append(objective_at)
	for spot: Vector2 in pins:
		var at: Vector2 = project(spot, _player)
		if marker_position(spot, _player).is_equal_approx(at):
			drawn.append(at)
	for i: int in pins.size():
		var spot: Vector2 = pins[i]
		var at: Vector2 = marker_position(spot, _player)
		var distant: bool = not at.is_equal_approx(project(spot, _player))
		if distant:
			at = _space_rim_marker(at, drawn)
			drawn.append(at)
		var clearance: float = 18.0 + objective_offset if close_objective else 14.0
		if _has_objective and at.distance_to(objective_at) < clearance:
			continue
		var color: Color = COLORS[i]
		var radius: float = 12.0 if at.distance_to(PLOT.get_center()) < 14.0 else PIN_RADIUS
		draw_circle(at, radius + 2.0, UiKit.HUD_DARK, true, -1.0, true)
		draw_circle(at, radius, color, true, -1.0, true)
		if distant:
			draw_circle(at, radius - 3.0, UiKit.HUD_DARK, true, -1.0, true)

	var player_scale: float = 0.7 if _has_objective and objective_offset < 24.0 else 1.0
	_arrow(PLOT.get_center(), direction(_yaw), UiKit.HUD_TEXT, player_scale)
	if _has_objective:
		_draw_objective(objective_at, 12.0 + objective_offset if close_objective else 0.0)


func _draw_objective(at: Vector2, ring_radius: float) -> void:
	if _objective_bearing != Vector2.ZERO:
		_arrow(at, _objective_bearing, UiKit.HUD_ACCENT, 0.66)
		return
	if ring_radius > 0.0:
		draw_arc(at, ring_radius, 0.0, TAU, 32, UiKit.HUD_DARK, 4.0, true)
		draw_arc(at, ring_radius, 0.0, TAU, 32, UiKit.HUD_ACCENT, 2.0, true)
		return
	var diamond: PackedVector2Array = [
		at + Vector2.UP * 9.0, at + Vector2.RIGHT * 7.0,
		at + Vector2.DOWN * 9.0, at + Vector2.LEFT * 7.0,
	]
	draw_colored_polygon(diamond, UiKit.HUD_ACCENT)
	diamond.append(diamond[0])
	draw_polyline(diamond, UiKit.HUD_DARK, 2.0, true)


func _patch(world: Rect2, color: Color) -> void:
	var on_map: Rect2 = Rect2(project(world.position, _player), world.size * METRE_SCALE)
	var clipped: Rect2 = PLOT.intersection(on_map)
	if clipped.has_area():
		draw_rect(clipped, color)


func _draw_bank(bank: Array[Vector2], edge: float) -> void:
	var margin: float = PLOT.size.x / (2.0 * METRE_SCALE)
	var left: float = _player.x - margin
	var right: float = _player.x + margin
	var outside: float = edge - PLOT.size.y * 2.0 if edge == PLOT.position.y else edge + PLOT.size.y * 2.0
	var polygon: PackedVector2Array = [Vector2(PLOT.position.x, outside)]
	polygon.append(project(Vector2(left, WorldLayout.bank_z(bank, left)), _player))
	for point: Vector2 in bank:
		if point.x > left and point.x < right:
			polygon.append(project(point, _player))
	polygon.append(project(Vector2(right, WorldLayout.bank_z(bank, right)), _player))
	polygon.append(Vector2(PLOT.end.x, outside))
	var plot_outline: PackedVector2Array = [
		PLOT.position, Vector2(PLOT.end.x, PLOT.position.y), PLOT.end, Vector2(PLOT.position.x, PLOT.end.y),
	]
	for clipped: PackedVector2Array in Geometry2D.intersect_polygons(polygon, plot_outline):
		if not Geometry2D.triangulate_polygon(clipped).is_empty():
			draw_colored_polygon(clipped, LAND)


func _space_rim_marker(at: Vector2, drawn: Array[Vector2]) -> Vector2:
	var rim: Rect2 = PLOT.grow(-PIN_RADIUS - 3.0)
	var side: bool = is_equal_approx(at.x, rim.position.x) or is_equal_approx(at.x, rim.end.x)
	var tangent: Vector2 = Vector2.DOWN if side else Vector2.RIGHT
	for i: int in drawn.size() + 1:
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
