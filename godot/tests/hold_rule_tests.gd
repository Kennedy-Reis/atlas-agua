class_name HoldRuleTests
extends RefCounted


static func run(expect: Callable) -> void:
	var canonical: Dictionary = HoldChallenge.solve_hold(HoldChallenge.CANONICAL_SCENARIO)
	_canonical(expect, canonical)
	_variants(expect)
	_steps(expect, canonical)
	_progress(expect)


static func _canonical(expect: Callable, challenge: Dictionary) -> void:
	var hold: Dictionary = challenge["holdDm"]
	var box: Dictionary = challenge["boxDm"]
	expect.call(HoldChallenge.volume_dm3(hold) == 1200, "canonical hold volume")
	expect.call(HoldChallenge.volume_dm3(box) == 80, "canonical box volume")
	expect.call(challenge["boxesPerAxis"] == {"length": 5, "width": 3, "height": 1}, "canonical grid")
	expect.call(_count_placed_boxes(hold, box) == 15, "15 boxes physically fit")
	expect.call(challenge["volumeFit"] == 15, "space limit is 15")
	expect.call(challenge["weightCapacity"] == 12, "weight limit is 12")
	expect.call(challenge["answer"] == 12, "canonical answer is 12")
	var tight: Dictionary = HoldChallenge.solve_hold({
		"holdDm": {"length": 10, "width": 10, "height": 10},
		"boxDm": {"length": 6, "width": 6, "height": 6},
		"boxWeightKg": 1, "weightLimitKg": 100,
	})
	expect.call(tight["volumeFit"] == 1, "grid counts whole boxes along each axis")
	expect.call(tight["answer"] == 1, "space can be the smaller limit")


## Count boxes by independent placement along each dimension.
static func _count_placed_boxes(hold: Dictionary, box: Dictionary) -> int:
	var length: int = (box["length"] as int)
	var width: int = (box["width"] as int)
	var height: int = (box["height"] as int)
	var placed: int = 0
	for x: int in range(length, (hold["length"] as int) + 1, length):
		for y: int in range(width, (hold["width"] as int) + 1, width):
			for z: int in range(height, (hold["height"] as int) + 1, height):
				placed += 1
	return placed


static func _validate_variant(expect: Callable, scenario: Dictionary, label: String) -> void:
	var challenge: Dictionary = HoldChallenge.solve_hold(scenario)
	var hold: Dictionary = scenario["holdDm"]
	var box: Dictionary = scenario["boxDm"]
	var weight: int = (challenge["boxWeightKg"] as int)
	var limit: int = (challenge["weightLimitKg"] as int)
	var fit: int = challenge["volumeFit"]
	var capacity: int = challenge["weightCapacity"]
	var answer: int = challenge["answer"]
	for axis: String in HoldChallenge.AXES:
		expect.call((hold[axis] as int) % (box[axis] as int) == 0, "%s exact %s grid" % [label, axis])
	expect.call(fit == _count_placed_boxes(hold, box), "%s placement matches grid" % label)
	expect.call(fit == HoldChallenge.volume_dm3(hold) / float(HoldChallenge.volume_dm3(box)), "%s volume ratio" % label)
	expect.call(answer * weight <= limit, "%s respects the weight limit" % label)
	expect.call((capacity + 1) * weight > limit, "%s weight capacity is maximal" % label)
	expect.call(limit % weight != 0, "%s weight leaves a remainder" % label)
	expect.call(answer == mini(fit, capacity), "%s answer is the smaller limit" % label)
	expect.call(fit - capacity >= 2, "%s weight runs out before space" % label)


static func _variants(expect: Callable) -> void:
	var unique: Dictionary = {}
	for seed: int in range(1, 1001):
		var scenario: Dictionary = HoldChallenge.generate_hold_scenario(RuleTestDraws.new(seed).next)
		unique[JSON.stringify(scenario)] = true
		_validate_variant(expect, scenario, "hold seed %d" % seed)
	expect.call(unique.size() > 200, "more than 200 distinct hold variants")

	var choices: Array[int] = [3, 3, 2, 2, 2, 2, 5]
	var total: int = 1
	for count: int in choices:
		total *= count
	for index: int in total:
		for limit_roll: float in [0.0, 0.999]:
			var rest: int = index
			var rolls: Array[float] = []
			for count: int in choices:
				rolls.append(float(rest % count) / count + 0.01)
				rest = floori(float(rest) / count)
			rolls.append(limit_roll)
			var draw: Callable = func() -> float: return rolls.pop_front()
			var scenario: Dictionary = HoldChallenge.generate_hold_scenario(draw)
			_validate_variant(expect, scenario, "hold combination %d" % index)


