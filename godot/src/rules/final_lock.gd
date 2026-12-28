class_name FinalLock
extends RefCounted
## Three turns in route order, each bringing together two lighthouses.
## The golden test checks each turn title and the flood and route constants.

const LOCK_FLOOD_MARKS: int = 3
const LIGHTHOUSES_PER_TURN: int = 2
const TURN_TITLES: Dictionary = {
	"load": "Volta 1 · Manaus e Encontro das Águas",
	"catch": "Volta 2 · Careiro e Novo Airão",
	"trip": "Volta 3 · Itacoatiara e Parintins",
}


static func can_open_final_lock(story: ExpeditionState.StoryState = null) -> bool:
	return (
		story != null and story.lit_count() == Story.LIGHTHOUSES.size()
		and not story.final_lock_opened and not story.complete
	)


static func is_lock_flooded(mistakes: int) -> bool:
	return mistakes >= LOCK_FLOOD_MARKS


static func generate_final_lock(band: String, draw: Callable) -> Array:
	if band == GradeBands.EIGHTH_NINTH:
		return _algebraic(draw)
	return _proportional(draw)


static func _proportional(draw: Callable) -> Array:
	# Extra capacity during the flood.
	var box_kg: float = RuleDraws.pick_number(draw, [10, 15, 20])
	var dry_boxes: float = RuleDraws.pick_number(draw, [12, 16, 20])
	var flood_pct: float = RuleDraws.pick_number(draw, [25, 50])
	var dry_limit: float = box_kg * dry_boxes
	var extra_kg: float = dry_limit * flood_pct / 100.0
	var flood_limit: float = dry_limit + extra_kg
	var boxes: float = flood_limit / box_kg

	# Release a fraction of the fish before calculating the proportional price.
	var released_fraction: Array = RuleDraws.pick_array(draw, [[1, 4], [2, 5], [1, 3], [3, 8]])
	var small_num: float = released_fraction[0]
	var small_den: float = released_fraction[1]
	var caught: float = small_den * RuleDraws.pick_number(draw, [3, 4, 5])
	var released: float = caught * small_num / small_den
	var sold: float = caught - released
	var known_qty: float = RuleDraws.pick_number(draw, [2, 3])
	var unit_price: float = RuleDraws.pick_number(draw, [6, 7, 8, 9])
	var known_price: float = known_qty * unit_price

	# Divide the part of the tank that remains after the trip.
	var shares: Array = RuleDraws.pick_array(draw, [[3, 2], [2, 1], [3, 1]])
	var ratio_g: float = shares[0]
	var ratio_c: float = shares[1]
	var parts: float = ratio_g + ratio_c
	var per_part: float = RuleDraws.pick_number(draw, [6, 12, 18])
	var left: float = parts * per_part
	var used_fraction: Array = RuleDraws.pick_array(draw, [[1, 4], [2, 5], [1, 3]])
	var used_num: float = used_fraction[0]
	var used_den: float = used_fraction[1]
	var tank: float = left * used_den / (used_den - used_num)
	var liters_g: float = ratio_g * per_part
	var liters_c: float = ratio_c * per_part

	return [
		{
			"id": "load",
			"title": TURN_TITLES["load"],
			"prompt": (
				"No rio baixo, o porão leva até %d kg. Com a cheia, o barco pode levar %d%% a mais. "
				+ "Quantas caixas de %d kg cabem agora no limite?"
			) % [dry_limit, flood_pct, box_kg],
			"equation": "(%d + %d%% de %d) ÷ %d = ?" % [dry_limit, flood_pct, dry_limit, box_kg],
			"answer": boxes,
			"unit": "caixas",
			"options": RuleDraws.shuffled_options(boxes, [dry_boxes, boxes - dry_boxes], draw),
			"hint": (
				"Ache %d%% de %d kg e some ao limite. Só depois divida pelo peso de uma caixa."
				% [flood_pct, dry_limit]
			),
			"explanation": (
				"%d%% de %d = %d kg. O limite vai a %d kg, e %d ÷ %d = %d caixas."
				% [flood_pct, dry_limit, extra_kg, flood_limit, flood_limit, box_kg, boxes]
			),
		},
		{
			"id": "catch",
			"title": TURN_TITLES["catch"],
			"prompt": (
				"Dos %d tucunarés pescados, %d/%d são menores que o mínimo e voltam ao rio. "
				+ "Na feira, %d tucunarés valem R$ %d. Quanto rendem os que ficaram?"
			) % [caught, small_num, small_den, known_qty, known_price],
			"equation": "%d → R$ %d · os que ficaram → ?" % [known_qty, known_price],
			"answer": sold * unit_price,
			"unit": "reais",
			"options": RuleDraws.shuffled_options(
				sold * unit_price, [released * unit_price, caught * unit_price], draw
			),
			"hint": (
				"Primeiro conte quantos ficaram: tire %d/%d de %d. Depois ache o preço de um só."
				% [small_num, small_den, caught]
			),
			"explanation": (
				"%d/%d de %d = %d voltam, e %d ficam. Cada um vale %d ÷ %d = R$ %d. %d × %d = R$ %d."
				% [
					small_num, small_den, caught, released, sold, known_price, known_qty, unit_price,
					sold, unit_price, sold * unit_price,
				]
			),
		},
		{
			"id": "trip",
			"title": TURN_TITLES["trip"],
			"prompt": (
				"O tanque tem %d L, e a viagem gasta %d/%d. O que sobra é repartido na proporção dos "
				+ "brincantes: %d do Garantido e %d do Caprichoso. Quantos litros vão para o Garantido?"
			) % [tank, used_num, used_den, ratio_g * 20, ratio_c * 20],
			"equation": "sobra de %d L · %d : %d" % [tank, ratio_g * 20, ratio_c * 20],
			"answer": liters_g,
			"unit": "L",
			"options": RuleDraws.shuffled_options(liters_g, [liters_c, left / 2.0], draw),
			"hint": (
				"Ache quanto sobra no tanque. Depois simplifique %d : %d e divida a sobra em %d partes iguais."
				% [ratio_g * 20, ratio_c * 20, parts]
			),
			"explanation": (
				"Gasta %d L e sobram %d L. São %d partes de %d L: Garantido %d × %d = %d L, "
				+ "Caprichoso %d × %d = %d L."
			) % [tank - left, left, parts, per_part, ratio_g, per_part, liters_g, ratio_c, per_part, liters_c],
		},
	]


