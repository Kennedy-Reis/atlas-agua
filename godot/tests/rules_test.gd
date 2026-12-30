extends SceneTree
## Tests of the plain rules: map layout, people, quality, dialog and save data.
##
##   godot --headless --path godot --script res://tests/rules_test.gd

const BOTH: Array[int] = [WorldLayout.CHUNK_WATERFRONT, WorldLayout.CHUNK_INLAND]
const WALK_SECONDS: float = 240.0
const STEP: float = 1.0 / 20.0

var _checks: int = 0
var _failures: int = 0


func _init() -> void:
	_test_layout()
	_test_walkers()
	_test_blocked_walker()
	_test_minimap()
	_test_chunk_rules()
	_test_quality()
	_test_dialog()
	_test_challenge()
	_test_save()
	_test_pirate()
	ExpeditionSaveTests.run(_expect)
	EconomyRuleTests.run(_expect)
	MissionRuleTests.run(_expect)
	StoryRuleTests.run(_expect)
	GradeMathTests.run(_expect)
	HoldRuleTests.run(_expect)
	FinalLockRuleTests.run(_expect)
	ManausChapterTests.run(_expect)
	RiverTravelTests.run(_expect)
	EncontroChapterTests.run(_expect)
	TouchControlsTests.run(_expect)
	JiminRuleTests.run(_expect)
	_test_font()
	print("Rules: %d checks passed, %d failed" % [_checks - _failures, _failures])
	quit(1 if _failures > 0 else 0)


func _expect(condition: bool, label: String) -> void:
	_checks += 1
	if not condition:
		_failures += 1
		printerr("::error::FAIL ", label)


func _test_layout() -> void:
	for spot: Vector3 in [WorldLayout.SPAWN, WorldLayout.PIER_SPOT]:
		_expect(WorldLayout.is_walkable(Vector2(spot.x, spot.z)), "%s is walkable" % spot)
	_expect(not WorldLayout.is_walkable(WorldLayout.MARKET.get_center()), "the market is solid")
	_expect(not WorldLayout.is_walkable(Vector2(0, 45)), "the river is not walkable")
	_expect(WorldLayout.is_walkable(Vector2(27, 45)), "the gangway is walkable")
	_expect(not WorldLayout.is_walkable(Vector2(NAN, 0)), "NAN is not walkable")
	for street: Vector2i in WorldLayout.STREETS:
		var from: Vector2 = WorldLayout.WAYPOINTS[street.x]
		var to: Vector2 = WorldLayout.WAYPOINTS[street.y]
		var is_clear: bool = true
		for i: int in 101:
			is_clear = is_clear and WorldLayout.is_walkable(from.lerp(to, i / 100.0), 1.0)
		_expect(is_clear, "street %s is clear of solids" % street)
	var graph: StreetGraph = StreetGraph.new()
	for node: int in graph.size():
		_expect(not graph.route(0, node, BOTH).is_empty(), "waypoint %d is reachable" % node)
	for chunk: int in BOTH:
		var nodes: Array[int] = graph.open_nodes([chunk])
		for node: int in nodes:
			_expect(
				not graph.route(nodes[0], node, [chunk]).is_empty(),
				"waypoint %d is reachable inside its chunk" % node
			)