static func _steps(expect: Callable, canonical: Dictionary) -> void:
	var invalid: RegEx = RegEx.create_from_string("NaN|undefined")
	for seed: int in range(1, 501):
		var draw: RuleTestDraws = RuleTestDraws.new(seed)
		var challenge: Dictionary = canonical
		if seed != 1:
			challenge = HoldChallenge.solve_hold(HoldChallenge.generate_hold_scenario(draw.next))
		var steps: Array = HoldChallenge.build_hold_steps(challenge, draw.next)
		var ids: Array[String] = []
		for step: Dictionary in steps:
			ids.append(step["id"])
			var options: Array = step["options"]
			var distinct: Dictionary = {}
			var positive: bool = true
			for option: float in options:
				distinct[option] = true
				positive = positive and option > 0
			expect.call(distinct.size() == 3, "hold step offers three distinct options")
			expect.call(options.has(step["answer"] as float) and positive, "hold options are positive and include the answer")
			var text: String = "%s%s%s" % [step["question"], step["hint"], step["explanation"]]
			expect.call(invalid.search(text) == null, "hold step text has all values")
		expect.call(ids == ["space", "weight", "decision"], "hold steps in order")
		var decision: Dictionary = steps[2]
		expect.call((decision["options"] as Array).has(challenge["volumeFit"] as float), "space-only answer is offered")

	var steps: Array = HoldChallenge.build_hold_steps(canonical, RuleTestDraws.new(1).next)
	var hold: Dictionary = canonical["holdDm"]
	expect.call(HoldChallenge.format_dimensions(hold) == "2 m × 1,2 m × 0,5 m", "dimensions in Brazilian Portuguese")
	var space: Dictionary = steps[0]
	var weight: Dictionary = steps[1]
	var decision: Dictionary = steps[2]
	expect.call((space["explanation"] as String).contains("1,2 m³ ÷ 0,08 m³ = 15"), "space explanation uses volumes")
	expect.call((weight["explanation"] as String).contains("12 × 8 kg = 96 kg e sobram 4 kg"), "weight explanation uses remainder")
	expect.call((decision["explanation"] as String).contains("São 12 caixas, e não 15"), "decision explains 12 instead of 15")
	expect.call(HoldChallenge.explain_wrong_choice(canonical, "decision", 15).contains("cabe, mas 15 × 8 kg = 120 kg, 20 kg acima"), "decision feedback compares both limits")
	expect.call(HoldChallenge.explain_wrong_choice(canonical, "weight", 13).contains("104 kg, 4 kg acima"), "overweight feedback explains excess")
	expect.call(HoldChallenge.explain_wrong_choice(canonical, "weight", 11).contains("88 kg. Ainda dá"), "underweight feedback explains remaining capacity")


static func _progress(expect: Callable) -> void:
	var story: ExpeditionState.StoryState = ExpeditionState.StoryState.new()
	story.atlas_received = true
	expect.call(HoldChallenge.should_open_hold_challenge(story), "first visit opens the hold")
	story.manaus_hold_solved = true
	expect.call(not HoldChallenge.should_open_hold_challenge(story), "solving the hold keeps it closed")
	story.manaus_hold_solved = false
	story.manaus_lit = true
	expect.call(not HoldChallenge.should_open_hold_challenge(story), "Manaus lighthouse keeps the hold closed")

	var pre_story: ExpeditionState.StoryState = ExpeditionState.StoryState.from_dict({
		"boatPrepared": true, "seals": {"manaus": true, "careiro": false, "novo_airao": false, "parintins": false},
	})
	expect.call(not pre_story.manaus_hold_solved, "pre-story save defaults hold to unsolved")
	expect.call(pre_story.manaus_lit, "pre-story Manaus seal lights its lighthouse")
	expect.call(not HoldChallenge.should_open_hold_challenge(pre_story), "pre-story progress skips the hold")

	story = ExpeditionState.StoryState.new()
	story.intro_seen = true
	story.atlas_received = true
	var old: Dictionary = story.to_dict()
	old.erase("manausHoldSolved")
	var restored: ExpeditionState.StoryState = ExpeditionState.StoryState.from_dict({
		"boatPrepared": false, "story": old,
	})
	expect.call(restored.to_dict() == story.to_dict(), "older story preserves its fields")
	expect.call(HoldChallenge.should_open_hold_challenge(restored), "older unsolved story gets the hold")
	restored.manaus_hold_solved = true
	var round_trip: ExpeditionState.StoryState = ExpeditionState.StoryState.from_dict({"story": restored.to_dict()})
	expect.call(round_trip.to_dict() == restored.to_dict(), "solved hold survives a save")

	var attempt: Dictionary = {"isPractice": false, "alreadyRecorded": false, "isLastStep": true, "correct": true}
	expect.call(HoldChallenge.should_record_hold_attempt(attempt), "first correct final decision records an attempt")
	for patch: Dictionary in [
		{"isPractice": true}, {"alreadyRecorded": true}, {"isLastStep": false}, {"correct": false},
	]:
		expect.call(not HoldChallenge.should_record_hold_attempt(attempt.merged(patch, true)), "only the first solved final decision records: %s" % patch)
