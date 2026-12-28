class_name FinalLockRuleTests
extends RefCounted

const SEEDS: int = 400


static func run(expect: Callable) -> void:
	_restore_and_open(expect)
	_turns(expect)


static func _reload(story: Dictionary) -> ExpeditionState.StoryState:
	return ExpeditionState.StoryState.from_dict({"missionPhase": "livre", "story": story})


static func _restore_and_open(expect: Callable) -> void:
	var all_lit: Dictionary = ExpeditionState.StoryState.new().to_dict()
	all_lit["atlasReceived"] = true
	for key: String in ExpeditionState.LIGHTHOUSE_FIELDS:
		all_lit[key] = true
	expect.call(FinalLock.can_open_final_lock(_reload(all_lit)), "six lighthouses unlock the final challenge")
	expect.call(not FinalLock.can_open_final_lock(null), "final lock requires a story")
	for key: String in ExpeditionState.LIGHTHOUSE_FIELDS:
		expect.call(not FinalLock.can_open_final_lock(_reload(all_lit.merged({key: false}, true))), "lock needs %s" % key)
	expect.call(not FinalLock.can_open_final_lock(_reload(all_lit.merged({"finalLockOpened": true}, true))), "opened lock stays open")
	expect.call(not FinalLock.can_open_final_lock(_reload(all_lit.merged({"historiaCompleta": true}, true))), "completed story skips the lock")

	var waiting: ExpeditionState.StoryState = _reload(all_lit)
	expect.call(waiting.to_dict() == all_lit, "waiting lock comes back with all progress")
	expect.call(FinalLock.can_open_final_lock(waiting), "waiting lock can reopen")
	var objective: Dictionary = Story.get_story_objective(waiting)
	var lock_hint: RegEx = RegEx.create_from_string("Dona Raimunda.*trava")
	expect.call(lock_hint.search(objective["text"] as String) != null, "waiting objective points to the lock")
	expect.call(Story.get_flood_label(waiting) == "A cheia chegou", "flood has arrived at the sixth lighthouse")

	var opened: Dictionary = all_lit.merged({"finalLockOpened": true, "pendingStep": "final_atlas"}, true)
	expect.call(_reload(opened).to_dict() == opened, "opening the lock is saved")
	expect.call(_reload(opened.merged({"pendingStep": null}, true)).pending_step == "final_atlas", "unread ending comes back")
	var finished: Dictionary = opened.merged({"historiaCompleta": true, "pendingStep": null}, true)
	var final_story: ExpeditionState.StoryState = _reload(finished)
	expect.call(final_story.to_dict() == finished, "finished story round-trips")
	expect.call(Story.get_story_objective(final_story)["title"] == "Rio Livre", "finished objective")
	expect.call(Story.get_flood_label(final_story) == "História completa", "finished flood label")

	var before_lock: Dictionary = all_lit.duplicate()
	before_lock.erase("finalLockOpened")
	var old_finish: ExpeditionState.StoryState = _reload(before_lock.merged({"historiaCompleta": true}, true))
	expect.call(old_finish.final_lock_opened, "finished old save counts as open")
	expect.call(old_finish.pending_step == null, "old finished save skips the ending")
	var old_ending: ExpeditionState.StoryState = _reload(before_lock.merged({"pendingStep": "final_atlas"}, true))
	expect.call(old_ending.final_lock_opened, "old save that reached the ending counts as open")
	expect.call(old_ending.pending_step == "final_atlas", "old save keeps its pending ending")
	var last_light: ExpeditionState.StoryState = _reload(before_lock.merged({"pendingStep": "farol_parintins"}, true))
	expect.call(not last_light.final_lock_opened, "old save at sixth lighthouse keeps lock closed")
	expect.call(last_light.pending_step == "farol_parintins", "old save at last lighthouse keeps its pending step")
	expect.call(not FinalLock.is_lock_flooded(FinalLock.LOCK_FLOOD_MARKS - 1), "last mistake is required to flood")
	expect.call(FinalLock.is_lock_flooded(FinalLock.LOCK_FLOOD_MARKS), "flood at the final mark")


