extends SceneTree
## Checks the GDScript rules against the vectors written by TypeScript.
##
##   godot --headless --path godot --script res://tests/golden_test.gd

const VECTORS: String = "res://tests/golden/math_vectors.json"
const TWO_POW_32: float = 4294967296.0

var _checks: int = 0
var _failures: int = 0


## Hands out a recorded sequence of draws.
class Replay:
	extends RefCounted

	var draws: Array
	var used: int = 0

	func next() -> float:
		if used >= draws.size():
			used += 1
			return 0.0
		var draw: float = draws[used]
		used += 1
		return draw / TWO_POW_32


func _init() -> void:
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(VECTORS))
	if not parsed is Dictionary:
		push_error("Cannot read %s" % VECTORS)
		quit(1)
		return
	var vectors: Dictionary = parsed
	var bands: Dictionary[String, int] = {}
	for entry: Dictionary in JsonRead.array(vectors, "questions"):
		_check_questions(entry)
		var band: String = JsonRead.text(entry, "band", "")
		bands[band] = bands.get(band, 0) + 1
	for entry: Dictionary in JsonRead.array(vectors, "adaptive"):
		_check_adaptive(entry)
	for entry: Dictionary in JsonRead.array(vectors, "formats"):
		var value: float = JsonRead.number(entry, "value", 0.0)
		_equal(NumberFormat.decimal_br(value), entry["text"], "format %s" % value)
	_equal(bands.size(), GradeBands.ALL.size(), "both grade bands have vectors")
	print("Question cases by band: ", bands)
	print("Golden maths: %d checks" % _checks)
	_check_economy(vectors)
	_check_mission(vectors)
	_check_story(vectors)
	_check_hold(vectors)
	_check_final_lock(vectors)
	var before: int = _checks
	for entry: Dictionary in JsonRead.array(vectors, "save"):
		_check_save(entry)
	print("Golden save: %d checks" % (_checks - before))
	print("Golden vectors: %d checks passed, %d failed" % [_checks - _failures, _failures])
	quit(1 if _failures > 0 else 0)


func _check_questions(entry: Dictionary) -> void:
	var case_name: String = JsonRead.text(entry, "name", "?")
	var replay: Replay = Replay.new()
	replay.draws = JsonRead.array(entry, "draws")
	var questions: Array[MathQuestion] = MathEngine.generate(
		JsonRead.text(entry, "band", ""), JsonRead.integer(entry, "level", 0), replay.next
	)
	_equal(replay.used, replay.draws.size(), "%s number of draws" % case_name)
	var expected: Array = JsonRead.array(entry, "questions")
	_equal(questions.size(), expected.size(), "%s number of questions" % case_name)
	for i: int in mini(questions.size(), expected.size()):
		var want: Dictionary = expected[i]
		var got: Dictionary[String, Variant] = questions[i].to_dict()
		_equal(got.size(), want.size(), "%s #%d number of fields" % [case_name, i])
		for key: String in want:
			_equal(got.get(key), want[key], "%s #%d %s" % [case_name, i, key])


func _check_adaptive(entry: Dictionary) -> void:
	var state: AdaptiveState = AdaptiveState.new()
	_equal_state(state, JsonRead.dict(entry, "initial"), "adaptive initial")
	var steps: Array = JsonRead.array(entry, "steps")
	for i: int in steps.size():
		var step: Dictionary = steps[i]
		state.record(
			JsonRead.boolean(step, "correct", false), JsonRead.boolean(step, "usedHint", false)
		)
		_equal_state(state, JsonRead.dict(step, "state"), "adaptive step %d" % i)


func _equal_state(state: AdaptiveState, want: Dictionary, label: String) -> void:
	var got: Dictionary[String, Variant] = state.to_dict()
	for key: String in got:
		_equal(
			JsonRead.number(got, key, -1.0), JsonRead.number(want, key, -2.0), "%s %s" % [label, key]
		)


func _equal(got: Variant, want: Variant, label: String) -> void:
	_checks += 1
	if _same(got, want):
		return
	_failures += 1
	if _failures <= 20:
		printerr("FAIL %s\n  got:  %s\n  want: %s" % [label, got, want])


func _check_save(entry: Dictionary) -> void:
	var label: String = JsonRead.text(entry, "name", "?")
	var expected: Dictionary = JsonRead.dict(entry, "expected").duplicate(true)
	expected.erase("ageProfile")
	var expected_adaptive: Dictionary = JsonRead.dict(expected, "adaptive")
	expected_adaptive.erase("profile")
	expected["adaptive"] = expected_adaptive
	var state: SaveState = SaveState.new()
	state.expedition = ExpeditionState.from_dict(JsonRead.dict(entry, "input"))
	var saved: Variant = JSON.parse_string(JSON.stringify(state.to_dict()))
	if not saved is Dictionary:
		_equal(saved, expected, label)
		return
	var actual: Dictionary = SaveState.from_dict(saved as Dictionary).expedition.to_dict()
	_equal(actual.size(), expected.size(), "%s number of fields" % label)
	for key: String in expected:
		_equal(actual.get(key), expected[key], "%s %s" % [label, key])


