class_name CaptureViews
extends SceneTree
## Saves pictures of the main views, for reviewing the scene without a device.
## Needs a display, or a virtual one:
##
##   SHOTS=/tmp/shots xvfb-run -a godot --path godot --fixed-fps 60 \
##       --script res://tests/capture_views.gd
##
## Add `-- --slice1` for the minimap and NPC contact views.
## Add `-- --ui` for the title, expedition HUD and modal views.
## Add `-- --manaus` for the Manaus chapter views.
## Add `-- --cleanhud` for the collapsed/expanded clean HUD views.
## Add `-- --hudfix` for the smaller HUD, dialog and title views.
## Add `-- --river-travel` for the crossing and its Atlas pages.
## Add `-- --boat` for the regional boat redesign views.
## Add `-- --camera-water` for the sailing camera and river surface views.
## Add `-- --cobra-grande` for the guardian, survey and lighthouse views.
## Add `-- --careiro` for the Careiro and boat-life views.
## Add `-- --guidance` for the objective, distance and marker views.
## Add `-- --jimin` for Jimin at the fair, in detail and following Erick.

## Name, then x, z, heading and camera pitch.
var _views: Dictionary[String, Vector4] = {
	"02_market": Vector4(-20, 37.5, PI, -0.12),
	"03_vendor": Vector4(-13.6, 31.5, PI, -0.3),
	"04_fair": Vector4(11.5, 30, PI, -0.25),
	"05_pier": Vector4(27, 36, 0, -0.25),
	"06_boat": Vector4(24, 53, 0.5, -0.2),
	"07_avenue": Vector4(27, 20, PI, -0.1),
	"08_gate": Vector4(27, 2, PI, -0.12),
	"09_theatre": Vector4(27, -58, PI, -0.05),
	"10_plaza": Vector4(18, -66, PI - 0.6, -0.35),
	"11_street": Vector4(-1, -20, PI, -0.15),
}
var _game: Game
var _failures: int = 0


func _initialize() -> void:
	_run()


func _run() -> void:
	# Only the pictures are drawn: a software renderer is slow.
	RenderingServer.render_loop_enabled = false
	var scene: PackedScene = load("res://scenes/main.tscn")
	_game = scene.instantiate()
	_game.store = SaveStore.new("user://capture_views.json")
	_clear_saves()
	var ui_views: bool = OS.get_cmdline_user_args().has("--ui")
	var river_views: bool = OS.get_cmdline_user_args().has("--river-travel")
	var boat_views: bool = OS.get_cmdline_user_args().has("--boat")
	var camera_water_views: bool = OS.get_cmdline_user_args().has("--camera-water")
	var cobra_views: bool = OS.get_cmdline_user_args().has("--cobra-grande")
	var careiro_views: bool = OS.get_cmdline_user_args().has("--careiro")
	var guidance_views: bool = OS.get_cmdline_user_args().has("--guidance")
	var jimin_views: bool = OS.get_cmdline_user_args().has("--jimin")
	if ui_views or river_views or boat_views or camera_water_views or cobra_views or careiro_views or guidance_views or jimin_views or OS.get_cmdline_user_args().has("--manaus") or OS.get_cmdline_user_args().has("--cleanhud") or OS.get_cmdline_user_args().has("--hudfix"):
		root.size = Vector2i(1152, 648)
	if ui_views:
		_seed_story()
	root.add_child(_game)
	await _frames(60)
	_game.menu.quality_chosen.emit(QualityPolicy.HIGH)
	if careiro_views or guidance_views or jimin_views:
		if jimin_views:
			await JiminCapture.run(self)
		elif guidance_views:
			await GuidanceCapture.run(self)
		else:
			await CareiroCapture.run(self)
		_clear_saves()
		_game.queue_free()
		await _frames(3)
		quit(1 if _failures > 0 else 0)
		return
	if cobra_views:
		await _cobra_grande_views()
		_clear_saves()
		quit(1 if _failures > 0 else 0)
		return
	if camera_water_views:
		await _camera_water_views()
		_clear_saves()
		quit(1 if _failures > 0 else 0)
		return
	if boat_views:
		await _boat_views()
		_clear_saves()
		quit(1 if _failures > 0 else 0)
		return
	if river_views:
		await _river_views()
		_clear_saves()
		quit(1 if _failures > 0 else 0)
		return
	if OS.get_cmdline_user_args().has("--hudfix"):
		await _hud_fix_views()
		_clear_saves()
		quit(1 if _failures > 0 else 0)
		return
	if OS.get_cmdline_user_args().has("--cleanhud"):
		await _clean_hud_views()
		_clear_saves()
		quit(1 if _failures > 0 else 0)
		return
	if OS.get_cmdline_user_args().has("--manaus"):
		await _manaus_views()
		_clear_saves()
		quit(1 if _failures > 0 else 0)
		return
	if ui_views:
		await _ui_views()
		_clear_saves()
		quit(1 if _failures > 0 else 0)
		return
	if OS.get_cmdline_user_args().has("--slice1"):
		await _slice_one()
		_clear_saves()
		quit(1 if _failures > 0 else 0)
		return
	await _shoot("01_title")
	_game.title.play_requested.emit(1)
	_game.menu.diagnostics_toggled.emit(true)
	for view: String in _views:
		var at: Vector4 = _views[view]
		await _look(Vector2(at.x, at.y), at.z, at.w)
		await _shoot(view)
	await _look(WorldLayout.PIER_SPOT_2D, 0, -0.3)
	_game.run_action()
	await _frames(20)
	await _shoot("12_aboard")
	_game.run_action()
	_game.menu.diagnostics_toggled.emit(false)
	await _look(WorldLayout.VENDOR + Vector2(0.4, 2.4), PI, -0.3)
	_game.run_action()
	await _frames(5)
	await _shoot("13_dialog")
	while _game.mode == Game.Mode.DIALOG:
		_game.dialog.next()
	_game.challenge.choose((_game.challenge.session.current().correct_index + 1) % 3)
	await _frames(5)
	await _shoot("14_challenge")
	_game.challenge.closed.emit()
	_game.hud.pause_requested.emit()
	await _frames(5)
	await _shoot("15_pause")
	_clear_saves()
	quit(1 if _failures > 0 else 0)


