class_name JiminCapture
extends RefCounted
## Records Jimin from the normal gameplay camera and a closer review angle.


static func run(host: CaptureViews) -> void:
	var game: Game = host._game
	game.title.play_requested.emit(1)
	await host._look(JiminWalk.HOME + Vector2(1.48, 0.95), PI, -0.38)
	game.hud.clear_notice()
	if game._action != Interactions.PET_JIMIN:
		_fail(host, "the fair prompt did not appear")
		return
	await host._shoot("01_feira")

	var camera: Camera3D = Camera3D.new()
	host.root.add_child(camera)
	camera.fov = 40.0
	camera.position = game.jimin.position + Vector3(-0.70, 0.95, 2.55)
	camera.look_at(game.jimin.position + Vector3(0, 0.47, 0.02))
	camera.make_current()
	await host._shoot("02_close_up")

	game.menu.quality_chosen.emit(QualityPolicy.LOW)
	game.hud.action_requested.emit()
	await host._frames(24)
	if not game.jimin._hearts[2].visible:
		_fail(host, "hearts did not appear after the pet")
		return
	camera.look_at(game.jimin.position + Vector3(-0.18, 0.66, 0.02))
	await host._shoot("03_hearts_low_quality")

	game.menu.quality_chosen.emit(QualityPolicy.HIGH)
	var before: Vector2 = game.jimin.walk.position
	Input.action_press(&"move_right")
	await host._frames(47)
	if game.jimin.walk.follow_left <= 0.0 or before.distance_to(game.jimin.walk.position) < 0.35:
		Input.action_release(&"move_right")
		_fail(host, "Jimin did not follow after the pet")
		return
	var middle: Vector3 = game.jimin.position.lerp(game.player.position, 0.5)
	camera.fov = 52.0
	camera.position = middle + Vector3(0.35, 2.95, 5.2)
	camera.look_at(middle + Vector3(0, 0.68, 0))
	await host._shoot("04_follow")
	Input.action_release(&"move_right")
	camera.queue_free()


static func _fail(host: CaptureViews, reason: String) -> void:
	host._failures += 1
	printerr("Jimin capture: ", reason)