## JSON has one numeric type. Compare values without depending on dictionary order.
func _same(got: Variant, want: Variant) -> bool:
	if (got is float or got is int) and (want is float or want is int):
		return (got as float) == (want as float)
	if got is Dictionary and want is Dictionary:
		var actual: Dictionary = got
		var expected: Dictionary = want
		if actual.size() != expected.size():
			return false
		for key: String in expected:
			if not actual.has(key) or not _same(actual[key], expected[key]):
				return false
		return true
	if got is Array and want is Array:
		var actual: Array = got
		var expected: Array = want
		if actual.size() != expected.size():
			return false
		for i: int in expected.size():
			if not _same(actual[i], expected[i]):
				return false
		return true
	return typeof(got) == typeof(want) and got == want


func _check_economy(vectors: Dictionary) -> void:
	var before: int = _checks
	_check_tables({
		"tradeItems": Economy.TRADE_ITEMS, "tradeOrder": EconomyCatalog.TRADE_ITEM_ORDER,
		"shop": Economy.SHOP_CATALOG, "gear": Economy.DEFAULT_GEAR,
		"conservation": Economy.FISH_CONSERVATION_RULES, "fishSizes": EconomyCatalog.FISH_SIZE_RANGE_CM,
		"localPrices": EconomyCatalog.MUNICIPALITY_PRICE_MULT, "timePrices": EconomyCatalog.TIME_PRICE_MULT,
		"fishPools": EconomyCatalog.MUNICIPALITY_FISH_POOLS, "mathTopics": Economy.MARKET_MATH_TOPIC,
	}, JsonRead.dict(vectors, "economyTables"))
	print("Golden economy tables: %d checks" % (_checks - before))
	_check_section(vectors, "economy", {
		"conservation_reward": Economy.get_conservation_reward, "sellable": Economy.is_sellable_item,
		"defeso": Economy.is_in_defeso, "market_price": Economy.get_market_price,
		"catch_legality": Economy.evaluate_catch_legality, "fish_size": Economy.roll_fish_size_cm,
		"local_species": Economy.get_local_fish_species, "fish_catch": Economy.roll_fish_catch,
		"fishing_gauge": Economy.get_fishing_gauge_config, "fishing_timing": Economy.evaluate_fishing_timing,
		"shop_cost": Economy.get_shop_item_cost, "gear_weight": Economy.compute_gear_weight_kg,
		"capacity": Economy.get_effective_max_cargo_kg, "inventory_weight": Economy.compute_inventory_weight_kg,
		"total_cargo": Economy.compute_total_cargo_kg, "balance": Economy.apply_trade_to_balance,
		"settlement": Economy.compute_trade_settlement, "shop_math": Economy.generate_shop_math_challenge,
	})


func _check_tables(actual: Dictionary, expected: Dictionary) -> void:
	_equal(actual.size(), expected.size(), "number of tables")
	for name: String in expected:
		_check_fields(actual.get(name), expected[name], name)


func _check_fields(actual: Variant, expected: Variant, label: String) -> void:
	if actual is Dictionary and expected is Dictionary:
		var rows: Dictionary = actual
		var wanted: Dictionary = expected
		_equal(rows.size(), wanted.size(), "%s number of rows" % label)
		for key: String in wanted:
			_equal(rows.get(key), wanted[key], "%s %s" % [label, key])
	elif actual is Array and expected is Array:
		var rows: Array = actual
		var wanted: Array = expected
		_equal(rows.size(), wanted.size(), "%s number of rows" % label)
		for i: int in mini(rows.size(), wanted.size()):
			_equal(rows[i], wanted[i], "%s #%d" % [label, i])
	else:
		_equal(actual, expected, label)


func _check_section(vectors: Dictionary, section: String, handlers: Dictionary) -> void:
	var before: int = _checks
	var entries: Array = JsonRead.array(vectors, section)
	_equal(not entries.is_empty(), true, "%s section has vectors" % section)
	for i: int in entries.size():
		var entry: Dictionary = entries[i]
		var name: String = JsonRead.text(entry, "name", "")
		var label: String = "%s %s #%d" % [section, name, i]
		if not handlers.has(name):
			_equal(null, name, "%s handler" % label)
			continue
		var handler: Callable = handlers[name]
		var args: Array = JsonRead.array(entry, "args").duplicate()
		var replay: Replay = Replay.new()
		if entry.has("draws"):
			replay.draws = JsonRead.array(entry, "draws")
			args.append(replay.next)
		var actual: Variant = handler.callv(args)
		if entry.has("draws"):
			_equal(replay.used, replay.draws.size(), "%s number of draws" % label)
		var expected: Variant = entry["expected"]
		if entry.has("doubleFields"):
			var fields: Dictionary = expected
			for field: String in JsonRead.array(entry, "doubleFields"):
				var bytes: PackedByteArray = PackedByteArray(fields[field] as Array)
				fields[field] = bytes.decode_double(0)
		_check_fields(actual, expected, label)
	print("Golden %s: %d checks" % [section, _checks - before])

