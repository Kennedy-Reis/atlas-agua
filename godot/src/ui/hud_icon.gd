class_name HudIcon
extends Control
## Drawn HUD glyphs. Clean-gameplay principle: the HUD carries icons and
## numbers; words appear on demand (tooltips, expanded panels, dialogs).

enum Kind { COIN, LIGHTHOUSE, SEAL, COMPASS, PAUSE, CHEVRON_DOWN, CHEVRON_UP }

var kind: Kind = Kind.COIN:
	set(value):
		kind = value
		queue_redraw()
var tint: Color = UiKit.HUD_TEXT:
	set(value):
		tint = value
		queue_redraw()


func _init(icon_kind: Kind = Kind.COIN, icon_tint: Color = UiKit.HUD_TEXT, icon_size: float = 30.0) -> void:
	kind = icon_kind
	tint = icon_tint
	custom_minimum_size = Vector2(icon_size, icon_size)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _draw() -> void:
	var center: Vector2 = size * 0.5
	var unit: float = minf(size.x, size.y) * 0.5
	match kind:
		Kind.COIN:
			draw_circle(center, unit * 0.92, UiKit.HUD_ACCENT, true, -1.0, true)
			draw_arc(center, unit * 0.92, 0.0, TAU, 40, UiKit.HUD_DARK, 2.0, true)
			draw_arc(center, unit * 0.58, 0.0, TAU, 32, UiKit.HUD_DARK, 2.0, true)
		Kind.LIGHTHOUSE:
			var top: Vector2 = center + Vector2(0, -unit * 0.95)
			var base_left: Vector2 = center + Vector2(-unit * 0.55, unit * 0.95)
			var base_right: Vector2 = center + Vector2(unit * 0.55, unit * 0.95)
			draw_colored_polygon(
				PackedVector2Array([
					top + Vector2(-unit * 0.3, unit * 0.45),
					top + Vector2(unit * 0.3, unit * 0.45),
					base_right, base_left,
				]),
				tint
			)
			draw_line(
				center + Vector2(-unit * 0.42, unit * 0.25),
				center + Vector2(unit * 0.42, unit * 0.25),
				UiKit.HUD_DARK, 3.0, true
			)
			draw_circle(top + Vector2(0, unit * 0.22), unit * 0.24, UiKit.HUD_ACCENT, true, -1.0, true)
			for side: float in [-1.0, 1.0]:
				draw_line(
					top + Vector2(side * unit * 0.35, unit * 0.1),
					top + Vector2(side * unit * 0.95, -unit * 0.25),
					UiKit.HUD_ACCENT, 3.0, true
				)
		Kind.SEAL:
			var points: PackedVector2Array = PackedVector2Array()
			for i: int in 16:
				var angle: float = TAU * float(i) / 16.0
				var radius: float = unit * (0.95 if i % 2 == 0 else 0.72)
				points.append(center + Vector2(cos(angle), sin(angle)) * radius)
			draw_colored_polygon(points, tint)
			draw_circle(center, unit * 0.42, UiKit.HUD_DARK, true, -1.0, true)
			draw_circle(center, unit * 0.24, UiKit.HUD_ACCENT, true, -1.0, true)
		Kind.COMPASS:
			draw_arc(center, unit * 0.92, 0.0, TAU, 40, tint, 3.0, true)
			var needle: PackedVector2Array = PackedVector2Array([
				center + Vector2(0, -unit * 0.78),
				center + Vector2(unit * 0.3, 0),
				center + Vector2(0, unit * 0.78),
				center + Vector2(-unit * 0.3, 0),
			])
			draw_colored_polygon(needle, UiKit.HUD_ACCENT)
			draw_circle(center, unit * 0.16, UiKit.HUD_DARK, true, -1.0, true)
		Kind.PAUSE:
			for side: float in [-1.0, 1.0]:
				var bar: Rect2 = Rect2(
					center + Vector2(side * unit * 0.42 - unit * 0.18, -unit * 0.75),
					Vector2(unit * 0.36, unit * 1.5)
				)
				draw_rect(bar, tint)
		Kind.CHEVRON_DOWN, Kind.CHEVRON_UP:
			var direction: float = 1.0 if kind == Kind.CHEVRON_DOWN else -1.0
			var line: PackedVector2Array = PackedVector2Array([
				center + Vector2(-unit * 0.65, -direction * unit * 0.35),
				center + Vector2(0, direction * unit * 0.4),
				center + Vector2(unit * 0.65, -direction * unit * 0.35),
			])
			draw_polyline(line, tint, 5.0, true)