func _slice_one() -> void:
	root.size = Vector2i(1152, 648)
	_game.title.play_requested.emit(1)
	await _frames(60)
	_game.state.dialog_done = true
	await _look(WorldLayout.VENDOR + Vector2(0, 3.3), PI, -0.27)
	Input.action_press(&"move_forward")
	await _frames(78)
	Input.action_release(&"move_forward")
	await _frames(16)
	var gap: float = _game.player.spot().distance_to(WorldLayout.VENDOR)
	print("Player-to-vendor distance: %.3f m" % gap)
	if gap < 0.63 or gap > 0.80:
		_failures += 1
		printerr("The player did not stop at the vendor's capsule")
	_game.player.camera.yaw = 0.95
	_game.player.camera.pitch = -0.27
	await _frames(20)
	await _shoot("01_npc_minimap_landscape")

	root.size = Vector2i(430, 932)
	await _frames(20)
	_show_joystick()
	await _frames(5)
	await _shoot("02_npc_minimap_phone")

	root.size = Vector2i(1152, 648)
	await _look(Vector2(18, -66), PI - 0.6, -0.25)
	await _shoot("03_theatre_minimap")


func _show_joystick() -> void:
	var finger: InputEventScreenTouch = InputEventScreenTouch.new()
	finger.position = root.get_final_transform() * Vector2(
		150.0, root.get_visible_rect().size.y - 150.0
	)
	finger.pressed = true
	Input.parse_input_event(finger)
	Input.flush_buffered_events()
	var release: InputEventScreenTouch = finger.duplicate() as InputEventScreenTouch
	release.pressed = false
	Input.parse_input_event(release)
	Input.flush_buffered_events()


func _ui_views() -> void:
	await _shoot("01_title_landscape")
	root.size = Vector2i(430, 932)
	await _frames(20)
	await _shoot("02_title_portrait")

	root.size = Vector2i(1152, 648)
	_game.title.play_requested.emit(2)
	await _look(WorldLayout.VENDOR + Vector2(0.4, 2.4), PI, -0.3)
	if _game.mode != Game.Mode.WALKING:
		printerr("The seeded story did not start walking")
		_failures += 1
		return
	_show_joystick()
	_game.hud.notify_player("Fale com o feirante na frente do Mercado.", 7.0)
	await _shoot("03_hud_landscape")
	root.size = Vector2i(430, 932)
	await _frames(20)
	await _shoot("04_hud_portrait")

	root.size = Vector2i(1152, 648)
	await _frames(20)
	_game.run_action()
	if _game.mode != Game.Mode.DIALOG:
		printerr("The vendor dialog did not open")
		_failures += 1
		return
	await _shoot("05_dialog")
	while _game.mode == Game.Mode.DIALOG:
		_game.dialog.next()
	root.size = Vector2i(430, 932)
	var session: ChallengeSession = _game.challenge.session
	_game.challenge.choose(session.current().correct_index)
	_game.challenge.next()
	_game.challenge.choose((session.current().correct_index + 1) % 3)
	await _frames(20)
	await _shoot("06_challenge")

	_game.challenge.closed.emit()
	_game.hud.pause_requested.emit()
	root.size = Vector2i(1152, 648)
	await _frames(20)
	await _shoot("07_pause")


