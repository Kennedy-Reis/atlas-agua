class_name GradeMathTests
extends RefCounted
## Checks the calculation implied by the player-facing text over both bands.

const LOWER: String = GradeBands.SIXTH_SEVENTH
const UPPER: String = GradeBands.EIGHTH_NINTH
const SEEDS: int = 400

var _expect: Callable
var _numbers: RegEx = RegEx.create_from_string("\\d+(?:,\\d+)?")
var _invalid_text: RegEx = RegEx.create_from_string("NaN|undefined|Infinity|\\d\\.\\d")


static func run(expect: Callable) -> void:
	var tests: GradeMathTests = GradeMathTests.new()
	tests._expect = expect
	tests._check_challenge_shape()
	for seed: int in range(1, SEEDS + 1):
		tests._check_lower(seed)
		tests._check_upper_fair(seed)
		tests._check_upper_route(seed)
		tests._check_upper_festival_and_fish(seed)
		for level: int in [1, 2, 3]:
			tests._check_cobra(level, seed)


func _read(text: String) -> Array[float]:
	var values: Array[float] = []
	for found: RegExMatch in _numbers.search_all(text):
		values.append(found.get_string().replace(",", ".").to_float())
	return values


func _near(actual: float, expected: float, label: String) -> void:
	_expect.call(absf(actual - expected) < 1.0e-9, "%s: %s should be %s" % [label, actual, expected])


func _best(options: Array, score: Callable, label: String) -> float:
	var best: float = -INF
	var runner_up: float = -INF
	var answer: float = 0
	for option: float in options:
		var value: float = score.call(option)
		if value > best:
			runner_up = best
			best = value
			answer = option
		elif value > runner_up:
			runner_up = value
	_expect.call(best > runner_up, "%s has a single best option" % label)
	return answer


func _check_challenge_shape() -> void:
	for band: String in GradeBands.ALL:
		for seed: int in range(1, SEEDS + 1):
			var draw: RuleTestDraws = RuleTestDraws.new(seed)
			var challenges: Array = Story.generate_fair_deals(band, draw.next)
			challenges.append_array(Story.generate_route_challenges(band, draw.next))
			challenges.append_array(Story.generate_festival_challenges(band, draw.next))
			for fish: Dictionary in Story.generate_iara_fish_cases(band, draw.next):
				challenges.append({
					"id": fish["id"], "prompt": fish["mathQuestion"], "hint": fish["mathHint"],
					"explanation": fish["mathExplanation"], "answer": fish["mathAnswer"],
					"options": fish["mathOptions"],
				})
			for challenge: Dictionary in challenges:
				var label: String = "%s/%d/%s" % [band, seed, challenge["id"]]
				var prompt: String = challenge["prompt"]
				var hint: String = challenge["hint"]
				var explanation: String = challenge["explanation"]
				var options: Array = challenge["options"]
				var answer: float = challenge["answer"]
				var unique: Dictionary = {}
				var whole_positive: bool = true
				for option: float in options:
					unique[option] = true
					whole_positive = whole_positive and option > 0 and option == floorf(option)
				_expect.call(prompt.length() <= 240, "%s short prompt" % label)
				_expect.call(hint.length() <= 180, "%s short hint" % label)
				_expect.call(explanation.length() <= 330, "%s short explanation" % label)
				_expect.call(_invalid_text.search(" ".join([prompt, hint, explanation])) == null, "%s valid formatted text" % label)
				_expect.call(unique.size() == 3, "%s three distinct options" % label)
				_expect.call(options.has(answer), "%s includes the answer" % label)
				_expect.call(whole_positive, "%s positive whole options" % label)


