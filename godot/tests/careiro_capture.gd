class_name CareiroCapture
extends RefCounted


static func run(host: CaptureViews) -> void:
	var game: Game = host._game
	var camera: FollowCamera = game.player.camera
	game.title.play_requested.emit(1)
	game.state.chapter.complete_hold(game.state.expedition)
	game.state.expedition.story.encontro_lit = true
	await host._look(WorldLayout.PIER_SPOT_2D, 0.0, -0.23)
	game.run_action()
	if not game.state.is_sailing():
		_fail(host, "boarding at Manaus")
		return
	game.base.boat.restore(Vector2(601, 75), WorldLayout.BOAT_DOCK_YAW)
	Input.action_press(&"move_forward")
	await host._frames(126)
	game.hud.clear_notice()
	await host._shoot("01_sailing_to_careiro")
	Input.action_release(&"move_forward")

	game.base.boat.restore(Vector2(653, 69), 2.55)
	await host._frames(110)
	if not game.state.careiro.arrived:
		_fail(host, "arriving in Careiro")
		return
	_orbit(camera, -0.34, -0.33)
	await host._frames(8)
	await host._shoot("02_arrival_stilt_houses")
	game.run_action()
	if game.state.aboard:
		_fail(host, "disembarking in Careiro")
		return
	await host._look(WorldLayout.CAREIRO_FAIR + Vector2(-0.5, 3.3), PI - 0.10, -0.18)
	await host._frames(145)
	game.hud.clear_notice()
	camera._arm.spring_length = 8.1
	await host._shoot("03_feira")
	game.run_action()
	if game.mode != Game.Mode.QUESTION:
		_fail(host, "opening the feira question")
		return
	await host._frames(8)
	await host._shoot("04_relative_velocity")
	game.question.choose(1)
	game.question.next()

	await host._look(WorldLayout.CAREIRO_LANDING, 0.0, -0.24)
	game.run_action()
	if not game.state.is_sailing():
		_fail(host, "reboarding in Careiro")
		return
	game.base.boat.restore(Vector2(620, 85), WorldLayout.BOAT_DOCK_YAW)
	await host._frames(110)
	game.hud.clear_notice()
	_orbit(camera, 0.21, -0.17)
	await host._frames(10)
	await host._shoot("05_boat_name_and_passengers")

	camera.snap_behind(game.base.boat.heading)
	# Capture the station change without starting a playback on the dummy mixer.
	game.radio.notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
	game._cycle_radio()
	await host._frames(15)
	await host._shoot("06_radio_control")

	host.root.size = Vector2i(430, 932)
	game.base.boat.restore(Vector2(653, 69), 2.55)
	camera.snap_behind(game.base.boat.heading)
	await host._frames(110)
	_orbit(camera, -0.18, -0.35)
	await host._frames(8)
	game.hud.clear_notice()
	host._show_joystick()
	await host._shoot("07_portrait_hud")
	game.radio.stop()


static func _orbit(camera: FollowCamera, yaw: float, pitch: float) -> void:
	camera.drag(Vector2(camera.yaw - yaw, camera.pitch - pitch) / FollowCamera.DRAG_RATE)


static func _fail(host: CaptureViews, step: String) -> void:
	host._failures += 1
	printerr("Careiro capture failed while ", step)
