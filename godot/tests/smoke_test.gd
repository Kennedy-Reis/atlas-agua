extends SceneTree
## Plays the main scene without a screen: title, walk, dialog, challenge in both
## bands, chunk boundary, boat, save and reload. Use a fixed frame rate, so that
## game time does not wait for the clock:
##
##   godot --headless --fixed-fps 60 --path godot --script res://tests/smoke_test.gd

const SAVE_PATH: String = "user://smoke_test.json"
const FPS: int = 60

var _game: Game
var _checks: int = 0
var _failures: int = 0


func _initialize() -> void:
	_run()


func _run() -> void:
	SaveStore.new(SAVE_PATH).erase()
	await _start_game()
	await _test_title()
	await _test_touch()
	await _test_walls()
	await _test_character_collisions()
	await _test_dialog_and_challenge()
	await _test_boundary()
	await _test_boat()
	await _test_people()
	await _test_reload()
	await _test_reset()
	SaveStore.new(SAVE_PATH).erase()
	print("Smoke: %d checks passed, %d failed" % [_checks - _failures, _failures])
	quit(1 if _failures > 0 else 0)


func _expect(condition: bool, label: String) -> void:
	_checks += 1
	if condition:
		print("  ok   ", label)
	else:
		_failures += 1
		printerr("  FAIL ", label)


func _frames(count: int) -> void:
	for _i: int in count:
		await process_frame


func _start_game() -> void:
	var scene: PackedScene = load("res://scenes/main.tscn")
	_game = scene.instantiate()
	_game.store = SaveStore.new(SAVE_PATH)
	root.add_child(_game)
	await _until_built()


func _stop_game() -> void:
	_game.save()
	_game.queue_free()
	await _frames(3)


func _until_built() -> void:
	await _frames(2)
	for _i: int in 600:
		if not _game.streamer.is_building():
			return
		await process_frame


## Walks for some seconds with a key held down.
func _hold(action: StringName, seconds: float) -> void:
	Input.action_press(action)
	await _frames(roundi(seconds * FPS))
	Input.action_release(action)
	await _frames(10)


func _place(spot: Vector2, yaw: float) -> void:
	_game.player.teleport(Vector3(spot.x, WorldLayout.height_at(spot) + 0.05, spot.y), yaw)
	await _frames(5)
	await _until_built()


func _test_title() -> void:
	print("Title")
	_expect(_game.mode == Game.Mode.TITLE and _game.menu.visible, "starts on the title screen")
	_expect(_game.streamer.ready_chunks() == [0], "only the waterfront is open at the start")
	_expect(_game.base.is_backdrop_shown(1), "the distant centre stands in for the closed chunk")
	_expect(not _game.diagnostics.visible, "diagnostics start hidden")
	var before: Vector3 = _game.player.position
	await _hold(&"move_forward", 0.5)
	_expect(before.distance_to(_game.player.position) < 0.1, "nobody walks behind the title")
	_game.start_walking()
	_expect(_game.mode == Game.Mode.WALKING, "starts the walk")
	await _hold(&"move_forward", 1.0)
	_expect(before.distance_to(_game.player.position) > 3.0, "the keyboard walks")
	before = _game.player.position
	_game.hud.touch.direction = Vector2(0, -1)
	await _frames(FPS)
	_game.hud.touch.direction = Vector2.ZERO
	await _frames(10)
	_expect(before.distance_to(_game.player.position) > 3.0, "the joystick walks")