func _check_lower(seed: int) -> void:
	var deals: Array = Story.generate_fair_deals(LOWER, RuleTestDraws.new(seed).next)
	var proportion: Dictionary = deals[0]
	var fraction: Dictionary = deals[1]
	var percentage: Dictionary = deals[2]
	var values: Array[float] = _read(proportion["prompt"] as String)
	_near(proportion["answer"] as float, values[1] / values[0] * values[2], "fair proportion %d" % seed)
	values = _read(fraction["prompt"] as String)
	_near(fraction["answer"] as float, values[0] * values[2] / values[3], "fair fraction %d" % seed)
	values = _read(percentage["prompt"] as String)
	_near(percentage["answer"] as float, values[0] * (1 + values[2] / 100.0), "fair percentage %d" % seed)
	for deal: Dictionary in deals:
		_expect.call(deal["objects"] >= 2, "lower band fair deal has objects")

	var routes: Array = Story.generate_route_challenges(LOWER, RuleTestDraws.new(seed).next)
	var pace: Dictionary = routes[0]
	var tank: Dictionary = routes[1]
	var comparison: Dictionary = routes[2]
	var pursuit: Dictionary = routes[3]
	values = _read(pace["prompt"] as String)
	_near(pace["answer"] as float, values[2] / (values[1] / values[0]), "pace %d" % seed)
	values = _read(tank["prompt"] as String)
	_near(tank["answer"] as float, values[0] * (1 - values[1] / values[2]), "tank %d" % seed)
	values = _read(comparison["prompt"] as String)
	_near(comparison["answer"] as float, values[2] / values[3] - values[0] / values[1], "routes %d" % seed)
	_near(values[2], values[0] / 2.0, "short route is half the distance %d" % seed)
	_expect.call(not (comparison["explanation"] as String).contains("dobro"), "comparison avoids assuming double time")
	values = _read(pursuit["prompt"] as String)
	var caught_after: float = pursuit["answer"]
	_near(values[0] * caught_after + values[1], values[2] * caught_after, "pursuit %d" % seed)

	var festival: Array = Story.generate_festival_challenges(LOWER, RuleTestDraws.new(seed).next)
	var fabric: Dictionary = festival[0]
	var area: Dictionary = festival[1]
	values = _read(fabric["prompt"] as String)
	_near(fabric["answer"] as float, values[0] * (1 - values[1] / 100.0) / 2.0, "fabric %d" % seed)
	values = _read(area["prompt"] as String)
	_near(area["answer"] as float, values[0] * values[1] * values[2] / values[3], "area %d" % seed)

	var fish: Array = Story.generate_iara_fish_cases(LOWER, RuleTestDraws.new(seed).next)
	var growth: Dictionary = fish[0]
	var above: Dictionary = fish[1]
	var tail: Dictionary = fish[2]
	values = _read(growth["mathQuestion"] as String)
	_near((growth["sizeCm"] as float) + values[0] / values[1] * (growth["mathAnswer"] as float), growth["minSizeCm"] as float, "fish growth %d" % seed)
	_near((above["minSizeCm"] as float) * (1 + (above["mathAnswer"] as float) / 100.0), above["sizeCm"] as float, "fish above minimum %d" % seed)
	values = _read(tail["mathQuestion"] as String)
	_near(tail["mathAnswer"] as float, (tail["sizeCm"] as float) * (1 - 1 / values[1]), "fish tail %d" % seed)


func _check_upper_fair(seed: int) -> void:
	var deals: Array = Story.generate_fair_deals(UPPER, RuleTestDraws.new(seed).next)
	var equation: Dictionary = deals[0]
	var system: Dictionary = deals[1]
	var optimum: Dictionary = deals[2]
	var values: Array[float] = _read(equation["prompt"] as String)
	_near((values[2] - values[1]) * (equation["answer"] as float), values[0], "break-even %d" % seed)
	values = _read(system["prompt"] as String)
	var determinant: float = values[0] * values[4] - values[3] * values[1]
	_expect.call(determinant != 0, "fair system has a unique solution")
	_near(system["answer"] as float, (values[2] * values[4] - values[5] * values[1]) / determinant, "fair system %d" % seed)
	values = _read(optimum["prompt"] as String)
	var revenue: Callable = func(price: float) -> float:
		return price * (values[1] - (price - values[0]) / values[2] * values[3])
	_expect.call(_best(optimum["options"] as Array, revenue, "fair revenue") == optimum["answer"], "best price %d" % seed)
	for deal: Dictionary in deals:
		_expect.call(deal["objects"] == 0, "upper band fair deal uses equations without objects")


func _check_upper_route(seed: int) -> void:
	var route: Array = Story.generate_route_challenges(UPPER, RuleTestDraws.new(seed).next)
	var pursuit: Dictionary = route[0]
	var reserve: Dictionary = route[1]
	var speed: Dictionary = route[2]
	var values: Array[float] = _read(pursuit["prompt"] as String)
	var catch_after: float = pursuit["answer"]
	_near(values[2] * catch_after, values[1] * (catch_after + values[0]), "pursuit with head start %d" % seed)
	values = _read(reserve["prompt"] as String)
	var hours: int = 0
	while values[0] - values[1] * (hours + 1) >= values[2]:
		hours += 1
	_expect.call(reserve["answer"] == hours, "fuel reserve %d" % seed)

	values = _read(speed["prompt"] as String)
	var in_time: Array = []
	for option: float in speed["options"]:
		if values[0] / option <= values[1]:
			in_time.append(option)
	_expect.call(in_time.size() == 2, "the cheapest speed arrives late")
	var negative_fuel: Callable = func(option: float) -> float:
		return -(option ** 2 / values[2]) * (values[0] / option)
	_expect.call(_best(in_time, negative_fuel, "fuel under deadline") == speed["answer"], "best speed %d" % seed)


