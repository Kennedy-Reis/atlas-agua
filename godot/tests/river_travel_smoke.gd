class_name RiverTravelSmoke
extends RefCounted
## Uses the regular controls to cross, reload at sea, and return to the pier.


static func run(host: SmokeTest) -> void:
	print("River travel")
	var game: Game = host._game
	await host._place(WorldLayout.PIER_SPOT_2D, 0.0)
	host._expect(game.hud.action_text().begins_with("Embarcar"), "the lit chapter offers departure at the pier")
	host._expect(game.hud.minimap._objective == WorldLayout.BOAT_DOCK, "gold diamond marks the boat")
	host._press_key(KEY_E)
	await host._frames(5)
	var boat: RiverBoat = game.base.boat
	host._expect(game.state.is_sailing() and game.state.river_travel.departed, "boarding enables sailing")
	host._expect(game.hud.minimap._objective == WorldLayout.ARRIVAL, "gold diamond marks the confluence")
	var screen: Rect2 = host.root.get_visible_rect()
	var stick: Vector2 = Vector2(150, screen.size.y - 150)
	var diagonal: Vector2 = Vector2(16, -62)
	host._finger(0, stick, true)
	host._slide(0, stick + diagonal, diagonal)
	await host._frames(38)
	host._finger(0, stick + diagonal, false)
	await host._frames(3)
	host._expect(boat.position.x > WorldLayout.BOAT_DOCK.x and boat.heading < WorldLayout.BOAT_DOCK_YAW,
		"the joystick moves and steers the boat")
	await _turn(host, WorldLayout.BOAT_DOCK_YAW)
	await _sail_to_x(host, 104.0, 18)
	host._expect(boat.position.x >= 104.0 and game.player.position.is_equal_approx(boat.helm_position()),
		"keyboard sails east along the shore with the player at the helm")
	var camera_offset: float = absf(wrapf(
		game.player.camera.yaw - boat.heading - PI, -PI, PI))
	host._expect(camera_offset > 0.35 and camera_offset < 0.8,
		"the sailing camera keeps an elevated rear-quarter view of the hull")
	var coins: float = game.state.expedition.coins
	var respect: float = game.state.expedition.respect
	host._expect(game.hud.action_text().begins_with("Abrir o Atlas"), "the Atlas is reachable while sailing")
	host._press_key(KEY_E)
	host._expect(game.mode == Game.Mode.QUESTION and host._has_label(game.question, "Atlas das Águas"),
		"the Atlas opens the scale problem")
	_answer(host, 0)
	host._expect("trechos de 50 m" in game.question.feedback_text() and not game.state.river_travel.scale_done,
		"a scale mistake explains the proportion and allows a retry")
	_answer(host, 1)
	host._expect(game.state.river_travel.scale_done and game.state.expedition.coins == coins,
		"the correct scale answer is recorded without a premature reward")
	host._press_key(KEY_E)
	host._expect(game.state.is_sailing() and game.hud.action_text().is_empty(),
		"there is no disembark action away from the port")
	await _turn(host, 0.0)
	await host._hold(&"move_forward", 17)
	var bank_stop: Vector2 = boat.spot()
	await host._hold(&"move_forward", 2)
	host._expect(bank_stop.distance_to(boat.spot()) < 1.0 and game.state.is_sailing(),
		"the south bank stops the hull without ending the voyage")
	await _turn(host, PI)
	await host._hold(&"move_forward",
		(boat.position.z - WorldLayout.ARRIVAL.y) / RiverBoat.SPEED + 1.0)
	host._expect(boat.position.z < bank_stop.y - 30.0, "the boat can steer away from the bank")
	await _turn(host, WorldLayout.BOAT_DOCK_YAW)
	await _sail_to_x(host, 280.0, 36)
	var midriver: Vector2 = boat.spot()
	var heading: float = boat.heading
	await host._stop_game()
	await host._start_game()
	game = host._game
	boat = game.base.boat
	host._button(game.title, "Play").pressed.emit()
	await host._until_built()
	host._expect(game.state.is_sailing() and midriver.distance_to(boat.spot()) < 0.1
		and is_equal_approx(heading, boat.heading), "reload resumes the crossing at the saved pose")
	host._expect(game.state.river_travel.scale_done and not game.state.river_travel.arrived
		and game.hud.minimap._objective == WorldLayout.ARRIVAL, "reload keeps the scale answer and outbound objective")
	await _sail_to_x(host, WorldLayout.ARRIVAL.x, 49)
	host._expect(game.state.river_travel.arrived, "sailing east reaches the Encontro das Águas")
	host._expect(host._has_label(game.hud.expedition_strip, "Meça a temperatura dos rios")
		and game.hud.minimap._objective == WorldLayout.ARRIVAL, "the confluence objective leads to measurement")
	host._expect(game.hud.action_text().begins_with("Medir os rios"), "both rivers can be measured at the confluence")
	host._press_key(KEY_E)
	_answer(host, 1)
	host._expect("Subtraia 28 de 29" in game.question.feedback_text() and not game.state.river_travel.measured,
		"the temperature problem explains a wrong answer")
	_choose(host, 0)
	host._expect("mito" in game.question.feedback_text(), "the measured difference puts the myth in context")
	host._button(game.question, "Next").pressed.emit()
	host._expect(host._has_label(game.hud.expedition_strip, "Volte ao Porto Flutuante")
		and game.hud.minimap._objective == WorldLayout.BOAT_DOCK, "the HUD and map guide the return")
	var saved: SaveState = game.store.read()
	host._expect(saved.river_travel.is_complete() and saved.river_travel.reward_paid
		and saved.expedition.coins == coins + RiverTravel.REWARD_COINS
		and saved.expedition.respect == respect + RiverTravel.REWARD_RESPECT,
		"both exercises and the crossing reward are saved")
	host._press_key(KEY_E)
	_answer(host, 0)
	host._expect(game.state.expedition.coins == saved.expedition.coins
		and game.state.expedition.respect == saved.expedition.respect, "measuring again pays nothing")
	var to_port: Vector2 = WorldLayout.BOAT_DOCK - boat.spot()
	await _turn(host, atan2(to_port.x, to_port.y))
	await _sail_to_x(host, WorldLayout.BOAT_DOCK.x + 3.0, 88)
	host._expect(game.hud.action_text().begins_with("Desembarcar"), "the pier offers disembarkation on return")
	host._press_key(KEY_E)
	await host._frames(10)
	host._expect(not game.state.aboard and game.player.is_on_floor()
		and game.player.spot().distance_to(WorldLayout.PIER_SPOT_2D) < 0.2,
		"disembarking restores walking on the pier")
	host._expect(boat.spot().is_equal_approx(WorldLayout.BOAT_DOCK)
		and game.store.read().river_travel.is_complete(), "the boat is moored and crossing progress survives")
	host._expect(host._has_label(game.hud.expedition_strip, "Próxima etapa: farol do Encontro")
		and not game.hud.minimap._has_objective and not game.state.expedition.story.encontro_lit,
		"disembarking shows the next chapter step")
	await _check_legacy_slot(host)