func _test_walkers() -> void:
	var graph: StreetGraph = StreetGraph.new()
	var walkers: Array[NpcWalker] = []
	for i: int in NpcCrowd.MAX_COUNT:
		walkers.append(NpcWalker.new(graph, 100 + i, i, [WorldLayout.CHUNK_WATERFRONT]))
	var travelled: PackedFloat32Array = []
	travelled.resize(walkers.size())
	var inside_solid: int = 0
	var longest_jump: float = 0.0
	for tick: int in roundi(WALK_SECONDS / STEP):
		var places: Array[Vector2] = []
		for walker: NpcWalker in walkers:
			places.append(walker.position)
		for i: int in walkers.size():
			var before: Vector2 = walkers[i].position
			walkers[i].step(STEP, places)
			var moved: float = before.distance_to(walkers[i].position)
			travelled[i] += moved
			longest_jump = maxf(longest_jump, moved)
			if tick % 5 == 0 and not WorldLayout.is_walkable(walkers[i].position, 0.15):
				inside_solid += 1
	var rests: int = 0
	for i: int in walkers.size():
		rests += walkers[i].rests
		_expect(travelled[i] > 40.0, "person %d walked %.0f m" % [i, travelled[i]])
		_expect(walkers[i].position.y > WorldLayout.BOUNDARY_Z, "person %d stayed in its chunk" % i)
	_expect(inside_solid == 0, "nobody enters a solid (%d times)" % inside_solid)
	_expect(rests >= walkers.size(), "people rest at stalls and landmarks (%d rests)" % rests)
	_expect(longest_jump < 0.2, "nobody jumps (%.2f m)" % longest_jump)

	# Closing a chunk: whoever is on it must be placed again, the others stay.
	var visitor: NpcWalker = NpcWalker.new(graph, 7, 20, BOTH)
	_expect(
		not visitor.set_open_chunks([WorldLayout.CHUNK_WATERFRONT]), "a closed chunk has nobody"
	)
	var local: NpcWalker = NpcWalker.new(graph, 7, 1, BOTH)
	_expect(local.set_open_chunks([WorldLayout.CHUNK_WATERFRONT]), "people nearby stay")


func _test_blocked_walker() -> void:
	var graph: StreetGraph = StreetGraph.new()
	var walker: NpcWalker = NpcWalker.new(graph, 100, 1, BOTH)
	var start: Vector2 = walker.position
	for _tick: int in roundi(20.0 / STEP):
		walker.step(STEP, [], func(_motion: Vector2, _delta: float) -> Vector2: return start)
	_expect(walker.position == start and walker.rests == 0,
		"a blocked walker stays in place without reaching invisible stops")
	for _tick: int in roundi(5.0 / STEP):
		walker.step(STEP, [])
	_expect(walker.position.distance_to(start) > 3.0, "the walker resumes when the path is clear")


func _test_minimap() -> void:
	var center: Vector2 = Minimap.PLOT.get_center()
	var player: Vector2 = Vector2(27, -30)
	_expect(Minimap.project(player, player) == center, "the player is centred")
	_expect(Minimap.project(player + Vector2(10, -20), player)
		== center + Vector2(10, -20) * Minimap.METRE_SCALE, "east is right and north is up")
	_expect(Minimap.direction(PI).is_equal_approx(Vector2.UP), "north-facing arrow points up")
	_expect(Minimap.direction(PI / 2.0).is_equal_approx(Vector2.RIGHT),
		"east-facing arrow points right")
	var landmarks: Dictionary[String, Vector2] = Minimap.landmarks
	_expect(landmarks.keys() == ["Porto", "Mercado", "Teatro", "Feira"], "four landmark labels")
	_expect(WorldLayout.PONTOON.has_point(landmarks["Porto"]), "port marker is on the pier")
	_expect(WorldLayout.MARKET.has_point(landmarks["Mercado"]), "market marker is in the market")
	_expect(WorldLayout.THEATRE.has_point(landmarks["Teatro"]), "theatre marker is in the theatre")
	_expect(WorldLayout.STALLS[0].merge(WorldLayout.STALLS[3]).has_point(landmarks["Feira"]),
		"fair marker is among the stalls")
	for name: String in landmarks:
		var spot: Vector2 = landmarks[name]
		var raw: Vector2 = Minimap.project(spot, player)
		var marker: Vector2 = Minimap.marker_position(spot, player)
		_expect(Minimap.PLOT.grow(-Minimap.PIN_RADIUS).has_point(marker),
			"%s stays on the map" % name)
		_expect((raw - center).normalized().is_equal_approx((marker - center).normalized()),
			"%s keeps its bearing at the rim" % name)
	var market: Vector2 = landmarks["Mercado"]
	var nearby: Vector2 = market + Vector2(4, 10)
	_expect(Minimap.marker_position(market, nearby) == Minimap.project(market, nearby),
		"a nearby landmark is drawn at its map coordinates")