## Fingers go through the real input path, from the window to the controls.
func _test_touch() -> void:
	print("Touch")
	var screen: Rect2 = _game.get_viewport().get_visible_rect()
	var map: Rect2 = _game.hud.minimap.get_global_rect()
	_expect(_game.hud.minimap.is_visible_in_tree() and screen.encloses(map),
		"the minimap is visible inside the screen")
	_expect(map.position.x >= screen.size.x * 0.45, "the minimap is outside the joystick area")
	for button: Node in _game.hud.find_children("*", "TouchButton", true, false):
		var corner_button: TouchButton = button
		var rect: Rect2 = corner_button.get_global_rect()
		_expect(screen.encloses(rect), "button at %s is on screen" % rect.position)
		_expect(rect.size.y >= UiKit.TOUCH_HEIGHT, "and is tall enough for a finger")
		_expect(not map.intersects(rect), "and is clear of the minimap")
	_game.hud.notify_player("Teste")
	await _frames(2)
	var notice: Control = _game.hud.find_children("*", "PanelContainer", true, false).back()
	_expect(screen.encloses(notice.get_global_rect()), "the notice is on screen")
	_expect(not map.intersects(notice.get_global_rect()), "the notice is clear of the minimap")
	_expect(
		absf(notice.get_global_rect().get_center().x - screen.get_center().x) < 2.0, "and centred"
	)
	await _place(WorldLayout.VENDOR + Vector2(0, 2.2), PI)
	var stick: Vector2 = Vector2(150, screen.size.y - 150)
	_finger(0, stick, true)
	_slide(0, stick + Vector2(60, 0), Vector2(60, 0))
	await _frames(2)
	_expect(_game.hud.touch.direction.x > 0.5, "the first finger moves the joystick")
	var yaw: float = _game.player.camera.yaw
	var middle: Vector2 = map.get_center()
	_finger(1, middle, true)
	_slide(1, middle + Vector2(80, 0), Vector2(80, 0))
	_expect(absf(_game.player.camera.yaw - yaw) > 0.2,
		"the second finger turns the camera through the minimap")
	_finger(1, middle, false)
	_finger(0, stick, false)
	await _frames(2)
	_expect(_game.hud.touch.direction == Vector2.ZERO, "the joystick rests when released")

	await _place(WorldLayout.PIER_SPOT_2D, 0.0)
	_finger(0, stick, true)
	var action: Vector2 = Vector2(screen.size.x - 180, screen.size.y - 96)
	_finger(1, action, true)
	await _frames(40)
	_finger(1, action, false)
	await _frames(5)
	_expect(_game.state.aboard, "a second finger presses the action button, once")
	_finger(0, stick, false)
	_finger(0, action, true)
	_finger(0, action, false)
	await _frames(5)
	_expect(not _game.state.aboard, "one finger presses it too, once")


func _finger(index: int, at: Vector2, pressed: bool) -> void:
	var event: InputEventScreenTouch = InputEventScreenTouch.new()
	event.index = index
	event.position = root.get_final_transform() * at
	event.pressed = pressed
	Input.parse_input_event(event)
	Input.flush_buffered_events()


func _slide(index: int, at: Vector2, relative: Vector2) -> void:
	var event: InputEventScreenDrag = InputEventScreenDrag.new()
	event.index = index
	event.position = root.get_final_transform() * at
	event.relative = root.get_final_transform().basis_xform(relative)
	Input.parse_input_event(event)
	Input.flush_buffered_events()


func _test_walls() -> void:
	print("Walls")
	# Each start faces something solid for longer than it takes to reach it.
	# x and z of the start, then the heading.
	var walls: Dictionary[String, Vector3] = {
		"market": Vector3(-25, 30, PI),
		"river": Vector3(-20, 37, 0),
		"pier edge": Vector3(20, 54, 0),
		"gangway side": Vector3(27, 45, PI / 2.0),
		"west limit": Vector3(-43, 34, -PI / 2.0),
		"stall": Vector3(8, 19.5, PI),
	}
	for wall: String in walls:
		var start: Vector3 = walls[wall]
		await _place(Vector2(start.x, start.y), start.z)
		await _hold(&"move_forward", 2.5)
		var spot: Vector2 = _game.player.spot()
		_expect(
			WorldLayout.is_walkable(spot, 0.1) and _game.player.position.y > -1.0,
			"%s stops the player at %s" % [wall, spot]
		)
	await _place(Vector2(27, 37), 0.0)
	await _hold(&"move_forward", 3.0)
	_expect(_game.player.position.z > 50.0, "the gangway leads to the pier")
	_expect(absf(_game.player.position.y - WorldLayout.PIER_Y) < 0.1, "the pier is lower than the quay")


