extends SceneTree
## Saves pictures of the main views, for reviewing the scene without a device.
## Needs a display, or a virtual one:
##
##   SHOTS=/tmp/shots xvfb-run -a godot --path godot --fixed-fps 60 \
##       --script res://tests/capture_views.gd
##
## Add `-- --slice1` for the minimap and NPC contact views.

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
	_game.store.erase()
	root.add_child(_game)
	await _frames(60)
	_game.menu.quality_chosen.emit(QualityPolicy.HIGH)
	if OS.get_cmdline_user_args().has("--slice1"):
		await _slice_one()
		_game.store.erase()
		quit(1 if _failures > 0 else 0)
		return
	await _shoot("01_title")
	_game.start_walking()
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
	_game.store.erase()
	quit(1 if _failures > 0 else 0)


func _slice_one() -> void:
	root.size = Vector2i(1152, 648)
	_game.state.dialog_done = true
	_game.start_walking()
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
	await _frames(5)
	await _shoot("02_npc_minimap_phone")

	root.size = Vector2i(1152, 648)
	await _look(Vector2(18, -66), PI - 0.6, -0.25)
	await _shoot("03_theatre_minimap")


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