func _test_chunk_rules() -> void:
	var a: int = WorldLayout.CHUNK_WATERFRONT
	var b: int = WorldLayout.CHUNK_INLAND
	_expect(WorldLayout.wants_chunk(a, 30, false), "the waterfront opens at the pier")
	_expect(not WorldLayout.wants_chunk(b, 30, true), "inland closes at the pier")
	_expect(not WorldLayout.wants_chunk(a, -60, true), "the waterfront closes at the theatre")
	for id: int in BOTH:
		_expect(WorldLayout.wants_chunk(id, WorldLayout.BOUNDARY_Z, false), "both open on the line")
	var between: float = (
		WorldLayout.BOUNDARY_Z + (WorldLayout.LOAD_MARGIN + WorldLayout.KEEP_MARGIN) / 2.0
	)
	_expect(not WorldLayout.wants_chunk(b, between, false), "hysteresis: does not open yet")
	_expect(WorldLayout.wants_chunk(b, between, true), "hysteresis: does not close yet")


func _feed(policy: QualityPolicy, frame_ms: float, seconds: float) -> int:
	var changes: int = 0
	for _i: int in roundi(seconds * 1000.0 / frame_ms):
		changes += 1 if policy.add_frame(frame_ms / 1000.0) else 0
	return changes


func _test_quality() -> void:
	var policy: QualityPolicy = QualityPolicy.new()
	_feed(policy, 40.0, 10.0)
	_expect(policy.level == QualityPolicy.LOW, "slow frames go down to low")
	_feed(policy, 16.6, 10.2)
	_expect(policy.level == QualityPolicy.MEDIUM, "fast frames go up one level")
	_feed(policy, 40.0, 1.7)
	_expect(policy.level == QualityPolicy.LOW, "the level that failed is abandoned")
	_expect(_feed(policy, 16.6, 60.0) == 0, "and is not tried again")
	policy.choose(QualityPolicy.HIGH)
	_expect(_feed(policy, 60.0, 20.0) == 0, "a manual choice never changes by itself")
	policy = QualityPolicy.new()
	_expect(_feed(policy, 400.0, 20.0) == 0, "frames of a hidden tab do not count")
	_expect(_feed(policy, 21.0, 20.0) == 0, "frames between the limits change nothing")
	var people: Array[int] = []
	for level: QualityPolicy.Level in QualityPolicy.LEVELS:
		people.append(level.npc_count)
		_expect(level.shadows == (level == QualityPolicy.LEVELS[QualityPolicy.HIGH]),
			"dynamic shadows are reserved for high quality in %s" % level.label)
	_expect(people == [4, 7, 10], "each level has its number of people")


func _test_dialog() -> void:
	for challenge_done: bool in [false, true]:
		var flow: DialogFlow = DialogFlow.new(challenge_done)
		var lines: int = 1
		while flow.advance():
			lines += 1
		_expect(lines == flow.lines.size(), "the dialog reads every line")
		_expect(flow.is_offer(), "the dialog ends with the offer")


func _test_challenge() -> void:
	for band: String in GradeBands.ALL:
		var adaptive: AdaptiveState = AdaptiveState.new()
		var session: ChallengeSession = ChallengeSession.new(band, adaptive)
		_expect(not session.advance(), "no advance before the answer")
		var right: int = session.current().correct_index
		_expect(session.answer((right + 1) % 3) == ChallengeSession.Result.WRONG, "wrong answer")
		_expect(session.visible_hints().size() == 1, "a mistake opens a hint")
		_expect(session.answer(right) == ChallengeSession.Result.RIGHT, "right answer")
		_expect(session.answer(right) == ChallengeSession.Result.IGNORED, "counts only once")
		_expect(is_equal_approx(adaptive.streak, 0.5), "with a hint it is worth half a step")
		for _i: int in 2:
			_expect(session.advance(), "goes to the next ring")
			session.answer(session.current().correct_index)
		session.advance()
		_expect(session.is_complete(), "three rings complete the challenge")
		_expect(adaptive.solved_count == 3, "three answers counted")