func _test_character_collisions() -> void:
	print("Character collisions")
	var npc: NpcBody = NpcBody.new(FigureBuilder.varied(0))
	npc.position = Vector3(-30, 0, 28.4)
	_game.add_child(npc)
	await _place(npc.spot() + Vector2(0, 3.3), PI)
	await _hold(&"move_forward", 1.4)
	var player: Vector2 = _game.player.spot()
	var gap: float = player.distance_to(npc.spot())
	_expect(player.y > npc.spot().y and gap > 0.63 and gap < 0.8,
		"the player stops at a walking character's capsule (%.2f m)" % gap)

	await _move_npc(npc, Vector2.DOWN, FPS)
	_expect(npc.spot().y < player.y and npc.spot().distance_to(player) >= 0.63,
		"the NPC cannot cross the player while the way is blocked")
	_expect(_game.player.spot().distance_to(player) < 0.02, "the NPC does not push the player")
	await _place(Vector2(27, 31), PI)
	var before: Vector2 = npc.spot()
	await _move_npc(npc, Vector2.DOWN, 30)
	_expect(npc.spot().y - before.y > 0.6, "the NPC resumes when the player clears the way")

	await _move_npc(npc, Vector2.UP, 3 * FPS)
	_expect(npc.spot().y >= WorldLayout.MARKET.end.y + NpcBody.RADIUS - 0.02,
		"the NPC cannot enter the market wall")
	before = npc.spot()
	await _move_npc(npc, Vector2(0.8, -0.6), FPS)
	_expect(npc.spot().x - before.x > 1.0 and absf(npc.spot().y - before.y) < 0.1,
		"the NPC slides along the market wall")
	npc.queue_free()

	await _place(WorldLayout.VENDOR + Vector2(0, WorldLayout.TALK_RANGE + 0.2), PI)
	_expect(not _game.hud.action_text().begins_with("Conversar"),
		"the vendor is out of dialogue range")
	await _hold(&"move_forward", 1.4)
	gap = _game.player.spot().distance_to(WorldLayout.VENDOR)
	_expect(_game.player.spot().y > WorldLayout.VENDOR.y and gap > 0.63 and gap < 0.8,
		"the vendor stops the player (%.2f m)" % gap)
	_expect(_game.hud.action_text().begins_with("Conversar"), "dialogue still works at contact")


func _move_npc(npc: NpcBody, direction: Vector2, frames: int) -> void:
	for _i: int in frames:
		await physics_frame
		npc.move_on_street(direction * 1.6 / FPS, 1.0 / FPS)


func _test_dialog_and_challenge() -> void:
	print("Dialog and challenge")
	for band: String in GradeBands.ALL:
		_game.menu.band_chosen.emit(band)
		await _place(WorldLayout.VENDOR + Vector2(0, 2.2), PI)
		_expect(_game.hud.action_text().begins_with("Conversar"), "the vendor offers to talk")
		_game.run_action()
		_expect(_game.mode == Game.Mode.DIALOG and _game.dialog.visible, "the dialog opens")
		var taps: int = 0
		while _game.mode == Game.Mode.DIALOG and taps < 10:
			_game.dialog.next()
			taps += 1
		_expect(_game.mode == Game.Mode.CHALLENGE, "the dialog leads to the challenge")
		var session: ChallengeSession = _game.challenge.session
		_expect(session.band == band, "the challenge uses band %s" % band)
		await _frames(2)
		_expect(_game.challenge.option_buttons().size() == 3, "three options on screen")
		var wrong: int = (session.current().correct_index + 1) % 3
		_press_option(wrong)
		_expect(_game.challenge.feedback_text().begins_with("Ainda não"), "a mistake is explained")
		while not session.is_complete():
			_press_option(session.current().correct_index)
			_expect(_game.challenge.feedback_text().begins_with("Muito bem"), "the answer is praised")
			_game.challenge.next()
			await _frames(2)
		_expect(_game.state.challenge_done, "the challenge is recorded")
		_game.challenge.next()
		_expect(_game.mode == Game.Mode.WALKING, "back to the walk")


func _press_option(index: int) -> void:
	var button: Button = _game.challenge.option_buttons()[index]
	button.pressed.emit()


func _test_boundary() -> void:
	print("Chunk boundary")
	await _place(Vector2(27, 12), PI)
	_expect(_game.streamer.ready_chunks() == [0], "south of the boundary: waterfront only")
	var waterfront: MapChunk = _game.streamer.get_chunk(0)
	Input.action_press(&"move_forward")
	var saw_both: bool = false
	var worst_ground: float = 0.0
	for _i: int in 12 * FPS:
		await process_frame
		saw_both = saw_both or _game.streamer.ready_chunks() == [0, 1]
		worst_ground = minf(worst_ground, _game.player.position.y)
	Input.action_release(&"move_forward")
	_expect(_game.player.position.z < WorldLayout.BOUNDARY_Z - WorldLayout.KEEP_MARGIN,
		"walked to z = %.0f" % _game.player.position.z)
	_expect(saw_both, "both chunks are open while crossing")
	_expect(_game.streamer.ready_chunks() == [1], "north of the boundary: inland only")
	_expect(not is_instance_valid(waterfront), "the waterfront was freed")
	_expect(worst_ground > -0.2, "the floor never disappears")
	_expect(_game.streamer.describe() == "Orla: fechado · Centro: aberto", "diagnostics text")
	_expect(_game.crowd.walkers.all(
		func(walker: NpcWalker) -> bool: return walker.position.y < WorldLayout.BOUNDARY_Z
	), "the people came along")
	var bodies: Array[Node] = _game.crowd.get_children()
	var aligned: bool = true
	for i: int in bodies.size():
		var body: NpcBody = bodies[i]
		aligned = aligned and body.spot().is_equal_approx(_game.crowd.walkers[i].position)
	_expect(aligned, "streaming keeps the people and their collision bodies together")
	await _place(Vector2(27, 30), 0.0)
	_expect(_game.streamer.ready_chunks() == [0], "and back again")
	print("       worst building slice: %.1f ms" % (_game.streamer.worst_slice_usec / 1000.0))