func _check_mission(vectors: Dictionary) -> void:
	var before: int = _checks
	_check_tables({
		"phases": Mission.PHASES, "sequence": Mission.PHASE_SEQUENCE,
		"upgrades": Mission.UPGRADE_SPECS, "items": BoatPreparation.EXPEDITION_ITEMS,
	}, JsonRead.dict(vectors, "missionTables"))
	print("Golden mission tables: %d checks" % (_checks - before))
	_check_section(vectors, "mission", {
		"next_phase": Mission.get_next_mission_phase, "waypoints": Mission.get_mission_waypoints,
		"start": Mission.get_mission_start, "pursuers": Mission.get_pursuer_setup,
		"targets": Mission.get_mission_targets, "seal_phase": Mission.get_phase_after_guardian_seal,
		"stars": Mission.compute_wanted_stars, "stats": Mission.compute_boat_stats,
		"can_purchase": Mission.can_purchase_upgrade, "purchase": Mission.apply_upgrade_purchase,
		"rank": Mission.get_rank_title, "boat_prep": BoatPreparation.get_rules,
	})


func _check_story(vectors: Dictionary) -> void:
	var before: int = _checks
	_check_tables({"lighthouses": Story.LIGHTHOUSES, "months": Story.MONTH_NAMES},
		JsonRead.dict(vectors, "storyTables"))
	print("Golden story tables: %d checks" % (_checks - before))
	_check_section(vectors, "story", {
		"story_objective": func(data: Dictionary) -> Dictionary:
			return Story.get_story_objective(_story_state(data)),
		"lighthouses": func(data: Dictionary) -> int: return Story.count_lighthouses(_story_state(data)),
		"days": func(data: Dictionary) -> int: return Story.days_until_flood(_story_state(data)),
		"flood": func(data: Dictionary) -> String: return Story.get_flood_label(_story_state(data)),
		"destination": func(phase: String, data: Dictionary) -> Variant:
			return Story.get_story_destination(phase, _story_state(data)),
		"current_objective": func(phase: String, data: Dictionary) -> Dictionary:
			return Story.get_current_objective(phase, _story_state(data)),
		"manaus_choice": Story.resolve_acelino_choice, "careiro_choice": Story.resolve_acelino_careiro_choice,
		"parintins_choice": Story.resolve_acelino_parintins_choice,
		"river_choices": func(data: Dictionary) -> int: return Story.count_river_choices(_story_state(data)),
		"final_page": Story.build_final_page, "fair": Story.generate_fair_deals,
		"fish": Story.generate_iara_fish_cases, "route": Story.generate_route_challenges,
		"festival": Story.generate_festival_challenges, "footprints": Story.generate_footprints,
	})


func _story_state(data: Dictionary) -> ExpeditionState.StoryState:
	return ExpeditionState.StoryState.from_dict({"story": data})


func _check_hold(vectors: Dictionary) -> void:
	var before: int = _checks
	_check_tables({"canonical": HoldChallenge.CANONICAL_SCENARIO}, JsonRead.dict(vectors, "holdTables"))
	print("Golden hold tables: %d checks" % (_checks - before))
	_check_section(vectors, "hold", {
		"generate": HoldChallenge.generate_hold_scenario, "solve": HoldChallenge.solve_hold,
		"volume": HoldChallenge.volume_dm3, "dimensions": HoldChallenge.format_dimensions,
		"steps": HoldChallenge.build_hold_steps, "feedback": HoldChallenge.explain_wrong_choice,
	})


func _check_final_lock(vectors: Dictionary) -> void:
	var before: int = _checks
	_check_tables({
		"floodMarks": FinalLock.LOCK_FLOOD_MARKS, "lighthousesPerTurn": FinalLock.LIGHTHOUSES_PER_TURN,
		"turnTitles": FinalLock.TURN_TITLES,
	}, JsonRead.dict(vectors, "lockTables"))
	print("Golden final lock tables: %d checks" % (_checks - before))
	_check_section(vectors, "final lock", {
		"generate": FinalLock.generate_final_lock, "flooded": FinalLock.is_lock_flooded,
	})
