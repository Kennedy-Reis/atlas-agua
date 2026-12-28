class_name ShopMath
extends RefCounted
## Each problem asks for the real value of the transaction.

const MARKET_MATH_TOPIC: Dictionary = EconomyCatalog.MARKET_MATH_TOPIC


static func _build_options(correct: float, distractors: Array, draw: Callable) -> Dictionary:
	var values: Array[float] = [correct]
	for distractor: float in RuleDraws.shuffle(draw, distractors):
		var rounded: float = NumberFormat.js_round(distractor * 100) / 100.0
		if rounded > 0 and not values.has(rounded) and values.size() < 4:
			values.append(rounded)
	var bump: int = 2
	while values.size() < 4:
		var candidate: float = correct + bump
		if not values.has(candidate):
			values.append(candidate)
		bump += 3
	var ordered: Array = RuleDraws.shuffle(draw, values)
	var ids: Array[String] = ["a", "b", "c", "d"]
	var correct_id: String = "a"
	var options: Array[Dictionary] = []
	for i: int in ordered.size():
		var value: float = ordered[i]
		if value == correct:
			correct_id = ids[i]
		options.append({"id": ids[i], "value": value, "label": NumberFormat.brl(value)})
	return {"options": options, "correctOptionId": correct_id}

static func _trade_distractors(total: float, extra: Array) -> Array:
	return ([(total + maxf(2, NumberFormat.js_round((total * 0.1)))), maxf(1, (total - maxf(2, NumberFormat.js_round((total * 0.1))))), (total + maxf(5, NumberFormat.js_round((total * 0.25)))), maxf(1, NumberFormat.js_round((total / 2.0))), (total * 2)] + extra)