static func _turns(expect: Callable) -> void:
	var invalid: RegEx = RegEx.create_from_string("NaN|undefined|Infinity|\\d\\.\\d")
	var numbers: RegEx = RegEx.create_from_string("\\d+")
	for band: String in GradeBands.ALL:
		var prompts: Dictionary = {}
		for seed: int in range(1, SEEDS + 1):
			var turns: Array = FinalLock.generate_final_lock(band, RuleTestDraws.new(seed).next)
			expect.call(turns.size() * FinalLock.LIGHTHOUSES_PER_TURN == Story.LIGHTHOUSES.size(), "two lighthouses per lock turn")
			var round_prompts: PackedStringArray = []
			for turn: Dictionary in turns:
				var label: String = "%s/%d/%s" % [band, seed, turn["id"]]
				var prompt: String = turn["prompt"]
				var hint: String = turn["hint"]
				var explanation: String = turn["explanation"]
				var options: Array = turn["options"]
				var answer: float = turn["answer"]
				var distinct: Dictionary = {}
				var positive: bool = true
				for option: float in options:
					distinct[option] = true
					positive = positive and option > 0 and option == floorf(option)
				expect.call(prompt.length() <= 240, "%s prompt length" % label)
				expect.call(hint.length() <= 180, "%s hint length" % label)
				expect.call(explanation.length() <= 330, "%s explanation length" % label)
				expect.call(invalid.search("%s %s %s %s" % [prompt, turn["equation"], hint, explanation]) == null, "%s valid formatted text" % label)
				expect.call(distinct.size() == 3, "%s distinct options" % label)
				expect.call(options.has(answer), "%s options include the answer" % label)
				expect.call(positive, "%s positive whole options" % label)
				expect.call(RegEx.create_from_string("\\b%d\\b" % answer).search(explanation) != null, "%s explanation includes the answer" % label)
				var data: Array[float] = []
				for found: RegExMatch in numbers.search_all(prompt):
					data.append(found.get_string().to_float())
				if band == GradeBands.SIXTH_SEVENTH:
					_proportional(expect, turn["id"] as String, data, answer, label)
				else:
					_algebraic(expect, turn["id"] as String, data, answer, label)
				round_prompts.append(prompt)
			if seed <= 20:
				prompts["|".join(round_prompts)] = true
		expect.call(prompts.size() >= 18, "%s retries bring new numbers" % band)


static func _proportional(expect: Callable, id: String, data: Array[float], answer: float, label: String) -> void:
	match id:
		"load":
			_near(expect, answer, data[0] * (1 + data[1] / 100.0) / data[2], label)
		"catch":
			expect.call(fmod(data[0] * data[1], data[2]) == 0, "%s releases whole fish" % label)
			_near(expect, answer, data[0] * (1 - data[1] / data[2]) * (data[4] / data[3]), label)
		"trip":
			var left: float = data[0] * (1 - data[1] / data[2])
			_near(expect, answer, left * data[3] / (data[3] + data[4]), label)


static func _algebraic(expect: Callable, id: String, data: Array[float], answer: float, label: String) -> void:
	match id:
		"load":
			_near(expect, data[0] + data[1] * answer, data[2] + data[3] * data[4], label)
		"catch":
			var kept: float = data[0] * (1 - data[1] / 100.0)
			_near(expect, answer * data[3] + (kept - answer) * data[4], data[2], label)
			expect.call(answer < kept, "%s some of each species" % label)
		"trip":
			var share: Callable = func(speed: float) -> float:
				return (data[0] - data[1] * speed) * data[2] / (data[2] + data[3])
			expect.call((share.call(answer) as float) >= data[4] - 1.0e-9, "%s enough fuel" % label)
			expect.call((share.call(answer + 1) as float) < data[4], "%s no faster speed works" % label)


static func _near(expect: Callable, actual: float, expected: float, label: String) -> void:
	expect.call(absf(actual - expected) < 1.0e-9, "%s: %s should be %s" % [label, actual, expected])