func _manaus_views() -> void:
	_game.title.play_requested.emit(1)
	await _look(WorldLayout.VENDOR + Vector2(0.4, 3.2), PI, -0.25)
	if _game.mode != Game.Mode.WALKING:
		printerr("The chapter story did not start walking")
		_failures += 1
		return
	_show_joystick()
	await _shoot("01_objective_start")
	_game.run_action()
	await _frames(5)
	await _shoot("02_raimunda_dialog")
	while _game.mode == Game.Mode.DIALOG:
		_game.dialog.next()
	await _look(ManausChapter.GAUGE_SPOT + Vector2(0, -2.2), 0, -0.25)
	_game.run_action()
	await _frames(5)
	await _shoot("03_gauge_question")
	_game.question.choose(1)
	_game.question.next()
	await _frames(5)
	_game.run_action()
	await _frames(5)
	await _shoot("04_forecast_question")
	_game.question.choose(1)
	_game.question.next()
	_game.question.choose(0)
	_game.question.next()
	await _look(Vector2(-21, 31.5), PI, -0.25)
	_game.run_action()
	await _frames(5)
	await _shoot("05_landmark_dialog")
	while _game.mode == Game.Mode.DIALOG:
		_game.dialog.next()
	for entry: Dictionary in ManausChapter.LANDMARKS:
		_game.state.chapter.visit_landmark(str(entry["id"]))
	await _look(ManausChapter.HOLD_SPOT + Vector2(-2.2, 0), PI / 2.0, -0.25)
	_game.run_action()
	await _frames(5)
	await _shoot("06_hold_panel")
	for answer: String in ["15 caixas", "12 caixas", "12 caixas"]:
		for child: Node in _game.question.option_buttons():
			var button: Button = child as Button
			if button.text == answer and not button.disabled:
				button.pressed.emit()
				break
		await _frames(3)
		_game.question.next()
		await _frames(3)
	await _look(Vector2(33, 55.8), PI / 2.0, -0.42)
	await _shoot("07_lighthouse_lit")
	root.size = Vector2i(430, 932)
	await _frames(20)
	await _shoot("08_hud_portrait")


func _clean_hud_views() -> void:
	_game.title.play_requested.emit(1)
	await _look(WorldLayout.VENDOR + Vector2(0.4, 3.2), PI, -0.25)
	if _game.mode != Game.Mode.WALKING:
		printerr("The clean HUD story did not start walking")
		_failures += 1
		return
	_show_joystick()
	_game.hud.clear_notice()
	await _shoot("01_hud_collapsed")
	_game.hud.expedition_strip.set_expanded(true)
	await _frames(10)
	await _shoot("02_missions_expanded")
	root.size = Vector2i(430, 932)
	await _frames(20)
	await _shoot("03_missions_portrait")
	_game.hud.expedition_strip.set_expanded(false)
	await _frames(10)
	await _shoot("04_hud_portrait_collapsed")


func _hud_fix_views() -> void:
	await _shoot("05_title")
	_game.title.play_requested.emit(1)
	await _look(WorldLayout.VENDOR + Vector2(0.4, 3.2), PI, -0.25)
	if _game.mode != Game.Mode.WALKING:
		printerr("The HUD fix story did not start walking")
		_failures += 1
		return
	_show_joystick()
	_game.hud.clear_notice()
	_game.hud.expedition_strip.advance_idle(10.0)
	await _frames(10)
	await _shoot("01_hud_collapsed")
	root.size = Vector2i(430, 932)
	await _frames(20)
	await _shoot("02_hud_portrait_collapsed")
	root.size = Vector2i(1152, 648)
	await _frames(10)
	# Longest landmark label, then its single-close dialog.
	await _look(Vector2(21, 52), 0.0, -0.25)
	await _frames(5)
	await _shoot("04_long_action_label")
	_game.run_action()
	await _frames(5)
	if _game.mode != Game.Mode.DIALOG:
		# Fall back to the vendor dialog if the pier spot differs.
		await _look(WorldLayout.VENDOR + Vector2(0.4, 2.4), PI, -0.3)
		_game.run_action()
		await _frames(5)
		while _game.mode == Game.Mode.DIALOG and _game.dialog.flow != null \
				and not _game.dialog.flow.is_last():
			_game.dialog.next()
	await _shoot("03_dialog_single_close")


