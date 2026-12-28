extends SceneTree
## Saves pictures of the main views, for reviewing the scene without a device.
## Needs a display, or a virtual one:
##
##   SHOTS=/tmp/shots xvfb-run -a godot --path godot --fixed-fps 60 \
##       --script res://tests/capture_views.gd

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
	quit()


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
	RenderingServer.render_loop_enabled = false


func _frames(count: int) -> void:
	for _i: int in count:
		await process_frame