static func _algebraic_trade(input: Dictionary, rng: Callable) -> Dictionary:
	var mode: String = input["mode"]
	var municipality: String = input["municipality"]
	var item_name: String = input["itemName"]
	var total: float = input["totalPrice"]
	var buying: bool = (mode == "buy")
	var question: String = "Quanto você vai %s?" % [("pagar" if buying else "receber")]
	var closing: String = "Esse é o valor real que você vai %s!" % [("pagar" if buying else "receber")]
	var topic_badge: String = (MARKET_MATH_TOPIC["naturalista_12_14"] as Dictionary)[municipality]
	if municipality == "manaus":
		var freights: Array = [6, 8, 10, 12].filter(func(value: float) -> bool: return (value != total))
		var freight: float = RuleDraws.pick_number(rng, freights)
		var sum: float = ((2 * total) + freight)
		return {
			"topicBadge": topic_badge,
			"vendorLine": ((
				"Você e outro barqueiro compram %s, cada um pelo mesmo preço. Ele paga também o frete de %s. A "
				+ "conta dos dois dá %s."
			) % [item_name, NumberFormat.brl(freight), NumberFormat.brl(sum)] if buying else (
				"Você e outro barqueiro vendem %s, cada um pelo mesmo preço. Ele recebe também %s de frete. Os "
				+ "dois juntos recebem %s."
			) % [item_name, NumberFormat.brl(freight), NumberFormat.brl(sum)]),
			"question": question,
			"hint": "Chame a sua parte de x. A do outro é x + %s, e as duas somam %s." % [
				NumberFormat.plain(freight),
				NumberFormat.plain(sum),
			],
			"explanation": "2x + %s = %s, então x = %s. %s" % [
				NumberFormat.plain(freight),
				NumberFormat.plain(sum),
				NumberFormat.brl(total),
				closing,
			],
		}.merged(_build_options(total, _trade_distractors(total, [(sum / 2.0), (total + freight)]), rng))
	if municipality == "careiro":
		var other: float = maxf(1, NumberFormat.js_round((total * (0.3 + ((rng.call() as float) * 0.4)))))
		var sum: float = (total + other)
		var difference: float = (total - other)
		return {
			"topicBadge": topic_badge,
			"vendorLine": "%s de %s e a do vizinho somam %s. A sua vale %s a mais que a dele." % [
				("A sua compra" if buying else "A sua venda"),
				item_name,
				NumberFormat.brl(sum),
				NumberFormat.brl(difference),
			],
			"question": question,
			"hint": "Sua parte x, a do vizinho y: x + y = %s e x − y = %s. Some as duas equações." % [
				NumberFormat.plain(sum),
				NumberFormat.plain(difference),
			],
			"explanation": "2x = %s + %s = %s, então x = %s. %s" % [
				NumberFormat.plain(sum),
				NumberFormat.plain(difference),
				NumberFormat.plain((2 * total)),
				NumberFormat.brl(total),
				closing,
			],
		}.merged(_build_options(total, _trade_distractors(total, [other, (sum / 2.0), difference]), rng))
	if municipality == "novo_airao":
		var near_km_row: Array = ([2, 4, 7] if (total > 5) else [1, 2, 3])
		var near_km: float = near_km_row[0]
		var far_km: float = near_km_row[1]
		var target: float = near_km_row[2]
		var max_per_km: float = maxf(1, minf(9, floori(((total - 1) / (target - near_km)))))
		var per_km: float = (1 + floori(((rng.call() as float) * max_per_km)))
		var price_at: Callable = func(km: float) -> float: return (total - (per_km * (target - km)))
		var fixed: float = (price_at.call(0) as float)
		return {
			"topicBadge": topic_badge,
			"vendorLine": "O preço de %s com entrega sobe sempre igual por km: %s km, %s; %s km, %s. A sua entrega é de %s km." % [
				item_name,
				NumberFormat.plain(near_km),
				NumberFormat.brl((price_at.call(near_km) as float)),
				NumberFormat.plain(far_km),
				NumberFormat.brl((price_at.call(far_km) as float)),
				NumberFormat.plain(target),
			],
			"question": question,
			"hint": "Ache quanto o preço sobe por km entre %s e %s km. Depois continue até %s km." % [
				NumberFormat.plain(near_km),
				NumberFormat.plain(far_km),
				NumberFormat.plain(target),
			],
			"explanation": "São %s por km: p(d) = %s%sd. p(%s) = %s. %s" % [
				NumberFormat.brl(per_km),
				("" if (fixed == 0) else "%s + " % [NumberFormat.plain(fixed)]),
				NumberFormat.plain(per_km),
				NumberFormat.plain(target),
				NumberFormat.brl(total),
				closing,
			],
		}.merged(_build_options(total, _trade_distractors(total, [((price_at.call(near_km) as float) + (price_at.call(far_km) as float)), (total + per_km)]), rng))
	var percents: Array = (([20] + ([25, 40] if (fmod(total, 3) == 0) else []) + ([10] if (fmod(total, 9) == 0) else [])) if buying else ([25] + ([50] if (fmod(total, 3) == 0) else []) + ([20] if (fmod(total, 6) == 0) else [])))
	var pct: float = RuleDraws.pick_number(rng, percents)
	var base: float = (NumberFormat.js_round(((total / (1 + ((-pct if buying else pct) / 100.0))) * 100)) / 100.0)
	var part: float = (NumberFormat.js_round((absf((base - total)) * 100)) / 100.0)
	return {
		"topicBadge": topic_badge,
		"vendorLine": ("%s está com %s%% de desconto, e isso tira %s do preço." % [
			item_name,
			NumberFormat.plain(pct),
			NumberFormat.brl(part),
		] if buying else "No festival, a sua venda de %s valorizou %s%%, e isso acrescentou %s." % [
			item_name,
			NumberFormat.plain(pct),
			NumberFormat.brl(part),
		]),
		"question": question,
		"hint": "Se %s%% do preço antigo valem %s, quanto valem 100%%? Depois %s." % [
			NumberFormat.plain(pct),
			NumberFormat.brl(part),
			("tire o desconto" if buying else "some o aumento"),
		],
		"explanation": "%s%% de x = %s, então x = %s. %s %s %s = %s. %s" % [
			NumberFormat.plain(pct),
			NumberFormat.brl(part),
			NumberFormat.brl(base),
			NumberFormat.brl(base),
			("−" if buying else "+"),
			NumberFormat.brl(part),
			NumberFormat.brl(total),
			closing,
		],
	}.merged(_build_options(total, _trade_distractors(total, [base, part]), rng))