func _river_views() -> void:
	_game.title.play_requested.emit(1)
	_game.state.chapter.complete_hold(_game.state.expedition)
	_game._show_lighthouse()
	await _look(WorldLayout.PIER_SPOT_2D, 0.0, -0.23)
	await _shoot("01_boarding_objective")
	_game.run_action()
	if not _game.state.is_sailing():
		_failures += 1
		printerr("The river capture could not board at Manaus")
		return
	_game.base.boat.restore(Vector2(176, 66), WorldLayout.BOAT_DOCK_YAW)
	await _frames(60)
	_game.hud.clear_notice()
	_show_joystick()
	await _shoot("02_sailing")
	_game.run_action()
	await _frames(8)
	await _shoot("03_atlas_scale")
	_game.question.choose(1)
	_game.question.next()
	_game.base.boat.restore(WorldLayout.ARRIVAL, WorldLayout.BOAT_DOCK_YAW)
	_game.player.camera.pitch = -0.49
	await _frames(60)
	_game.hud.clear_notice()
	await _shoot("04_meeting_of_waters")
	root.size = Vector2i(430, 932)
	await _frames(20)
	_show_joystick()
	await _shoot("06_portrait_hud")
	root.size = Vector2i(1152, 648)
	_game.run_action()
	await _frames(20)
	_game.question.choose(0)
	await _shoot("05_temperature_measurement")


func _cobra_grande_views() -> void:
	_game.title.play_requested.emit(1)
	_game.state.chapter.complete_hold(_game.state.expedition)
	await _look(WorldLayout.PIER_SPOT_2D, 0.0, -0.23)
	_game.run_action()
	_game.base.boat.restore(WorldLayout.ARRIVAL, WorldLayout.BOAT_DOCK_YAW)
	await _frames(180)
	_game.run_action()
	_game.question.choose(1)
	_game.question.next()
	_game.run_action()
	_game.question.choose(0)
	_game.question.next()
	_game.run_action()
	if _game.mode != Game.Mode.DIALOG or _game.dialog.flow.speaker != "Cobra Grande":
		_failures += 1
		printerr("The guardian conversation did not open")
		return
	await _frames(8)
	await _shoot("01_guardian_encounter")
	for _line: int in EncontroChapter.guardian_dialog().size():
		_game.dialog.next()
	await _frames(8)
	await _shoot("02_measurement_question")
	root.size = Vector2i(430, 932)
	await _frames(25)
	_game.question.choose(0)
	await _frames(12)
	await _shoot("06_portrait_measurement_retry")
	root.size = Vector2i(1152, 648)
	await _frames(30)
	_game.question.choose(1)
	_game.question.next()
	_game.run_action()
	if not _game.base.encontro.is_lit():
		_failures += 1
		printerr("The confluence beacon did not light")
		return
	await _frames(10)
	await _shoot("03_lighthouse_lit")
	await _frames(445)
	await _shoot("04_objective_updated")
	root.size = Vector2i(430, 932)
	await _frames(85)
	_show_joystick()
	await _shoot("05_portrait_hud")


func _boat_views() -> void:
	_game.title.play_requested.emit(1)
	await _look(Vector2(29, 50.5), 0.0, -0.1)
	_game.hud.clear_notice()
	await _shoot("01_docked_side")
	await _look(Vector2(14.5, 51), 0.8, -0.14)
	_game.hud.clear_notice()
	await _shoot("02_three_quarter")
	# Aboard at the pier, exploring the main deck under the faded roof.
	await _look(WorldLayout.PIER_SPOT_2D, 0.0, -0.3)
	_game.run_action()
	await _frames(80)
	_game.hud.clear_notice()
	await _shoot("04_deck_exploring")
	_game.run_action()
	await _frames(30)
	# Under way: light Manaus, board, and sail east with the wake showing.
	_game.state.chapter.complete_hold(_game.state.expedition)
	_game._show_lighthouse()
	await _look(WorldLayout.PIER_SPOT_2D, 0.0, -0.23)
	_game.run_action()
	if not _game.state.is_sailing():
		_failures += 1
		printerr("The boat capture could not board at Manaus")
		return
	_game.base.boat.restore(Vector2(150, 66), WorldLayout.BOAT_DOCK_YAW)
	Input.action_press(&"move_forward")
	await _frames(150)
	_game.hud.clear_notice()
	_show_joystick()
	await _shoot("03_sailing_third_person")
	root.size = Vector2i(430, 932)
	await _frames(40)
	_show_joystick()
	await _shoot("06_sailing_mobile")
	root.size = Vector2i(1152, 648)
	_game.base.boat.restore(WorldLayout.ARRIVAL + Vector2(-26, 0), WorldLayout.BOAT_DOCK_YAW)
	await _frames(120)
	Input.action_release(&"move_forward")
	_game.hud.clear_notice()
	await _shoot("05_meeting_approach")


