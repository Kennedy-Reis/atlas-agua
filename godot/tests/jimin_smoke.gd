class_name JiminSmoke
extends RefCounted


static func run(host: SmokeTest) -> void:
	print("Jimin")
	var game: Game = host._game
	var cat: Jimin = game.jimin
	cat.reset()
	_check_tail(host, cat)
	await host._place(JiminWalk.HOME + Vector2(1.48, 0.95), PI)
	host._expect(game.hud._action.visible and game.hud._action.text.begins_with("Acariciar Jimin"),
		"the shared HUD action offers to pet Jimin in the fair")
	var coins: float = game.state.expedition.coins
	var respect: float = game.state.expedition.respect
	host._press_key(KEY_E)
	host._expect(cat.walk.follow_left > 24.9 and cat._hearts[0].visible and cat._purr.stream != null,
		"petting through the keyboard starts follow, hearts and procedural purr")
	host._expect(game.state.expedition.coins == coins and game.state.expedition.respect == respect
		and game.hud.minimap._objective == WorldLayout.VENDOR and game.mode == Game.Mode.WALKING,
		"petting preserves the objective, rewards and free movement")
	await host._hold(&"move_right", 1.1)
	host._expect(cat.walk.position.distance_to(JiminWalk.HOME) > 1.0,
		"Jimin follows as Erick walks away")

	cat.reset()
	cat.walk.position = JiminWalk.VENDOR_HINT
	await host._place(WorldLayout.VENDOR + Vector2(-2.0, 2.6), PI)
	host._expect(cat.walk.can_pet(game.player.spot()) and game._action == Interactions.TALK,
		"Raimunda's talk prompt has priority where the two interactions overlap")

	cat.reset()
	await host._place(JiminWalk.HOME + Vector2(1.48, 0.95), PI)
	game.hud._action.activated.emit()
	host._expect(cat.walk.follow_left > 24.9, "the touchscreen action also pets Jimin")
	var follow_left: float = cat.walk.follow_left
	game.hud.pause_requested.emit()
	await host._frames(45)
	host._expect(is_equal_approx(cat.walk.follow_left, follow_left),
		"the follow timer pauses with the game")
	game.menu.play_requested.emit()


static func _check_tail(host: SmokeTest, cat: Jimin) -> void:
	var lowest: float = INF
	var paving: float = WorldLayout.height_at(cat.walk.position) + 0.02
	var points: PackedVector3Array = cat._tail.mesh.get_faces()
	for _i: int in 32:
		cat._pose(TAU / 64.0, 0.0)
		for vertex: Vector3 in points:
			lowest = minf(lowest, cat._tail.to_global(vertex).y)
	host._expect(lowest >= paving, "Jimin's tail clears the paving throughout the seated animation")