func _test_boat() -> void:
	print("Boat")
	await _place(WorldLayout.PIER_SPOT_2D, 0.0)
	_expect(_game.hud.action_text().begins_with("Embarcar"), "the pier offers to embark")
	_game.run_action()
	await _frames(20)
	_expect(_game.state.aboard and _game.player.is_on_floor(), "stands on the deck")
	_expect(absf(_game.player.position.y - WorldLayout.DECK_Y) < 0.1, "at the height of the deck")
	await _hold(&"move_forward", 4.0)
	_expect(WorldLayout.DECK.grow(0.2).has_point(_game.player.spot()), "cannot fall from the deck")
	_game.run_action()
	await _frames(20)
	_expect(not _game.state.aboard and _game.player.position.z < 57.0, "returns to the pier")


func _test_people() -> void:
	print("People and quality")
	var expected: Dictionary[int, int] = {
		QualityPolicy.HIGH: 10, QualityPolicy.MEDIUM: 7, QualityPolicy.LOW: 4
	}
	for choice: int in expected:
		_game.menu.quality_chosen.emit(choice)
		_expect(_game.crowd.active_count() == expected[choice],
			"%s quality has %d people" % [QualityPolicy.LEVELS[choice].label, expected[choice]])
		var colliders: int = 0
		for child: Node in _game.crowd.get_children():
			var body: NpcBody = child
			colliders += 1 if body.collision_layer == NpcBody.CHARACTER_LAYER else 0
		_expect(colliders == expected[choice], "only visible walkers can block the player")
	_game.menu.quality_chosen.emit(QualityPolicy.HIGH)
	var before: Array[Vector2] = []
	for walker: NpcWalker in _game.crowd.walkers:
		before.append(walker.position)
	await _frames(12 * FPS)
	var moved: int = 0
	for i: int in before.size():
		moved += 1 if before[i].distance_to(_game.crowd.walkers[i].position) > 1.0 else 0
	_expect(moved >= 8, "%d of 10 people walked in 12 s" % moved)
	_game.menu.diagnostics_toggled.emit(true)
	await _frames(30)
	_expect(_game.diagnostics.text.contains("Qualidade: Alta (manual)"), "diagnostics show the level")


func _test_reload() -> void:
	print("Save and reload")
	_game.state.expedition.coins = 137
	_game.state.expedition.story.pending_step = "acelino_careiro"
	await _place(Vector2(27, -45), 1.0)
	await _stop_game()
	await _start_game()
	_expect(_game.player.spot().distance_to(Vector2(27, -45)) < 0.2, "the place comes back")
	_expect(_game.streamer.ready_chunks() == [1], "with the right chunk open")
	_expect(_game.state.band == GradeBands.EIGHTH_NINTH, "the band comes back")
	_expect(_game.state.dialog_done and _game.state.challenge_done, "progress comes back")
	_expect(_game.state.adaptive.solved_count == 6, "the adaptive level comes back")
	_expect(_game.policy.choice == QualityPolicy.HIGH, "the quality choice comes back")
	_expect(_game.diagnostics.visible, "diagnostics come back")
	_expect(_game.state.expedition.coins == 137, "v2 expedition comes back")
	_expect(str(_game.state.expedition.story.pending_step) == "acelino_careiro", "v2 pending story comes back")


func _test_reset() -> void:
	print("Reset")
	_game.menu.reset_requested.emit()
	await _until_built()
	_expect(_game.mode == Game.Mode.TITLE, "returns to the title")
	_expect(not FileAccess.file_exists(SAVE_PATH), "the file is gone")
	_expect(not _game.state.challenge_done, "progress is gone")
	_expect(_game.player.spot().distance_to(
		Vector2(WorldLayout.SPAWN.x, WorldLayout.SPAWN.z)) < 0.2, "back to the start")
	_game.queue_free()
	await _frames(3)