static func _answer(host: SmokeTest, index: int) -> void:
	_choose(host, index)
	var panel: ChapterQuestionPanel = host._game.question
	var next: Button = host._button(panel, "Next")
	if host._game.mode == Game.Mode.QUESTION and not next.disabled:
		next.pressed.emit()


static func _choose(host: SmokeTest, index: int) -> void:
	if host._game.mode == Game.Mode.QUESTION:
		(host._game.question.option_buttons()[index] as Button).pressed.emit()


static func _check_legacy_slot(host: SmokeTest) -> void:
	var game: Game = host._game
	var old_state: SaveState = SaveState.new()
	old_state.expedition.story.manaus_lit = true
	old_state.expedition.collected_page_ids.append("manaus_page")
	var old_data: Dictionary = old_state.to_dict()
	old_data.erase("riverTravel")
	var old_file: FileAccess = FileAccess.open(game.store.slot_path(2), FileAccess.WRITE)
	old_file.store_string(JSON.stringify({"state": old_data, "updatedAt": 0}))
	old_file.close()
	await host._stop_game()
	await host._start_game()
	game = host._game
	game.title.play_requested.emit(2)
	await host._until_built()
	host._expect(game.state.expedition.collected_page_ids == ["manaus_page"]
		and not game.state.river_travel.departed
		and host._has_label(game.hud.expedition_strip, "Embarque no Porto Flutuante"),
		"an already-lit pre-slice slot keeps its page and gains the departure objective")
	await host._stop_game()
	await host._start_game()
	game = host._game
	game.title.play_requested.emit(1)
	await host._until_built()
	host._expect(game.state.river_travel.is_complete() and game.state.river_travel.reward_paid,
		"switching slots preserves the completed crossing and its reward flag")


static func _turn(host: SmokeTest, heading: float) -> void:
	var difference: float = wrapf(heading - host._game.base.boat.heading, -PI, PI)
	var action: StringName = &"move_left" if difference > 0.0 else &"move_right"
	await host._hold(action, absf(difference) / RiverBoat.TURN_RATE)


static func _sail_to_x(host: SmokeTest, x: float, max_seconds: int) -> void:
	var boat: RiverBoat = host._game.base.boat
	var direction: float = signf(x - boat.position.x)
	Input.action_press(&"move_forward")
	for _step: int in max_seconds * 4:
		if (x - boat.position.x) * direction <= 0.0:
			break
		await host._frames(roundi(SmokeTest.FPS * 0.25))
	Input.action_release(&"move_forward")
	await host._frames(SmokeTest.FPS * 3)