static func generate(input: Dictionary, rng: Callable) -> Dictionary:
	var mode: String = input["mode"]
	var municipality: String = input["municipality"]
	var grade_band: String = input["gradeBand"]
	var item_name: String = input["itemName"]
	var quantity: float = input["quantity"]
	var unit_price: float = input["unitPrice"]
	var total: float = input["totalPrice"]
	if grade_band == "naturalista_12_14":
		return _algebraic_trade(input, rng)
	var verb: String = ("pagar" if (mode == "buy") else "receber")
	if municipality == "manaus":
		var use_change: bool = ((rng.call() as float) < 0.5)
		if use_change:
			var bill: float = total + 50
			for denomination: float in [20, 50, 100, 200]:
				if denomination > total:
					bill = denomination
					break
			var change: float = (bill - total)
			return {
				"topicBadge": "Manaus · Subtração e Troco",
				"vendorLine": ("Você vai %s %s e entregou uma nota de %s." % [verb, item_name, NumberFormat.brl(bill)] if (mode == "buy") else "O feirante vai te pagar por %s com uma nota de %s." % [
					item_name,
					NumberFormat.brl(bill),
				]),
				"question": "O troco é de %s. Quanto você vai %s de verdade (%s − %s)?" % [
					NumberFormat.brl(change),
					verb,
					NumberFormat.brl(bill),
					NumberFormat.brl(change),
				],
				"hint": "Tire o troco da nota: comece em %s e conte para trás %s." % [
					NumberFormat.brl(bill),
					NumberFormat.brl(change),
				],
				"explanation": "%s − %s = %s. Esse é o valor real que você vai %s!" % [
					NumberFormat.brl(bill),
					NumberFormat.brl(change),
					NumberFormat.brl(total),
					verb,
				],
			}.merged(_build_options(total, _trade_distractors(total, [change, bill]), rng))
		var part_a: float = maxf(1, NumberFormat.js_round((total * (0.3 + ((rng.call() as float) * 0.4)))))
		var part_b: float = (total - part_a)
		return {
			"topicBadge": "Manaus · Soma de Feira",
			"vendorLine": ("Para levar %s, você separou %s em moedas e %s em notas." % [
				item_name,
				NumberFormat.brl(part_a),
				NumberFormat.brl(part_b),
			] if (mode == "buy") else "Pela sua venda de %s, o feirante separou %s em moedas e %s em notas." % [
				item_name,
				NumberFormat.brl(part_a),
				NumberFormat.brl(part_b),
			]),
			"question": "Somando as duas partes, quanto você vai %s (%s + %s)?" % [
				verb,
				NumberFormat.brl(part_a),
				NumberFormat.brl(part_b),
			],
			"hint": "Comece da parte maior e conte para frente a parte menor.",
			"explanation": "%s + %s = %s. Esse é o valor real que você vai %s!" % [
				NumberFormat.brl(part_a),
				NumberFormat.brl(part_b),
				NumberFormat.brl(total),
				verb,
			],
		}.merged(_build_options(total, _trade_distractors(total, [part_a, part_b, absf((part_a - part_b))]), rng))
	if municipality == "careiro":
		var same_unit_price: bool = ((quantity * unit_price) == total)
		var qty: float = (quantity if same_unit_price else 1)
		var unit: float = (unit_price if same_unit_price else total)
		var known_quantities: Array = [2, 3, 4, 5].filter(func(n: float) -> bool: return (n != qty))
		var known_qty: float = RuleDraws.pick_number(rng, known_quantities)
		var known_price: float = (known_qty * unit)
		var choice_options: Dictionary = _build_options(total, _trade_distractors(total, [known_price, ((qty + 1) * unit), ((known_price + qty) - known_qty)]), rng)
		var options: Array = choice_options["options"]
		var correct_option_id: String = choice_options["correctOptionId"]
		var units: String = "%s %s" % [NumberFormat.plain(qty), ("unidade" if (qty == 1) else "unidades")]
		return {
			"topicBadge": (MARKET_MATH_TOPIC["cartografo_9_11"] as Dictionary)["careiro"],
			"vendorLine": "Em Careiro, %s unidades de %s saem por %s." % [
				NumberFormat.plain(known_qty),
				item_name,
				NumberFormat.brl(known_price),
			],
			"question": "Pelo mesmo preço cada, quanto você vai %s por %s?" % [verb, units],
			"options": options,
			"correctOptionId": correct_option_id,
			"hint": "Ache primeiro o preço de uma unidade: %s ÷ %s." % [
				NumberFormat.brl(known_price),
				NumberFormat.plain(known_qty),
			],
			"explanation": "%s ÷ %s = %s cada. %s × %s = %s. Esse é o valor real que você vai %s!" % [
				NumberFormat.brl(known_price),
				NumberFormat.plain(known_qty),
				NumberFormat.brl(unit),
				NumberFormat.plain(qty),
				NumberFormat.brl(unit),
				NumberFormat.brl(total),
				verb,
			],
		}
	if municipality == "novo_airao":
		var fractions: Array = ([[1, 3], [1, 4]] + ([[2, 3], [2, 5]] if (fmod(total, 2) == 0) else []) + ([[3, 4], [3, 5]] if (fmod(total, 3) == 0) else []))
		var fraction: Array = RuleDraws.pick_array(rng, fractions)
		var num: float = fraction[0]
		var den: float = fraction[1]
		var part: float = (total / num)
		var lot_total: float = (part * den)
		return {
			"topicBadge": (MARKET_MATH_TOPIC["cartografo_9_11"] as Dictionary)["novo_airao"],
			"vendorLine": "Em Novo Airão, um lote de %s vale %s. A sua parte é %s/%s do lote." % [
				item_name,
				NumberFormat.brl(lot_total),
				NumberFormat.plain(num),
				NumberFormat.plain(den),
			],
			"question": "Quanto é %s/%s de %s?" % [
				NumberFormat.plain(num),
				NumberFormat.plain(den),
				NumberFormat.brl(lot_total),
			],
			"hint": "Reparta %s em %s partes iguais e fique com %s." % [
				NumberFormat.brl(lot_total),
				NumberFormat.plain(den),
				NumberFormat.plain(num),
			],
			"explanation": "%s ÷ %s = %s. %s × %s = %s. Esse é o valor real que você vai %s!" % [
				NumberFormat.brl(lot_total),
				NumberFormat.plain(den),
				NumberFormat.brl(part),
				NumberFormat.plain(num),
				NumberFormat.brl(part),
				NumberFormat.brl(total),
				verb,
			],
		}.merged(_build_options(total, _trade_distractors(total, [lot_total, part, (lot_total - total)]), rng))
	if mode == "buy":
		var pct_options: Array = ([20, 50] + ([10] if (fmod(total, 9) == 0) else []) + ([25] if (fmod(total, 3) == 0) else []))
		var pct: float = RuleDraws.pick_number(rng, pct_options)
		var base: float = (NumberFormat.js_round(((total / (1 - (pct / 100.0))) * 100)) / 100.0)
		var discount_val: float = (NumberFormat.js_round(((base - total) * 100)) / 100.0)
		return {
			"topicBadge": "Parintins · Porcentagem e Etapas",
			"vendorLine": "Na Feira de Parintins, %s custava %s e entrou em promoção de %s%% de desconto!" % [
				item_name,
				NumberFormat.brl(base),
				NumberFormat.plain(pct),
			],
			"question": "Calcule %s%% de %s e tire do preço. Quanto você vai pagar?" % [
				NumberFormat.plain(pct),
				NumberFormat.brl(base),
			],
			"hint": ("50%% é a metade: divida %s em duas partes iguais." % [NumberFormat.brl(base)] if (pct == 50) else "Ache 10%% de %s (divida por 10) e monte %s%% juntando partes de 10%%." % [
				NumberFormat.brl(base),
				NumberFormat.plain(pct),
			]),
			"explanation": "%s%% de %s = %s de desconto. %s − %s = %s, o valor real que você vai pagar!" % [
				NumberFormat.plain(pct),
				NumberFormat.brl(base),
				NumberFormat.brl(discount_val),
				NumberFormat.brl(base),
				NumberFormat.brl(discount_val),
				NumberFormat.brl(total),
			],
		}.merged(_build_options(total, _trade_distractors(total, [base, discount_val]), rng))
	var pct_options: Array = ([25, 100] + ([10] if (fmod(total, 11) == 0) else []) + ([20] if (fmod(total, 6) == 0) else []))
	var pct: float = RuleDraws.pick_number(rng, pct_options)
	var base: float = (NumberFormat.js_round(((total / (1 + (pct / 100.0))) * 100)) / 100.0)
	var bonus_val: float = (NumberFormat.js_round(((total - base) * 100)) / 100.0)
	return {
		"topicBadge": "Parintins · Porcentagem e Bônus",
		"vendorLine": "No festival de Parintins, sua venda de %s valia %s e ganhou +%s%% de valorização!" % [
			item_name,
			NumberFormat.brl(base),
			NumberFormat.plain(pct),
		],
		"question": "Calcule +%s%% sobre %s e some. Quanto você vai receber?" % [
			NumberFormat.plain(pct),
			NumberFormat.brl(base),
		],
		"hint": ("+100%% é dobrar: some %s com ele mesmo." % [NumberFormat.brl(base)] if (pct == 100) else "Ache 10%% de %s (divida por 10) e monte %s%% juntando partes de 10%%." % [
			NumberFormat.brl(base),
			NumberFormat.plain(pct),
		]),
		"explanation": "+%s%% de %s = %s de bônus. %s + %s = %s, o valor real que você vai receber!" % [
			NumberFormat.plain(pct),
			NumberFormat.brl(base),
			NumberFormat.brl(bonus_val),
			NumberFormat.brl(base),
			NumberFormat.brl(bonus_val),
			NumberFormat.brl(total),
		],
	}.merged(_build_options(total, _trade_distractors(total, [base, bonus_val]), rng))