func _check_upper_festival_and_fish(seed: int) -> void:
	var festival: Array = Story.generate_festival_challenges(UPPER, RuleTestDraws.new(seed).next)
	var fabric: Dictionary = festival[0]
	var area: Dictionary = festival[1]
	var kits: Dictionary = festival[2]
	var fabric_answer: float = fabric["answer"]
	_near(2 * fabric_answer + fabric_answer / 2.0, _read(fabric["prompt"] as String)[0], "fabric equation %d" % seed)
	var rope: float = _read(area["prompt"] as String)[0]
	var widths: Array = range(1, int(rope / 2.0))
	var score: Callable = func(width: float) -> float: return width * (rope - 2 * width)
	_expect.call(_best(widths, score, "area") == area["answer"], "best area %d" % seed)
	var values: Array[float] = _read(kits["prompt"] as String)
	_near(kits["answer"] as float, (values[0] - values[1]) * values[2] / (values[2] + values[3]), "kits %d" % seed)

	var fish: Array = Story.generate_iara_fish_cases(UPPER, RuleTestDraws.new(seed).next)
	var line: Dictionary = fish[0]
	var reverse: Dictionary = fish[1]
	var equation: Dictionary = fish[2]
	values = _read(line["mathQuestion"] as String)
	var size_cm: float = line["sizeCm"]
	var monthly: float = (size_cm - values[1]) / values[0]
	_near(size_cm + monthly * (line["mathAnswer"] as float), line["minSizeCm"] as float, "fish linear growth %d" % seed)
	values = _read(reverse["mathQuestion"] as String)
	_near((reverse["mathAnswer"] as float) * (1 + values[0] / 100.0), reverse["sizeCm"] as float, "fish reverse percentage %d" % seed)
	var text: String = equation["mathQuestion"]
	var multiplier: int = 3 if text.contains("triplo") else 4
	values = _read(text)
	_near((equation["mathAnswer"] as float) * (1 + multiplier) + values[0], equation["sizeCm"] as float, "fish equation %d" % seed)


func _correct(question: MathQuestion) -> String:
	return question.options[question.correct_index]


func _check_cobra(level: int, seed: int) -> void:
	var label: String = "Cobra Grande level %d seed %d" % [level, seed]
	var lower: Array[MathQuestion] = MathEngine.generate(LOWER, level, RuleTestDraws.new(seed).next)
	var pace: MathQuestion = lower[0]
	var minutes: float = _read(pace.data_card[0][0])[0]
	var target: float = _read(pace.data_card[1][0])[0]
	var km: float = _read(pace.data_card[0][1])[0]
	_near(_read(_correct(pace))[0], km / minutes * target, label)
	var scales: MathQuestion = lower[1]
	var body: float = _read(scales.data_card[0][1])[0]
	var fraction: Array[float] = _read(scales.data_card[1][1])
	_near(_read(_correct(scales))[0], body * (1 - fraction[0] / fraction[1]), label)
	var flood: MathQuestion = lower[2]
	var flow: float = _read(flood.data_card[0][1])[0]
	var percent: float = _read(flood.data_card[1][1])[0]
	_near(_read(_correct(flood))[0], flow * (1 + percent / 100.0), label)

	var upper: Array[MathQuestion] = MathEngine.generate(UPPER, level, RuleTestDraws.new(seed).next)
	var model: MathQuestion = upper[0]
	var start: float = _read(model.data_card[0][1])[0]
	var rate: float = _read(model.data_card[1][1])[0]
	var sign_text: String = "+" if model.data_card[1][1].begins_with("sobe") else "−"
	_expect.call(_correct(model) == "h = %d %s %dt" % [start, sign_text, rate], label)
	var meeting: MathQuestion = upper[1]
	var first: Array[float] = _read(meeting.data_card[0][1])
	var second: Array[float] = _read(meeting.data_card[1][1])
	var days: float = _read(_correct(meeting))[0]
	_expect.call(first[0] + first[1] * days == second[0] + second[1] * days, label)
	var current: MathQuestion = upper[2]
	var downstream: float = _read(current.data_card[0][1])[0]
	var upstream: float = _read(current.data_card[1][1])[0]
	_near(_read(_correct(current))[0], (downstream - upstream) / 2.0, label)
