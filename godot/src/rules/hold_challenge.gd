class_name HoldChallenge
extends RefCounted
## Both grade bands use the canonical first round and the same practice rules.
## The golden test verifies the canonical dimensions and each generated step.

const CANONICAL_SCENARIO: Dictionary = {
	"holdDm": {"length": 20, "width": 12, "height": 5},
	"boxDm": {"length": 4, "width": 4, "height": 5},
	"boxWeightKg": 8,
	"weightLimitKg": 100,
}
const AXES: Array[String] = ["length", "width", "height"]


static func volume_dm3(size: Dictionary) -> int:
	return int((size["length"] as float) * (size["width"] as float) * (size["height"] as float))


static func solve_hold(scenario: Dictionary) -> Dictionary:
	var hold: Dictionary = scenario["holdDm"]
	var box: Dictionary = scenario["boxDm"]
	var box_weight: float = scenario["boxWeightKg"]
	var weight_limit: float = scenario["weightLimitKg"]
	var per_axis: Dictionary = {}
	for axis: String in AXES:
		per_axis[axis] = floori((hold[axis] as float) / (box[axis] as float))
	var by_space: int = volume_dm3(per_axis)
	var by_weight: int = floori(weight_limit / box_weight)
	return scenario.merged({
		"boxesPerAxis": per_axis, "volumeFit": by_space, "weightCapacity": by_weight,
		"answer": mini(by_space, by_weight),
	}, true)


static func generate_hold_scenario(draw: Callable) -> Dictionary:
	var box: Dictionary = {
		"length": RuleDraws.pick_number(draw, [3, 4, 5]),
		"width": RuleDraws.pick_number(draw, [3, 4, 5]),
		"height": RuleDraws.pick_number(draw, [4, 5]),
	}
	var hold: Dictionary = {
		"length": box["length"] * RuleDraws.pick_number(draw, [4, 5]),
		"width": box["width"] * RuleDraws.pick_number(draw, [2, 3]),
		"height": box["height"] * RuleDraws.pick_number(draw, [1, 2]),
	}
	var box_weight: int = int(RuleDraws.pick_number(draw, [6, 7, 8, 9, 12]))
	var by_space: float = volume_dm3(hold) / float(volume_dm3(box))
	var limits: Array[int] = []
	for limit: int in range(10, int(by_space * box_weight), 10):
		var capacity: int = floori(float(limit) / box_weight)
		if capacity >= by_space / 2.0 and capacity <= by_space - 2 and limit % box_weight != 0:
			limits.append(limit)
	return {
		"holdDm": hold, "boxDm": box, "boxWeightKg": box_weight,
		"weightLimitKg": RuleDraws.pick_number(draw, limits),
	}


static func format_dimensions(size: Dictionary) -> String:
	var dimensions: PackedStringArray = []
	for axis: String in AXES:
		dimensions.append(NumberFormat.meters((size[axis] as float) / 10.0))
	return " × ".join(dimensions)