func _test_save() -> void:
	var state: SaveState = SaveState.new()
	state.position = Vector3(27, 0, -40)
	state.yaw = 1.25
	state.dialog_done = true
	state.challenge_done = true
	state.adaptive.record(true, true)
	state.quality_choice = QualityPolicy.MEDIUM
	state.diagnostics = true
	var store: SaveStore = SaveStore.new("user://rules_test.json")
	_expect(store.write(state) == OK, "writes the save")
	_expect(store.write(state) == OK, "writes over an existing save")
	_expect(store.read().to_dict() == state.to_dict(), "the save comes back the same")
	state.aboard = true
	_expect(store.write(state) == OK, "writes the save aboard")
	_expect(store.read().position == WorldLayout.DECK_SPOT, "aboard comes back on the deck")

	var empty: Dictionary[String, Variant] = SaveState.new().to_dict()
	for damaged: String in ["", "{", "[]", "null", "{\"version\": 99}", "{\"version\": \"x\"}"]:
		var file: FileAccess = FileAccess.open(store.path, FileAccess.WRITE)
		file.store_string(damaged)
		file.close()
		_expect(store.read().to_dict() == empty, "damaged save %s starts over" % damaged)
	print("(The warnings above are expected: they come from the damaged saves.)")
	var inside_wall: Dictionary[String, Variant] = state.to_dict()
	inside_wall["aboard"] = false
	inside_wall["position"] = [-20, 0, 18]
	inside_wall["qualityChoice"] = 42
	var repaired: SaveState = SaveState.from_dict(inside_wall)
	_expect(repaired.position == WorldLayout.SPAWN, "a place inside a wall becomes the start")
	_expect(not repaired.to_dict().has("band"), "save has no school year")
	_expect(repaired.quality_choice == QualityPolicy.HIGH, "an unknown quality is clamped")
	_expect(store.erase() == OK, "erases the save")
	_expect(store.erase() == OK, "erasing twice is fine")
	_expect(store.read().to_dict() == empty, "an erased save starts over")


## The default font must have every character of the questions, such as "−" and "³".
func _test_font() -> void:
	var font: Font = ThemeDB.fallback_font
	var parsed: Variant = JSON.parse_string(
		FileAccess.get_file_as_string("res://tests/golden/math_vectors.json")
	)
	var text: String = JSON.stringify(JsonRead.array(parsed as Dictionary, "questions"))
	var seen: Dictionary[String, bool] = {}
	for character: String in text:
		seen[character] = true
	for character: String in seen:
		if character > " ":
			_expect(font.has_char(character.unicode_at(0)), "the font has %s" % character)

func _test_pirate() -> void:
	var expedition: ExpeditionState = ExpeditionState.new()
	var pirate: PirateRace = PirateRace.new()
	_expect(not pirate.complete_race(expedition), "race waits for Novo Airão lighthouse")
	expedition.story.novo_airao_lit = true
	_expect(pirate.complete_race(expedition) and not pirate.complete_race(expedition), "race rewards once")
	_expect(pirate.complete_escape(expedition) and not pirate.complete_escape(expedition), "escape rewards once")
	_expect(pirate.cycle_style().contains("GAROTÃO"), "custom style cycles to garotão")
	_expect(PirateRace.from_dict(pirate.to_dict()).escape_done, "pirate state survives save")
	_expect(Interactions.available(PirateRace.CUSTOM_SPOT, false, ManausChapter.new()) == Interactions.CUSTOMIZE, "customize at pier")
	_expect(ManauaraCulture.GLOSSARY.size() >= 20 and ManauaraCulture.GLOSSARY.has("tu sacou?"), "manauara glossary explained")
	_expect(ManausChapter.atlas_dialog()[0].contains("Égua"), "Raimunda speaks manauara")
