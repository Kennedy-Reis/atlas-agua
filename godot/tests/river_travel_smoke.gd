class_name RiverTravelSmoke
extends RefCounted
## Uses the regular controls to cross, reload at sea, and return to the pier.


static func run(host: SmokeTest) -> void:
	print("River travel")
	var game: Game = host._game
	var radio_button: TouchButton = host._button(game.hud, "BoatRadio") as TouchButton
	host._expect(not radio_button.visible and game.radio.station == RadioLoops.Station.OFF,
		"the radio starts off and its control is hidden on land")
	await host._place(WorldLayout.PIER_SPOT_2D, 0.0)
	host._expect(game.hud.action_text().begins_with("Embarcar"), "the lit chapter offers departure at the pier")
	GuidanceSmoke.check(host, "Embarque no Porto Flutuante",
		["prancha de embarque", "em Manaus", "Embarcar para assumir o leme"],
		"Porto Flutuante", WorldLayout.PIER_SPOT_2D)
	host._press_key(KEY_E)
	await host._frames(5)
	var boat: RiverBoat = game.base.boat
	host._expect(game.state.is_sailing() and game.state.river_travel.departed, "boarding enables sailing")
	GuidanceSmoke.check(host, "Navegue até o Encontro das Águas",
		["a leste do Porto Flutuante", "Aproxime o barco", "o Negro e o Solimões se encontram"],
		"Encontro das Águas", WorldLayout.ARRIVAL)
	var outbound_distance: int = game.hud.expedition_strip._last_distance
	var passengers: BoatPassengers = boat.passengers
	var lookout: Figure = passengers.get_node("BowLookout0")
	var walker: Figure = passengers.get_node("DeckWalker0")
	var swing: Node3D = passengers.get_node("SwingingHammock0")
	var sleeping: Figure = swing.get_node("RestingPassenger")
	var bow_before: Vector3 = lookout.global_position
	var walker_before: float = walker.position.x
	var swing_before: float = swing.rotation.x
	var hull_name: bool = false
	for label: Label3D in boat.find_children("*", "Label3D", true, false):
		hull_name = hull_name or label.text == "COMANDANTE KENNEDY"
	host._expect(hull_name and sleeping != null
		and passengers.has_node("BowLookout1") and passengers.has_node("DeckWalker1")
		and passengers.has_node("SwingingHammock1/RestingPassenger"),
		"the named boat carries two resting, two walking and two bow passengers")
	await _check_radio(host, radio_button)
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
	host._expect(not lookout.global_position.is_equal_approx(bow_before)
		and not is_equal_approx(walker_before, walker.position.x)
		and not is_equal_approx(swing_before, swing.rotation.x),
		"the passengers ride with the hull while walkers and hammocks animate")
	await _turn(host, WorldLayout.BOAT_DOCK_YAW)
	await _sail_to_x(host, 104.0, 18)
	host._expect(boat.position.x >= 104.0 and game.player.position.is_equal_approx(boat.helm_position()),
		"keyboard sails east along the shore with the player at the helm")
	host._expect(game.hud.expedition_strip._last_distance < outbound_distance
		and game.hud.minimap._objective_bearing.x > 0.0, "sailing east updates the distance and edge arrow")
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
	host._expect(game.state.river_travel.scale_done and game.state.expedition.coins == coins
		and "7,2 km" in game.question.feedback_text(),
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
	host._expect(game.radio.station == RadioLoops.Station.OFF and game.radio.stream == null,
		"a fresh game session reloads with the radio off")
	host._expect(game.state.is_sailing() and midriver.distance_to(boat.spot()) < 0.1
		and is_equal_approx(heading, boat.heading), "reload resumes the crossing at the saved pose")
	host._expect(game.state.river_travel.scale_done and not game.state.river_travel.arrived
		and game.hud.minimap._objective == WorldLayout.ARRIVAL, "reload keeps the scale answer and outbound objective")
	await _sail_to_x(host, WorldLayout.ARRIVAL.x, 49)
	host._expect(game.state.river_travel.arrived, "sailing east reaches the Encontro das Águas")
	# Also check the arrival guidance for players who have yet to open the Atlas.
	game.state.river_travel.scale_done = false
	game._update_action()
	GuidanceSmoke.check(host, "Resolva a escala no Atlas",
		["junto à faixa das duas águas", "Abrir o Atlas", "converter a distância"],
		"Encontro das Águas", WorldLayout.ARRIVAL)
	game.state.river_travel.scale_done = true
	game._update_action()
	GuidanceSmoke.check(host, "Meça a temperatura dos rios",
		["onde o Negro encontra o Solimões", "Medir os rios", "termômetro"],
		"Encontro das Águas", WorldLayout.ARRIVAL)
	host._expect(game.hud.action_text().begins_with("Medir os rios"), "both rivers can be measured at the confluence")
	host._press_key(KEY_E)
	_answer(host, 1)
	host._expect("Subtraia 28 de 29" in game.question.feedback_text() and not game.state.river_travel.measured,
		"the temperature problem explains a wrong answer")
	_choose(host, 0)
	host._expect("mito" in game.question.feedback_text(), "the measured difference puts the myth in context")
	host._button(game.question, "Next").pressed.emit()
	GuidanceSmoke.check(host, "Ouça a Cobra Grande",
		["no Encontro das Águas", "perto das boias", "Ouvir a Cobra Grande"],
		"Cobra Grande", EncontroChapter.GUARDIAN_SPOT)
	var saved: SaveState = game.store.read()
	host._expect(saved.river_travel.is_complete() and saved.river_travel.reward_paid
		and saved.expedition.coins == coins + RiverTravel.REWARD_COINS
		and saved.expedition.respect == respect + RiverTravel.REWARD_RESPECT,
		"both exercises and the crossing reward are saved")
	await _check_guardian(host)
	game = host._game
	boat = game.base.boat
	host._press_key(KEY_E)
	_answer(host, 0)
	host._expect(game.state.expedition.coins == saved.expedition.coins + EncontroChapter.REWARD_COINS
		and game.state.expedition.respect == saved.expedition.respect + EncontroChapter.REWARD_RESPECT,
		"measuring temperature again pays neither reward again")
	await _check_careiro_route(host)
	game = host._game
	boat = game.base.boat
	var to_port: Vector2 = WorldLayout.BOAT_DOCK - boat.spot()
	await _turn(host, atan2(to_port.x, to_port.y))
	await _sail_to_x(host, WorldLayout.BOAT_DOCK.x + 3.0, 112)
	host._expect(game.hud.action_text().begins_with("Desembarcar"), "the pier offers disembarkation on return")
	GuidanceSmoke.check(host, "Desembarque em Manaus",
		["cais do Porto Flutuante", "escolha Desembarcar"], "Porto Flutuante", WorldLayout.BOAT_DOCK)
	host._press_key(KEY_E)
	await host._frames(10)
	host._expect(not game.state.aboard and game.player.is_on_floor()
		and game.player.spot().distance_to(WorldLayout.PIER_SPOT_2D) < 0.2,
		"disembarking restores walking on the pier")
	host._expect(boat.spot().is_equal_approx(WorldLayout.BOAT_DOCK)
		and game.store.read().river_travel.is_complete(), "the boat is moored and crossing progress survives")
	GuidanceSmoke.check(host, "Explore a orla de Manaus",
		["abastecimento planejado em Careiro", "explore a pé a orla de Manaus"], "Orla de Manaus")
	host._expect(game.state.expedition.story.encontro_lit, "returning to Manaus keeps the second lighthouse lit")
	await _check_legacy_slot(host)


static func _check_guardian(host: SmokeTest) -> void:
	var game: Game = host._game
	var coins: float = game.state.expedition.coins
	var respect: float = game.state.expedition.respect
	host._expect(game.hud.action_text().begins_with("Ouvir a Cobra Grande"), "the guardian offers a conversation")
	host._expect(not game.base.encontro.is_lit(), "the confluence beacon stays dark before the survey")
	host._press_key(KEY_E)
	host._expect(game.mode == Game.Mode.DIALOG and host._has_label(game.dialog, "Cobra Grande"),
		"the guardian speaks from the confluence")
	host._press_key(KEY_ESCAPE)
	host._expect(not game.state.encontro.heard_guardian and game.mode == Game.Mode.WALKING,
		"leaving the encounter early still allows the whole conversation")
	host._press_key(KEY_E)
	for _line: int in EncontroChapter.guardian_dialog().size():
		host._press_key(KEY_E)
	host._expect(game.mode == Game.Mode.QUESTION and game.store.read().encontro.heard_guardian,
		"accepting the survey saves the guardian checkpoint")
	_choose(host, 0)
	host._expect("um quinto" in game.question.feedback_text() and not game.state.encontro.survey_done
		and game.state.expedition.coins == coins and game.state.expedition.respect == respect,
		"a survey mistake explains the conversion without a penalty")
	await _reload_first_slot(host)
	game = host._game
	host._expect(game.hud.action_text().begins_with("Medir entre as boias")
		and game.hud.minimap._objective == EncontroChapter.SURVEY_SPOT, "reload resumes the survey at the confluence")
	GuidanceSmoke.check(host, "Meça entre as boias",
		["boias do Negro e do Solimões", "Medir entre as boias", "escala do Atlas"],
		"Boias dos dois rios", EncontroChapter.SURVEY_SPOT)
	host._press_key(KEY_E)
	_answer(host, 1)
	host._expect(game.store.read().encontro.survey_done and not game.state.expedition.story.encontro_lit,
		"the survey saves before the lighthouse is lit")
	await _reload_first_slot(host)
	game = host._game
	host._expect(game.hud.action_text().begins_with("Acender o farol"), "reload resumes at the lighthouse action")
	GuidanceSmoke.check(host, "Acenda o Farol do Encontro",
		["a bordo junto às boias", "Acender o farol", "na margem"],
		"Farol do Encontro", EncontroChapter.SURVEY_SPOT)
	host._press_key(KEY_E)
	var saved: SaveState = game.store.read()
	host._expect(saved.expedition.story.encontro_lit and saved.expedition.story.lit_count() == 2
		and saved.expedition.coins == coins + EncontroChapter.REWARD_COINS
		and saved.expedition.respect == respect + EncontroChapter.REWARD_RESPECT,
		"lighting the second lighthouse saves one chapter reward")
	host._expect(game.base.encontro.is_lit(), "the confluence beacon lights immediately")
	GuidanceSmoke.check(host, "Navegue até Careiro da Várzea",
		["a leste do Encontro das Águas", "atracadouro de madeira", "palafitas"],
		"Careiro da Várzea", WorldLayout.CAREIRO_DOCK)


static func _check_radio(host: SmokeTest, button: TouchButton) -> void:
	var game: Game = host._game
	host._expect(button.is_visible_in_tree() and button.size.x >= UiKit.TOUCH_HEIGHT
		and button.size.y >= UiKit.TOUCH_HEIGHT and "Desligado" in button.accessibility_name,
		"the radio has an 80-unit touch target and a Portuguese name when off")
	var original_size: Vector2i = host.root.size
	host.root.size = Game.PORTRAIT_BASE
	await host._frames(8)
	var rect: Rect2 = button.get_global_rect()
	host._expect(host.root.get_visible_rect().encloses(rect)
		and not rect.intersects(game.hud.expedition_strip.get_global_rect())
		and not rect.intersects(game.hud.minimap.get_global_rect())
		and not rect.intersects(game.hud._pause.get_global_rect()),
		"the radio clears the expedition strip, pause button and minimap in portrait")
	host.root.size = original_size
	await host._frames(8)
	host._expect(is_equal_approx(game.radio.volume_db, -21.0), "the radio plays at -21 dB")
	host._expect(RadioLoops.file_name(RadioLoops.Station.OFF).is_empty()
		and RadioLoops.file_name(RadioLoops.Station.PISEIRO) == "piseiro.ogg.b64"
		and RadioLoops.file_name(RadioLoops.Station.SERTANEJO) == "sertanejo.ogg.b64"
		and RadioLoops.file_name(RadioLoops.Station.BOI_BUMBA) == "boi_bumba.ogg.b64",
		"the station file names match the published tracks and off has no file")
	var clip_hashes: Array[String] = []
	var first_stream: AudioStream
	for station: String in ["Piseiro", "Sertanejo", "Boi-bumbá"]:
		var center: Vector2 = button.get_global_rect().get_center()
		host._finger(1, center, true)
		host._finger(1, center, false)
		var stream: AudioStreamOggVorbis = game.radio.stream as AudioStreamOggVorbis
		host._expect(game.radio.station_name() == station and station in button.tooltip_text
			and station in button.accessibility_name and stream != null and game.radio.playing,
			"touch selects the %s station and starts playback" % station)
		if stream != null:
			if first_stream == null:
				first_stream = stream
			var file: String = RadioLoops.EMBEDDED_DIR + RadioLoops.file_name(game.radio.station)
			clip_hashes.append(FileAccess.get_sha256(file))
			var encoded_size: int = FileAccess.get_size(file)
			host._expect(stream.loop and stream.get_length() > 60.0 and encoded_size > 1000000,
				"%s plays a full recorded track on loop" % station)
	host._expect(clip_hashes.size() == 3 and clip_hashes[0] != clip_hashes[1]
		and clip_hashes[1] != clip_hashes[2] and clip_hashes[2] != clip_hashes[0],
		"the three stations play distinct recorded tracks")
	host._press_key(KEY_ESCAPE)
	host._expect(not button.is_visible_in_tree() and game.radio.stream_paused, "pausing suspends the boat radio")
	host._press_key(KEY_ESCAPE)
	host._expect(not game.radio.stream_paused, "resuming unpauses the selected station")
	game.radio.notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
	host._expect(game.radio.stream_paused, "losing focus pauses the selected station")
	game.radio.notification(Node.NOTIFICATION_APPLICATION_FOCUS_IN)
	host._expect(not game.radio.stream_paused, "regaining focus resumes the selected station")
	button.activated.emit()
	host._expect(game.radio.station == RadioLoops.Station.OFF and not game.radio.playing
		and game.radio.stream == null, "cycling past boi-bumbá switches the radio off")
	button.activated.emit()
	host._expect(first_stream != null and game.radio.stream == first_stream,
		"revisiting a station reuses its decoded stream")
	for step: int in range(3):
		button.activated.emit()
	_check_radio_downloads(host, button)
	game.hud.clear_notice()


static func _check_radio_downloads(host: SmokeTest, button: TouchButton) -> void:
	var game: Game = host._game
	var radio: BoatRadio = game.radio
	var file: String = RadioLoops.EMBEDDED_DIR + RadioLoops.file_name(RadioLoops.Station.PISEIRO)
	var encoded: String = FileAccess.get_file_as_string(file)
	# Feed a completed response directly to keep the smoke test offline.
	for response_code: int in [404, 200]:
		var request: HTTPRequest = _stage_radio_download(radio)
		var body: String = encoded if response_code == 404 else "bm90IE9nZw=="
		radio._on_download_completed(
			HTTPRequest.RESULT_SUCCESS, response_code, PackedStringArray(), body.to_ascii_buffer(),
			request
		)
		host._expect(radio.station == RadioLoops.Station.OFF and not radio.is_loading()
			and radio.stream == null and "Desligado" in button.accessibility_name
			and host._has_label(game.hud, "Rádio indisponível agora."),
			"a non-200 or undecodable response (%d) turns the radio off and shows a notice" % response_code)
	var pending: HTTPRequest = _stage_radio_download(radio)
	host._expect("carregando Piseiro" in button.accessibility_name
		and host._has_label(game.hud, "Carregando rádio: Piseiro…"),
		"the pending station announces that it is loading")
	host._press_key(KEY_ESCAPE)
	radio._on_download_completed(
		HTTPRequest.RESULT_SUCCESS, 200, PackedStringArray(), encoded.to_ascii_buffer(), pending
	)
	host._expect(not radio.is_loading() and radio.stream != null and not radio.playing,
		"a download can finish while paused without starting playback")
	host._press_key(KEY_ESCAPE)
	host._expect(radio.playing and host._has_label(game.hud, "Rádio: Piseiro")
		and "carregando" not in button.accessibility_name,
		"resuming starts the downloaded station and clears its loading message")
	for step: int in range(3):
		button.activated.emit()


static func _stage_radio_download(radio: BoatRadio) -> HTTPRequest:
	var request: HTTPRequest = HTTPRequest.new()
	radio.add_child(request)
	radio._request = request
	radio.station = RadioLoops.Station.PISEIRO
	radio.selection_changed.emit()
	return request


static func _check_careiro_route(host: SmokeTest) -> void:
	await _turn(host, WorldLayout.BOAT_DOCK_YAW)
	await _sail_to_x(host, 608.0, 20)
	var game: Game = host._game
	var before: Vector2 = game.base.boat.spot()
	var heading: float = game.base.boat.heading
	host._expect(before.x > WorldLayout.ARRIVAL.x + 38.0 and not game.state.careiro.arrived,
		"steering continues beyond the old river limit after the lighthouse")
	await _reload_first_slot(host)
	game = host._game
	host._expect(game.state.is_sailing() and before.distance_to(game.base.boat.spot()) < 0.1
		and is_equal_approx(heading, game.base.boat.heading)
		and game.hud.minimap._objective == WorldLayout.CAREIRO_DOCK,
		"reload keeps the Careiro crossing pose and objective")
	var to_dock: Vector2 = WorldLayout.CAREIRO_DOCK - game.base.boat.spot()
	await _turn(host, atan2(to_dock.x, to_dock.y))
	await _sail_to_x(host, WorldLayout.CAREIRO_DOCK.x, 13)
	host._expect(game.store.read().careiro.arrived
		and game.hud.action_text().begins_with("Desembarcar")
		and host._has_label(game.hud, CareiroChapter.ARRIVAL_TEXT),
		"the approach saves arrival, explains the location, and offers disembarkation")
	GuidanceSmoke.check(host, "Desembarque em Careiro",
		["atracadouro de Careiro da Várzea", "junto às palafitas", "escolha Desembarcar"],
		"Atracadouro de Careiro", WorldLayout.CAREIRO_DOCK)
	host._press_key(KEY_E)
	await host._frames(10)
	host._expect(not game.state.aboard and game.player.is_on_floor()
		and game.player.spot().is_equal_approx(WorldLayout.CAREIRO_LANDING)
		and game.hud.minimap._objective == WorldLayout.CAREIRO_FAIR,
		"the landing is walkable and the map guides the player to the feira")
	await _reload_first_slot(host)
	game = host._game
	host._expect(game.state.careiro.arrived and game.hud.action_text().begins_with("Embarcar")
		and game.base.boat.spot().is_equal_approx(WorldLayout.CAREIRO_DOCK),
		"reloading on the landing restores the moored boat")
	await _check_careiro_fair(host)
	game = host._game
	host._press_key(KEY_E)
	host._expect(game.state.is_sailing() and game.base.boat.spot().is_equal_approx(WorldLayout.CAREIRO_DOCK),
		"boarding from Careiro resumes steering at the local berth")
	GuidanceSmoke.check(host, "Volte ao Porto Flutuante",
		["a oeste de Careiro", "Encontro das Águas", "Porto Flutuante em Manaus"],
		"Porto Flutuante", WorldLayout.BOAT_DOCK)


static func _check_careiro_fair(host: SmokeTest) -> void:
	var game: Game = host._game
	var coins: float = game.state.expedition.coins
	var respect: float = game.state.expedition.respect
	GuidanceSmoke.check(host, "Planeje o abastecimento na feira",
		["pela passarela", "barracas da Feira de Careiro", "Planejar o abastecimento"],
		"Feira de Careiro", WorldLayout.CAREIRO_FAIR)
	var walked_distance: int = game.hud.expedition_strip._last_distance
	await host._hold(&"move_forward", 4.3)
	await host._frames(15)
	host._expect(game.hud.expedition_strip._last_distance < walked_distance,
		"walking the passarela updates distance to the feira")
	host._expect(game.player.is_on_floor() and game.hud.action_text().begins_with("Planejar o abastecimento"),
		"walking the boardwalk reaches the supply stall")
	host._press_key(KEY_E)
	host._expect(game.mode == Game.Mode.QUESTION and host._has_label(game.question, "Feira de Careiro"),
		"the feira opens the supply-run problem")
	_answer(host, 0)
	host._expect("subtraia 3 − 1" in game.question.feedback_text() and game.mode == Game.Mode.QUESTION
		and not game.state.careiro.fair_done and game.state.expedition.coins == coins,
		"a wrong answer explains relative velocity and allows a retry without penalty")
	_answer(host, 1)
	var saved: SaveState = game.store.read()
	host._expect(saved.careiro.fair_done and saved.expedition.coins == coins + CareiroChapter.REWARD_COINS
		and saved.expedition.respect == respect + CareiroChapter.REWARD_RESPECT
		and saved.expedition.story.lit_count() == 2 and not saved.expedition.story.careiro_lit,
		"the feira saves its reward without lighting a third lighthouse")
	await _reload_first_slot(host)
	game = host._game
	GuidanceSmoke.check(host, "Reembarque em Careiro",
		["Volte pela passarela", "atracadouro de Careiro", "Embarcar para retornar a Manaus"],
		"Atracadouro de Careiro", WorldLayout.CAREIRO_LANDING)
	host._press_key(KEY_E)
	host._expect(game.state.careiro.fair_done and game.player.spot().distance_to(WorldLayout.CAREIRO_FAIR) < 3.0
		and game.state.expedition.coins == saved.expedition.coins
		and game.state.expedition.respect == saved.expedition.respect and game.mode == Game.Mode.WALKING
		and host._has_label(game.hud.expedition_strip, "Reembarque em Careiro"),
		"reload keeps the feira pose and milestone, and interacting again cannot pay again")
	await host._hold(&"move_back", 4.2)
	await host._frames(15)


static func _reload_first_slot(host: SmokeTest) -> void:
	await host._stop_game()
	await host._start_game()
	host._game.title.play_requested.emit(1)
	await host._until_built()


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
	old_data.erase("encontroChapter")
	old_data.erase("careiroChapter")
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
		and not game.state.encontro.heard_guardian and not game.state.encontro.survey_done
		and not game.state.careiro.arrived and not game.state.careiro.fair_done and not game.base.boat.careiro_open
		and host._has_label(game.hud.expedition_strip, "Embarque no Porto Flutuante"),
		"a pre-crossing second slot keeps its page and starts its own chapter")
	game.state.expedition.story.encontro_lit = true
	game._update_action()
	GuidanceSmoke.check(host, "Embarque rumo a Careiro",
		["prancha de embarque", "Porto Flutuante, em Manaus", "Embarcar para partir rumo a Careiro"],
		"Porto Flutuante", WorldLayout.PIER_SPOT_2D)
	game.state.expedition.story.encontro_lit = false
	await _reload_first_slot(host)
	game = host._game
	host._expect(game.state.river_travel.is_complete() and game.state.river_travel.reward_paid
		and game.state.encontro.survey_done and game.state.expedition.story.encontro_lit and game.base.encontro.is_lit()
		and game.state.careiro.arrived and game.state.careiro.fair_done and game.base.boat.careiro_open,
		"switching slots preserves the completed crossing, lit lighthouse and feira milestone")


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
