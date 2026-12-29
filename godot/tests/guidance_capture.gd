class_name GuidanceCapture
extends RefCounted


static func run(host: CaptureViews) -> void:
	var game: Game = host._game
	var strip: ExpeditionStrip = game.hud.expedition_strip
	game.title.play_requested.emit(1)
	await host._frames(70)
	game.hud.clear_notice()
	strip.set_expanded(true)
	host._show_joystick()
	await host._shoot("01_start_objective_expanded")

	strip.set_expanded(false)
	await host._look(WorldLayout.VENDOR + Vector2(-8.5, 7.8), PI - 0.52, -0.20)
	strip.advance_idle(ExpeditionStrip.CHIP_HOLD_SECONDS + ExpeditionStrip.CHIP_FADE_SECONDS)
	await host._shoot("02_labelled_minimap_marker")

	game.state.chapter.complete_hold(game.state.expedition)
	game._show_lighthouse()
	await host._look(WorldLayout.PIER_SPOT_2D, 0.0, -0.23)
	game.run_action()
	if not game.state.is_sailing():
		_fail(host, "boarding in Manaus")
		return
	game.base.boat.restore(Vector2(176, 66), WorldLayout.BOAT_DOCK_YAW)
	Input.action_press(&"move_forward")
	await host._frames(140)
	game.hud.clear_notice()
	strip.set_expanded(true)
	await host._shoot("03_sailing_objective_distance")
	Input.action_release(&"move_forward")

	game.state.expedition.story.encontro_lit = true
	game.base.boat.careiro_open = true
	game._show_lighthouse()
	game.base.boat.restore(Vector2(653, 69), 2.55)
	await host._frames(80)
	game.run_action()
	if game.state.aboard or not game.state.careiro.arrived:
		_fail(host, "disembarking in Careiro")
		return
	await host._look(WorldLayout.CAREIRO_FAIR + Vector2(-0.5, 3.3), PI - 0.10, -0.18)
	game.hud.clear_notice()
	game.player.camera._arm.spring_length = 8.1
	await host._shoot("04_careiro_feira_objective")

	host.root.size = Vector2i(430, 932)
	strip.set_expanded(false)
	strip.advance_idle(ExpeditionStrip.CHIP_HOLD_SECONDS + ExpeditionStrip.CHIP_FADE_SECONDS)
	await host._frames(50)
	host._show_joystick()
	await host._shoot("05_portrait_hud")


static func _fail(host: CaptureViews, step: String) -> void:
	host._failures += 1
	printerr("Guidance capture failed while ", step)