static func build_hold_steps(challenge: Dictionary, draw: Callable) -> Array:
	var hold: Dictionary = challenge["holdDm"]
	var box: Dictionary = challenge["boxDm"]
	var per_axis: Dictionary = challenge["boxesPerAxis"]
	var box_weight: float = challenge["boxWeightKg"]
	var weight_limit: float = challenge["weightLimitKg"]
	var by_space: int = challenge["volumeFit"]
	var by_weight: int = challenge["weightCapacity"]
	var answer: int = challenge["answer"]
	var leftover: float = weight_limit - by_weight * box_weight
	return [
		{
			"id": "space",
			"title": "Passo 1 · O espaço",
			"question": "Olhando só para o espaço, quantas caixas cabem no porão?",
			"options": RuleDraws.shuffled_options(
				by_space,
				[by_space - per_axis["length"], per_axis["length"] + per_axis["width"]],
				draw
			),
			"answer": by_space,
			"hint": (
				"Veja quantas caixas cabem em cada direção: %s no comprimento, "
				+ "%s na largura e %s na altura. Depois multiplique as três quantidades."
			) % [_ratio(hold, box, "length"), _ratio(hold, box, "width"), _ratio(hold, box, "height")],
			"explanation": (
				"%s × %s × %s = %d caixas. Pelo volume dá o mesmo: %s ÷ %s = %d."
				% [
					NumberFormat.plain(per_axis["length"]), NumberFormat.plain(per_axis["width"]),
					NumberFormat.plain(per_axis["height"]), by_space,
					_format_volume(hold), _format_volume(box), by_space,
				]
			),
		},
		{
			"id": "weight",
			"title": "Passo 2 · O peso",
			"question": (
				"Olhando só para o peso, quantas caixas inteiras o limite de %s kg permite?"
				% NumberFormat.plain(weight_limit)
			),
			"options": RuleDraws.shuffled_options(by_weight, [by_weight + 1, by_weight - 1], draw),
			"answer": by_weight,
			"hint": "Divida %s por %s e fique só com as caixas inteiras." % [
				NumberFormat.plain(weight_limit), NumberFormat.plain(box_weight),
			],
			"explanation": (
				"%d × %s kg = %s kg e sobram %s kg. Essa sobra não completa outra caixa de %s kg, "
				+ "e meia caixa não embarca."
			) % [
				by_weight, NumberFormat.plain(box_weight), NumberFormat.plain(by_weight * box_weight),
				NumberFormat.plain(leftover), NumberFormat.plain(box_weight),
			],
		},
		{
			"id": "decision",
			"title": "Passo 3 · A decisão",
			"question": (
				"Pelo espaço cabem %d caixas. Pelo peso, %d. Quantas você embarca?"
				% [by_space, by_weight]
			),
			"options": RuleDraws.shuffled_options(answer, [by_space, by_weight + 1], draw),
			"answer": answer,
			"hint": "O barco precisa respeitar os dois limites ao mesmo tempo. Qual deles acaba primeiro?",
			"explanation": (
				"São %d caixas, e não %d. Ainda sobra espaço para %d, mas o peso acaba primeiro: "
				+ "%d caixas pesariam %s kg, acima dos %s kg. Quando há dois limites, quem decide é o menor."
			) % [
				answer, by_space, by_space - answer, by_space,
				NumberFormat.plain(by_space * box_weight), NumberFormat.plain(weight_limit),
			],
		},
	]


static func explain_wrong_choice(challenge: Dictionary, step_id: String, value: float) -> String:
	if step_id == "space":
		return (
			"Com %s caixas a conta do espaço ainda não fecha. "
			+ "Confira o comprimento, a largura e a altura, uma direção de cada vez."
		) % NumberFormat.plain(value)
	var box_weight: float = challenge["boxWeightKg"]
	var limit: float = challenge["weightLimitKg"]
	var total: float = value * box_weight
	var calculation: String = "%s × %s kg = %s kg" % [
		NumberFormat.plain(value), NumberFormat.plain(box_weight), NumberFormat.plain(total),
	]
	if total <= limit:
		return "%s. Ainda dá para embarcar mais dentro dos %s kg." % [
			calculation, NumberFormat.plain(limit),
		]
	var prefix: String = "No espaço cabe, mas " if step_id == "decision" and value <= challenge["volumeFit"] else ""
	return "%s%s, %s kg acima do limite de %s kg." % [
		prefix, calculation, NumberFormat.plain(total - limit), NumberFormat.plain(limit),
	]


static func should_open_hold_challenge(story: ExpeditionState.StoryState = null) -> bool:
	return story == null or (not story.manaus_hold_solved and not story.manaus_lit)


static func should_record_hold_attempt(attempt: Dictionary) -> bool:
	return (
		not attempt["isPractice"] and not attempt["alreadyRecorded"]
		and attempt["isLastStep"] and attempt["correct"]
	)


static func _ratio(hold: Dictionary, box: Dictionary, axis: String) -> String:
	return "%s ÷ %s" % [
		NumberFormat.decimal_br((hold[axis] as float) / 10.0),
		NumberFormat.decimal_br((box[axis] as float) / 10.0),
	]


static func _format_volume(size: Dictionary) -> String:
	return "%s m³" % NumberFormat.decimal_br(volume_dm3(size) / 1000.0, 3)
