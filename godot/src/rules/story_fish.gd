class_name StoryFish
extends RefCounted
## Story challenge calculations and original player copy.


const TAMBAQUI_CM: float = 43

const MATRINXA_CM: float = 42

const TUCUNARE_CM: float = 40

static func _proportional_fish_math(rng: Callable) -> Array:
	var missing_cm: float = (((Economy.FISH_CONSERVATION_RULES["fish_tambaqui"] as Dictionary)["minSizeCm"] as float) - TAMBAQUI_CM)
	var growth: Array = [[3, 2], [4, 3], [6, 5]]
	var grow_cm_row: Array = RuleDraws.pick_array(rng, growth)
	var grow_cm: float = grow_cm_row[0]
	var grow_months: float = grow_cm_row[1]
	var months: float = ((missing_cm / grow_cm) * grow_months)
	var min_cm: float = ((Economy.FISH_CONSERVATION_RULES["fish_matrinxa"] as Dictionary)["minSizeCm"] as float)
	var above_cm: float = (MATRINXA_CM - min_cm)
	var above_pct: float = ((above_cm / min_cm) * 100)
	var tail_parts: float = RuleDraws.pick_number(rng, [4, 5, 8])
	var tail_cm: float = (TUCUNARE_CM / tail_parts)
	var body_cm: float = (TUCUNARE_CM - tail_cm)
	return [
		{
			"mathQuestion": "Se ele cresce %s cm a cada %s meses, em quantos meses chega ao mínimo?" % [
				NumberFormat.plain(grow_cm),
				NumberFormat.plain(grow_months),
			],
			"mathAnswer": months,
			"mathUnit": "meses",
			"mathOptions": RuleDraws.shuffled_options(months, [missing_cm, (missing_cm / grow_cm), (months + grow_months)], rng),
			"mathHint": "Veja quantos centímetros faltam e quantos saltos de %s cm cabem neles." % [NumberFormat.plain(grow_cm)],
			"mathExplanation": "Faltam %s cm: %s saltos de %s cm. %s × %s = %s meses." % [
				NumberFormat.plain(missing_cm),
				NumberFormat.plain((missing_cm / grow_cm)),
				NumberFormat.plain(grow_cm),
				NumberFormat.plain((missing_cm / grow_cm)),
				NumberFormat.plain(grow_months),
				NumberFormat.plain(months),
			],
		},
		{
			"mathQuestion": "Quantos por cento ele mede acima do mínimo?",
			"mathAnswer": above_pct,
			"mathUnit": "%",
			"mathOptions": RuleDraws.shuffled_options(above_pct, [above_cm, (above_pct + 5), MATRINXA_CM], rng),
			"mathHint": "Compare os centímetros a mais com o mínimo de %s cm, que vale 100%%." % [NumberFormat.plain(min_cm)],
			"mathExplanation": "%s − %s = %s cm a mais. %s em %s é 1/5, ou %s%%." % [
				NumberFormat.plain(MATRINXA_CM),
				NumberFormat.plain(min_cm),
				NumberFormat.plain(above_cm),
				NumberFormat.plain(above_cm),
				NumberFormat.plain(min_cm),
				NumberFormat.plain(above_pct),
			],
		},
		{
			"mathQuestion": "A cauda é 1/%s do comprimento. Quantos centímetros ele mede sem a cauda?" % [NumberFormat.plain(tail_parts)],
			"mathAnswer": body_cm,
			"mathUnit": "cm",
			"mathOptions": RuleDraws.shuffled_options(body_cm, [tail_cm, (TUCUNARE_CM - tail_parts), (body_cm - tail_cm)], rng),
			"mathHint": "Divida %s cm em %s partes iguais. A cauda é uma delas." % [
				NumberFormat.plain(TUCUNARE_CM),
				NumberFormat.plain(tail_parts),
			],
			"mathExplanation": "%s ÷ %s = %s cm de cauda. %s − %s = %s cm." % [
				NumberFormat.plain(TUCUNARE_CM),
				NumberFormat.plain(tail_parts),
				NumberFormat.plain(tail_cm),
				NumberFormat.plain(TUCUNARE_CM),
				NumberFormat.plain(tail_cm),
				NumberFormat.plain(body_cm),
			],
		},
	]


