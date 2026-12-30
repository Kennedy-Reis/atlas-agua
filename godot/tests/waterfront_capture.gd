extends SceneTree
## Run with SHOTS set to an existing folder and a display (Xvfb works).
## Use -- --profile to sample the same opening view with uncapped rendering.
## Use -- --extra to capture the closer composition and district overviews.

const PROFILE_WARMUP: int = 24
const PROFILE_SAMPLES: int = 60

var _game: Game
var _detail_camera: Camera3D
var _failed: bool = false


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	var profiling: bool = OS.get_cmdline_user_args().has("--profile")
	RenderingServer.render_loop_enabled = false
	root.size = Vector2i(1152, 648)
	_game = (load("res://scenes/main.tscn") as PackedScene).instantiate() as Game
	_game.store = SaveStore.new("user://waterfront_capture.json")
	root.add_child(_game)
	await _frames(60)
	var quality: int = QualityPolicy.LOW if OS.get_cmdline_user_args().has("--low") else QualityPolicy.HIGH
	_game.menu.quality_chosen.emit(quality)
	_game.title.play_requested.emit(1)
	await _frames(90)
	_game.hud.clear_notice()
	if profiling:
		await _profile()
	elif OS.get_cmdline_user_args().has("--extra"):
		await _extra()
	else:
		await _shot("01_opening_landscape")
		root.size = Vector2i(450, 800)
		await _frames(20)
		await _shot("02_opening_portrait")
		await _look(Vector2(-8.2, 33.4), 1.27, 1.27, -0.13)
		await _shot("03_promenade_portrait")
		root.size = Vector2i(1152, 648)
		await _frames(20)
		await _shot("04_promenade_landscape")
		await _look(Vector2(-20, 37.5), PI, 0.1, -0.08)
		await _shot("05_market_facade")
		await _look(Vector2(-13.3, 30.5), PI, 0.0, -0.25)
		await _detail(Vector3(-15.8, 1.43, 32.1), Vector3(-13, 1.14, 28.6))
		await _shot("06_vendor_and_produce")
		await _detail(Vector3(-12.1, 1.28, 31.9), Vector3(-13.35, 0.41, 29.6))
		await _shot("07_pavement")
		await _detail(Vector3(-10.6, 1.82, 29.2), Vector3(-13.3, 1.0, 30.5))
		await _shot("08_player_detail")
		await _look(Vector2(-18, 38.6), -1.46, -1.46, -0.18)
		await _shot("09_quay_and_vegetation")
		await _look(Vector2(14.5, 51.0), 0.8, 0.8, -0.14)
		await _shot("10_docked_boat")
		_game.state.chapter.complete_hold(_game.state.expedition)
		await _look(WorldLayout.PIER_SPOT_2D, 0.0, PI, -0.23)
		_game.run_action()
		if not _game.state.is_sailing():
			printerr("The capture could not board at Manaus")
			_failed = true
		else:
			_game.base.boat.restore(Vector2(150, 66), WorldLayout.BOAT_DOCK_YAW)
			Input.action_press(&"move_forward")
			await _frames(150)
			_game.hud.clear_notice()
			await _shot("11_sailing_third_person")
			Input.action_release(&"move_forward")
	for slot: int in SaveStore.SLOT_IDS:
		_game.store.delete_slot(slot)
	_game.store.erase()
	_game.queue_free()
	await _frames(3)
	quit(1 if _failed else 0)


func _extra() -> void:
	root.size = Vector2i(450, 800)
	await _look(Vector2(-9.0, 34.5), 1.23, 1.23, -0.13)
	await _detail(Vector3(-5.1, 1.62, 35.9), Vector3(-9.1, 1.64, 34.62))
	await _shot("12_portrait_composition")
	root.size = Vector2i(1152, 648)
	await _look(Vector2(11.5, 27.8), PI, -0.16, -0.15)
	await _shot("13_fair_overview")
	await _look(Vector2(-39, 33), 2.4, 0.60, -0.12)
	await _detail(Vector3(-36.6, 5.05, 40.8), Vector3(-22.7, 7.5, 24.2))
	await _shot("14_clock_tower_and_roofs")
	await _look(Vector2(29, 50.5), 0.0, PI, -0.10)
	await _detail(Vector3(13.0, 5.9, 47.5), Vector3(29.0, 1.1, 60.6))
	await _shot("15_boat_at_port")


func _look(spot: Vector2, heading: float, yaw: float, pitch: float) -> void:
	_game.player.teleport(Vector3(spot.x, WorldLayout.height_at(spot), spot.y), heading)
	_game.player.camera.yaw = yaw
	_game.player.camera.pitch = pitch
	await _frames(60)


func _detail(at: Vector3, toward: Vector3) -> void:
	_detail_camera = Camera3D.new()
	root.add_child(_detail_camera)
	_detail_camera.global_position = at
	_detail_camera.look_at(toward)
	_detail_camera.make_current()


func _shot(label: String) -> void:
	RenderingServer.render_loop_enabled = true
	await RenderingServer.frame_post_draw
	var folder: String = OS.get_environment("SHOTS")
	var result: Error = root.get_texture().get_image().save_png(folder.path_join(label + ".png"))
	print(label, " ", error_string(result))
	_failed = _failed or result != OK
	RenderingServer.render_loop_enabled = false
	if _detail_camera != null:
		_detail_camera.queue_free()
		_detail_camera = null
		await _frames(2)


func _profile() -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	RenderingServer.render_loop_enabled = true
	for _frame: int in PROFILE_WARMUP:
		await RenderingServer.frame_post_draw
	var samples: PackedFloat64Array = []
	var last: int = Time.get_ticks_usec()
	for _frame: int in PROFILE_SAMPLES:
		await RenderingServer.frame_post_draw
		var now: int = Time.get_ticks_usec()
		samples.append((now - last) / 1000.0)
		last = now
	samples.sort()
	var draws: int = RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
	var primitives: int = RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
	print("Median %.2f ms, p95 %.2f ms, %d draw calls, %d primitives, %d static bytes" % [
		samples[PROFILE_SAMPLES >> 1], samples[ceili(PROFILE_SAMPLES * 0.95) - 1],
		draws, primitives, OS.get_static_memory_usage(),
	])


func _frames(count: int) -> void:
	for _frame: int in count:
		await process_frame