func _camera_water_views() -> void:
	_game.title.play_requested.emit(1)
	await _look(Vector2(14.5, 51), 0.8, -0.14)
	_game.hud.clear_notice()
	await _shoot("01_docked")
	# Exploring the main deck under the faded roof.
	await _look(WorldLayout.PIER_SPOT_2D, 0.0, -0.3)
	_game.run_action()
	await _frames(80)
	_game.player.camera.yaw = 2.25
	_game.player.camera.pitch = -0.58
	await _frames(30)
	_game.hud.clear_notice()
	await _shoot("05_deck")
	_game.run_action()
	await _frames(30)
	_game.state.chapter.complete_hold(_game.state.expedition)
	_game._show_lighthouse()
	await _look(WorldLayout.PIER_SPOT_2D, 0.0, -0.23)
	_game.run_action()
	if not _game.state.is_sailing():
		_failures += 1
		printerr("The camera-water capture could not board at Manaus")
		return
	_game.base.boat.restore(Vector2(150, 66), WorldLayout.BOAT_DOCK_YAW)
	Input.action_press(&"move_forward")
	await _frames(170)
	_game.hud.clear_notice()
	_show_joystick()
	await _shoot("02_three_quarter_sailing")
	# Closer and steeper, over the stern quarter, for the dispersing wake.
	_game.player.camera._hold = 10.0
	_game.player.camera.yaw = _game.base.boat.heading + PI + 0.30
	_game.player.camera.pitch = -0.72
	await _frames(70)
	_game.hud.clear_notice()
	await _shoot("03_wake_close")
	_game.player.camera._hold = 0.0
	_game.base.boat.restore(WorldLayout.ARRIVAL + Vector2(-26, 0), WorldLayout.BOAT_DOCK_YAW)
	await _frames(150)
	Input.action_release(&"move_forward")
	_game.hud.clear_notice()
	await _shoot("04_meeting_approach")
	_game.base.boat.restore(Vector2(190, 66), WorldLayout.BOAT_DOCK_YAW)
	Input.action_press(&"move_forward")
	root.size = Vector2i(430, 932)
	await _frames(120)
	Input.action_release(&"move_forward")
	_game.hud.clear_notice()
	_show_joystick()
	await _shoot("06_mobile")


func _seed_story() -> void:
	var state: SaveState = SaveState.new()
	state.quality_choice = QualityPolicy.HIGH
	state.expedition.coins = 172
	state.expedition.respect = 480
	state.expedition.seals["manaus"] = true
	state.expedition.story.manaus_lit = true
	state.expedition.story.encontro_lit = true
	state.expedition.mission_phase = "fase3_santuario"
	var now: int = floori(Time.get_unix_time_from_system() * 1000.0)
	if _game.store.write_slot(2, state, now) != OK or _game.store.write_active_slot_id(2) != OK:
		_failures += 1


func _clear_saves() -> void:
	for slot_id: int in SaveStore.SLOT_IDS:
		_game.store.delete_slot(slot_id)
	_game.store.erase()


func _look(spot: Vector2, heading: float, pitch: float) -> void:
	_game.player.teleport(Vector3(spot.x, WorldLayout.height_at(spot), spot.y), heading)
	_game.player.camera.pitch = pitch
	await _frames(70)


func _shoot(view: String) -> void:
	RenderingServer.render_loop_enabled = true
	await _frames(2)
	await RenderingServer.frame_post_draw
	var folder: String = OS.get_environment("SHOTS")
	var error: Error = root.get_texture().get_image().save_png(folder.path_join(view + ".png"))
	print(view, ": ", error_string(error))
	if error != OK:
		_failures += 1
	RenderingServer.render_loop_enabled = false


func _frames(count: int) -> void:
	for _i: int in count:
		await process_frame