static func _algebraic_fish_math(rng: Callable) -> Array:
	var missing_cm: float = (((Economy.FISH_CONSERVATION_RULES["fish_tambaqui"] as Dictionary)["minSizeCm"] as float) - TAMBAQUI_CM)
	var past_months: float = 4
	var monthly_cm: float = RuleDraws.pick_number(rng, [1, 1.5, 2])
	var past_cm: float = (TAMBAQUI_CM - (past_months * monthly_cm))
	var months: float = (missing_cm / monthly_cm)
	var growth: Array = [[40, 30, 25], [50, 28, 21]]
	var growth_pct_row: Array = RuleDraws.pick_array(rng, growth)
	var growth_pct: float = growth_pct_row[0]
	var previous_cm: float = growth_pct_row[1]
	var discounted_cm: float = growth_pct_row[2]
	var factor: String = NumberFormat.decimal_br((1 + (growth_pct / 100.0)))
	var shapes: Array = [[3, 4, 9], [4, 5, 7], [4, 10, 6]]
	var times_row: Array = RuleDraws.pick_array(rng, shapes)
	var times: float = times_row[0]
	var extra_cm: float = times_row[1]
	var tail_cm: float = times_row[2]
	return [
		{
			"mathQuestion": "Há %s meses ele media %s cm. Crescendo sempre igual, em quantos meses chega ao mínimo?" % [
				NumberFormat.plain(past_months),
				NumberFormat.plain(past_cm),
			],
			"mathAnswer": months,
			"mathUnit": "meses",
			"mathOptions": RuleDraws.shuffled_options(months, [(months + past_months), (months - 2), (months + 2)], rng),
			"mathHint": "Ache quanto ele cresce por mês e escreva o tamanho depois de t meses, partindo de %s cm." % [NumberFormat.plain(TAMBAQUI_CM)],
			"mathExplanation": "(%s − %s) ÷ %s = %s cm por mês. %s + %st = %s dá t = %s meses." % [
				NumberFormat.plain(TAMBAQUI_CM),
				NumberFormat.plain(past_cm),
				NumberFormat.plain(past_months),
				NumberFormat.decimal_br(monthly_cm),
				NumberFormat.plain(TAMBAQUI_CM),
				NumberFormat.decimal_br(monthly_cm),
				NumberFormat.plain((TAMBAQUI_CM + missing_cm)),
				NumberFormat.plain(months),
			],
		},
		{
			"mathQuestion": "Desde a última medição ele cresceu %s%%. Quanto media antes?" % [NumberFormat.plain(growth_pct)],
			"mathAnswer": previous_cm,
			"mathUnit": "cm",
			"mathOptions": RuleDraws.shuffled_options(previous_cm, [discounted_cm, (previous_cm + 3)], rng),
			"mathHint": "Os %s%% são do tamanho antigo, não dos %s cm. Chame o antigo de x." % [
				NumberFormat.plain(growth_pct),
				NumberFormat.plain(MATRINXA_CM),
			],
			"mathExplanation": "%sx = %s, então x = %s cm. Tirar %s%% de %s daria outro número." % [
				factor,
				NumberFormat.plain(MATRINXA_CM),
				NumberFormat.plain(previous_cm),
				NumberFormat.plain(growth_pct),
				NumberFormat.plain(MATRINXA_CM),
			],
		},
		{
			"mathQuestion": "O corpo mede o %s da cauda mais %s cm. Quanto mede a cauda?" % [
				("triplo" if (times == 3) else "quádruplo"),
				NumberFormat.plain(extra_cm),
			],
			"mathAnswer": tail_cm,
			"mathUnit": "cm",
			"mathOptions": RuleDraws.shuffled_options(tail_cm, [(TUCUNARE_CM / (times + 1)), (tail_cm + 2), (TUCUNARE_CM - tail_cm)], rng),
			"mathHint": "Cauda x, corpo %sx + %s. Os dois juntos dão %s cm." % [
				NumberFormat.plain(times),
				NumberFormat.plain(extra_cm),
				NumberFormat.plain(TUCUNARE_CM),
			],
			"mathExplanation": "x + %sx + %s = %s, então %sx = %s e x = %s cm." % [
				NumberFormat.plain(times),
				NumberFormat.plain(extra_cm),
				NumberFormat.plain(TUCUNARE_CM),
				NumberFormat.plain((times + 1)),
				NumberFormat.plain((TUCUNARE_CM - extra_cm)),
				NumberFormat.plain(tail_cm),
			],
		},
	]


static func generate(band: String, rng: Callable) -> Array:
	var math_cases: Array
	if band == GradeBands.EIGHTH_NINTH:
		math_cases = _algebraic_fish_math(rng)
	else:
		math_cases = _proportional_fish_math(rng)
	return [
		_make_case("fish_tambaqui", "🐟", TAMBAQUI_CM, 6, math_cases[0] as Dictionary),
		_make_case("fish_matrinxa", "🐠", MATRINXA_CM, 1, math_cases[1] as Dictionary),
		_make_case("fish_tucunare", "🐡", TUCUNARE_CM, 6, math_cases[2] as Dictionary),
	]


static func _make_case(
	fish_id: String, emoji: String, size_cm: float, month: int, math: Dictionary
) -> Dictionary:
	var meta: Dictionary = Economy.TRADE_ITEMS[fish_id]
	var rule: Dictionary = Economy.FISH_CONSERVATION_RULES[fish_id]
	var in_defeso: bool = Economy.is_in_defeso(fish_id, month)
	var undersized: bool = size_cm < rule["minSizeCm"]
	var minimum: float = rule["minSizeCm"]
	var managed: bool = rule["manejoOnly"]
	var fish_name: String = meta["name"]
	var month_name: String = Story.MONTH_NAMES[month - 1]
	var explanation: String
	if managed:
		explanation = (
			"%s só pode ser pescado em área de manejo autorizada. Aqui a gente solta e ganha o selo."
			% fish_name
		)
	elif in_defeso:
		explanation = (
			("%s é mês de %s: o %s está se reproduzindo. Mesmo grande, ele volta para o rio.")
			% [month_name, rule["defesoLabel"], fish_name.to_lower()]
		)
	elif undersized:
		explanation = (
			"Ele mede %d cm e o mínimo do %s é %d cm. Pequeno assim, ele precisa crescer antes."
			% [size_cm, fish_name.to_lower(), minimum]
		)
	else:
		explanation = (
			"%d cm, acima do mínimo de %d cm, e %s não é defeso dele. Esse pode ficar, com respeito."
			% [size_cm, minimum, month_name]
		)
	return {
		"id": "%s-%d" % [fish_id, month],
		"fishId": fish_id,
		"name": fish_name,
		"emoji": emoji,
		"sizeCm": size_cm,
		"minSizeCm": minimum,
		"month": month,
		"defesoMonths": (rule["defesoMonths"] as Array).duplicate(),
		"defesoLabel": rule["defesoLabel"],
		"correctDecision": "soltar" if in_defeso or undersized or managed else "ficar",
		"decisionExplanation": explanation,
		"releaseRewardCoins": Economy.get_conservation_reward(fish_id)["coins"],
	}.merged(math)
