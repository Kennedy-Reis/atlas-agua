class_name GuidanceSmoke
extends RefCounted
## Checks the same objective across the strip, expanded panel and map.


static func check(
	host: SmokeTest, short: String, guidance_parts: Array[String], target: String,
	target_spot: Vector2 = Vector2.INF
) -> void:
	var game: Game = host._game
	var strip: ExpeditionStrip = game.hud.expedition_strip
	var map: Minimap = game.hud.minimap
	var spot: Vector2 = game.base.boat.spot() if game.state.is_sailing() else game.player.spot()
	var expanded: bool = strip.is_expanded()
	strip.set_expanded(false)
	host._expect(host._has_label(strip, short) and not strip._detail.is_visible_in_tree()
		and not strip._distance.is_visible_in_tree(), "collapsed guidance: " + short)
	strip.set_expanded(true)
	host._expect(strip._detail.is_visible_in_tree() and guidance_parts.all(
		func(part: String) -> bool: return part in strip._detail.text
	), "expanded guidance names the place and next action: " + short)

	if target_spot.is_finite():
		host._expect(map._objective == target_spot
			and map._objective_marker.is_visible_in_tree() and map._objective_label.text == target
			and map._objective_marker.tooltip_text == "Objetivo: " + target
			and map._objective_marker.accessibility_name == "Objetivo: " + target,
			"marker coordinates, visible label, tooltip and accessibility name: " + target)
		var metres: int = roundi(spot.distance_to(target_spot))
		host._expect(strip._distance.is_visible_in_tree()
			and strip._distance.text == "Distância em linha reta: %d m" % metres,
			"mission distance is measured from the current pose: " + short)
		var pin: Vector2 = map._objective_marker.get_rect().get_center()
		var raw: Vector2 = Minimap.project(target_spot, spot)
		var inside: bool = Minimap.PLOT.grow(-Minimap.PIN_RADIUS - 3.0).has_point(raw)
		var bearing: Vector2 = Vector2.ZERO if inside else (target_spot - spot).normalized()
		host._expect(Minimap.PLOT.has_point(pin) and map._objective_bearing.is_equal_approx(bearing)
			and (pin.is_equal_approx(raw) if inside else not pin.is_equal_approx(raw)),
			"nearby targets use their position and distant targets keep their bearing: " + short)
	else:
		host._expect(not map._objective_marker.is_visible_in_tree()
			and not map._objective_label.is_visible_in_tree()
			and map._objective_marker.tooltip_text.is_empty()
			and map._objective_marker.accessibility_name.is_empty() and not strip._distance.is_visible_in_tree()
			and map._objective_bearing == Vector2.ZERO, "free exploration clears navigation guidance")
	strip.set_expanded(expanded)