static func _algebraic(draw: Callable) -> Array:
	var days: float = RuleDraws.pick_number(draw, [5, 6, 8])
	var daily_kg: float = RuleDraws.pick_number(draw, [10, 20])
	var gear_kg: float = RuleDraws.pick_number(draw, [20, 40])
	var box_kg: float = RuleDraws.pick_number(draw, [20, 30])
	var boxes: float = RuleDraws.pick_number(draw, [12, 15, 18])
	var cargo_kg: float = boxes * box_kg
	var today_kg: float = gear_kg + cargo_kg - daily_kg * days

	var release: Array = RuleDraws.pick_array(draw, [[25, 3], [20, 4], [40, 3]])
	var released_pct: float = release[0]
	var kept_share: float = release[1]
	var group: float = RuleDraws.pick_number(draw, [4, 5, 6])
	var kept: float = kept_share * group
	var caught: float = kept * 100.0 / (100.0 - released_pct)
	var tucunares: float = RuleDraws.pick_number(draw, [5, 7])
	var jaraquis: float = kept - tucunares
	var high_price: float = RuleDraws.pick_number(draw, [12, 14, 15])
	var low_price: float = RuleDraws.pick_number(draw, [8, 9, 10])
	var revenue: float = tucunares * high_price + jaraquis * low_price
	var coefficient: String = "" if high_price == low_price + 1 else NumberFormat.plain(high_price - low_price)

	var shares: Array = RuleDraws.pick_array(draw, [[5, 3], [3, 2], [5, 4]])
	var ratio_g: float = shares[0]
	var ratio_c: float = shares[1]
	var parts: float = ratio_g + ratio_c
	var per_part: float = RuleDraws.pick_number(draw, [4, 5, 6])
	var liters_per_kmh: float = RuleDraws.pick_number(draw, [5, 6])
	var max_speed: float = RuleDraws.pick_number(draw, [12, 14, 15, 18])
	var min_left: float = parts * per_part
	var tank: float = min_left + liters_per_kmh * max_speed
	var liters_g: float = ratio_g * per_part
	var forgotten_share: int = floori((tank - liters_g) / liters_per_kmh)

	return [
		{
			"id": "load",
			"title": TURN_TITLES["load"],
			"prompt": (
				"O limite do barco hoje é %d kg e sobe %d kg por dia com a cheia. Os instrumentos "
				+ "pesam %d kg, e faltam embarcar %d caixas de %d kg. Em quantos dias tudo cabe no limite?"
			) % [today_kg, daily_kg, gear_kg, boxes, box_kg],
			"equation": "limite: %d kg, +%d kg por dia" % [today_kg, daily_kg],
			"answer": days,
			"unit": "dias",
			"options": RuleDraws.shuffled_options(days, [days - gear_kg / daily_kg, days + gear_kg / daily_kg], draw),
			"hint": (
				"Depois de t dias o limite é %d + %dt. Iguale ao peso das caixas mais os instrumentos."
				% [today_kg, daily_kg]
			),
			"explanation": (
				"%d + %dt = %d + %d × %d = %d. Então %dt = %d e t = %d dias."
				% [today_kg, daily_kg, gear_kg, boxes, box_kg, gear_kg + cargo_kg, daily_kg, daily_kg * days, days]
			),
		},
		{
			"id": "catch",
			"title": TURN_TITLES["catch"],
			"prompt": (
				"De %d peixes, %d%% eram pequenos e voltaram ao rio. O resto rendeu R$ %d: cada "
				+ "tucunaré a R$ %d e cada jaraqui a R$ %d. Quantos tucunarés foram vendidos?"
			) % [caught, released_pct, revenue, high_price, low_price],
			"equation": "tucunarés = x · jaraquis = y",
			"answer": tucunares,
			"unit": "peixes",
			"options": RuleDraws.shuffled_options(tucunares, [jaraquis, tucunares + 1, tucunares - 1], draw),
			"hint": (
				"Ache quantos peixes ficaram: isso é x + y. A outra equação é %dx + %dy = %d."
				% [high_price, low_price, revenue]
			),
			"explanation": (
				"Ficaram %d: x + y = %d. Trocando y por %d − x: %dx + %d(%d − x) = %d, "
				+ "então %sx = %d e x = %d."
			) % [
				kept, kept, kept, high_price, low_price, kept, revenue, coefficient,
				revenue - low_price * kept, tucunares,
			],
		},
		{
			"id": "trip",
			"title": TURN_TITLES["trip"],
			"prompt": (
				"O tanque tem %d L, e a viagem a v km/h gasta %dv litros. A sobra é repartida entre "
				+ "Garantido e Caprichoso em %d : %d, e o Garantido precisa de %d L. Qual é a maior velocidade possível?"
			) % [tank, liters_per_kmh, ratio_g, ratio_c, liters_g],
			"equation": "sobra = %d − %dv" % [tank, liters_per_kmh],
			"answer": max_speed,
			"unit": "km/h",
			"options": RuleDraws.shuffled_options(max_speed, [forgotten_share, max_speed - 3], draw),
			"hint": (
				"Se %d partes são %d L, ache a sobra inteira, com %d partes. Depois resolva %d − %dv ≥ sobra."
				% [ratio_g, liters_g, parts, tank, liters_per_kmh]
			),
			"explanation": (
				"Cada parte tem %d ÷ %d = %d L, e a sobra precisa de %d × %d = %d L. "
				+ "%d − %dv ≥ %d dá v ≤ %d km/h."
			) % [liters_g, ratio_g, per_part, parts, per_part, min_left, tank, liters_per_kmh, min_left, max_speed],
		},
	]
