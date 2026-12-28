class_name StoryFestival
extends RefCounted
## Story challenge calculations and original player copy.


static func generate(band: String, rng: Callable) -> Array:
	return _algebraic_festival(rng) if band == GradeBands.EIGHTH_NINTH else _proportional_festival(rng)


static func _algebraic_festival(rng: Callable) -> Array:
	var share: float = RuleDraws.pick_number(rng, [36, 40, 48, 60])
	var fabric: float = (share * 2.5)
	var rope: float = RuleDraws.pick_number(rng, [60, 84, 96, 120])
	var best_width: float = (rope / 4.0)
	var square_width: float = (rope / 3.0)
	var narrow_width: float = (rope / 6.0)
	var area_text: Callable = func(width: float) -> String: return "%s × %s = %s m²" % [
		NumberFormat.plain(width),
		NumberFormat.plain((rope - (2 * width))),
		NumberFormat.plain((width * (rope - (2 * width)))),
	]
	var ratios: Array = [[5, 3], [7, 5], [5, 4]]
	var ratio_g_row: Array = RuleDraws.pick_array(rng, ratios)
	var ratio_g: float = ratio_g_row[0]
	var ratio_c: float = ratio_g_row[1]
	var parts: float = (ratio_g + ratio_c)
	var per_part: float = RuleDraws.pick_number(rng, [12, 15, 20])
	var reserve: float = RuleDraws.pick_number(rng, [10, 15, 25])
	var kits: float = ((parts * per_part) + reserve)
	var kits_g: float = (ratio_g * per_part)
	var kits_c: float = (ratio_c * per_part)
	return [
		{
			"id": "divisao",
			"title": "Festa 1 · Tecido para os bois e para a praça",
			"prompt": (
				"Chegaram %s metros de tecido. Garantido e Caprichoso recebem a mesma quantidade, e a praça usa "
				+ "metade do que um boi recebe. Quantos metros vão para cada boi?"
			) % [NumberFormat.plain(fabric)],
			"equation": "cada boi: x · praça: metade de x · total: %s m" % [NumberFormat.plain(fabric)],
			"answer": share,
			"unit": "m",
			"options": RuleDraws.shuffled_options(share, [(fabric / 2.0), NumberFormat.js_round((fabric / 3.0)), (share / 2.0)], rng),
			"hint": "Some as três partes em função de x e iguale ao total de tecido.",
			"explanation": "x + x + x/2 = %s, ou seja, 2,5x = %s e x = %s m para cada boi. A praça fica com %s m." % [
				NumberFormat.plain(fabric),
				NumberFormat.plain(fabric),
				NumberFormat.plain(share),
				NumberFormat.plain((share / 2.0)),
			],
		},
		{
			"id": "area",
			"title": "Festa 2 · A maior praça com a mesma corda",
			"prompt": (
				"São %s m de corda para cercar uma praça retangular na beira do rio. O lado do rio fica sem "
				+ "corda. Que largura x, do rio até o fundo, dá a maior área?"
			) % [NumberFormat.plain(rope)],
			"equation": "2 larguras + 1 comprimento = %s m" % [NumberFormat.plain(rope)],
			"answer": best_width,
			"unit": "m",
			"options": RuleDraws.shuffled_options(best_width, [square_width, narrow_width], rng),
			"hint": "O comprimento é %s − 2x, e a área é x(%s − 2x). Calcule para cada largura." % [
				NumberFormat.plain(rope),
				NumberFormat.plain(rope),
			],
			"explanation": "%s; %s; %s. Mesma corda, áreas diferentes: aqui o quadrado não é o maior." % [
				(area_text.call(narrow_width) as String),
				(area_text.call(best_width) as String),
				(area_text.call(square_width) as String),
			],
		},
		{
			"id": "proporcional",
			"title": "Festa 3 · Igual e justo nem sempre são a mesma conta",
			"prompt": (
				"São %s kits de lanche. Separe %s de reserva e reparta o resto na proporção dos brincantes: %s "
				+ "do Garantido e %s do Caprichoso. Quantos vão para o Garantido?"
			) % [
				NumberFormat.plain(kits),
				NumberFormat.plain(reserve),
				NumberFormat.plain((ratio_g * 20)),
				NumberFormat.plain((ratio_c * 20)),
			],
			"equation": "%s kits · reserva %s · %s : %s" % [
				NumberFormat.plain(kits),
				NumberFormat.plain(reserve),
				NumberFormat.plain((ratio_g * 20)),
				NumberFormat.plain((ratio_c * 20)),
			],
			"answer": kits_g,
			"unit": "kits",
			"options": RuleDraws.shuffled_options(kits_g, [NumberFormat.js_round(((kits * ratio_g) / parts)), kits_c, NumberFormat.js_round(((kits - reserve) / 2.0))], rng),
			"hint": "Simplifique %s : %s. Se cada parte vale k, some as partes e a reserva para dar %s." % [
				NumberFormat.plain((ratio_g * 20)),
				NumberFormat.plain((ratio_c * 20)),
				NumberFormat.plain(kits),
			],
			"explanation": "%sk + %sk + %s = %s dá k = %s. Garantido %s × %s = %s kits, Caprichoso %s × %s = %s kits." % [
				NumberFormat.plain(ratio_g),
				NumberFormat.plain(ratio_c),
				NumberFormat.plain(reserve),
				NumberFormat.plain(kits),
				NumberFormat.plain(per_part),
				NumberFormat.plain(ratio_g),
				NumberFormat.plain(per_part),
				NumberFormat.plain(kits_g),
				NumberFormat.plain(ratio_c),
				NumberFormat.plain(per_part),
				NumberFormat.plain(kits_c),
			],
		},
	]


static func _proportional_festival(rng: Callable) -> Array:
	var fabric: float = RuleDraws.pick_number(rng, [80, 120, 160, 200])
	var flags_pct: float = RuleDraws.pick_number(rng, [10, 20, 25, 30])
	var flags: float = ((fabric * flags_pct) / 100.0)
	var fabric_per_group: float = ((fabric - flags) / 2.0)
	var width: float = RuleDraws.pick_number(rng, [12, 15, 18])
	var square_length: float = RuleDraws.pick_number(rng, [20, 24, 28])
	var full_area: float = (width * square_length)
	var crowd_fractions: Array = [[2, 3], [3, 4], [1, 4]]
	var crowd_num_row: Array = RuleDraws.pick_array(rng, crowd_fractions)
	var crowd_num: float = crowd_num_row[0]
	var crowd_den: float = crowd_num_row[1]
	var crowd_area: float = ((full_area * crowd_num) / crowd_den)
	var ratios: Array = [[3, 2], [2, 1], [3, 1]]
	var ratio_g_row: Array = RuleDraws.pick_array(rng, ratios)
	var ratio_g: float = ratio_g_row[0]
	var ratio_c: float = ratio_g_row[1]
	var per_part: float = RuleDraws.pick_number(rng, [10, 12, 15])
	var kits: float = ((ratio_g + ratio_c) * per_part)
	var garantido_kits: float = (ratio_g * per_part)
	var caprichoso_kits: float = (ratio_c * per_part)
	var garantido_players: float = (ratio_g * 20)
	var caprichoso_players: float = (ratio_c * 20)
	return [
		{
			"id": "divisao",
			"title": "Festa 1 · Tecido para os dois bois",
			"prompt": (
				"Chegaram %s metros de tecido. %s%% viram bandeiras da praça, e o resto é dividido igualmente "
				+ "entre Garantido e Caprichoso. Quantos metros vão para cada boi?"
			) % [NumberFormat.plain(fabric), NumberFormat.plain(flags_pct)],
			"equation": "(%s − %s%% de %s) ÷ 2 = ?" % [
				NumberFormat.plain(fabric),
				NumberFormat.plain(flags_pct),
				NumberFormat.plain(fabric),
			],
			"answer": fabric_per_group,
			"unit": "m",
			"options": RuleDraws.shuffled_options(fabric_per_group, [(fabric / 2.0), (fabric - flags), (fabric_per_group - 4)], rng),
			"hint": "Ache %s%% de %s e tire do total. Só depois divida entre os dois bois." % [
				NumberFormat.plain(flags_pct),
				NumberFormat.plain(fabric),
			],
			"explanation": "%s%% de %s = %s m de bandeiras. (%s − %s) ÷ 2 = %s m para cada boi." % [
				NumberFormat.plain(flags_pct),
				NumberFormat.plain(fabric),
				NumberFormat.plain(flags),
				NumberFormat.plain(fabric),
				NumberFormat.plain(flags),
				NumberFormat.plain(fabric_per_group),
			],
		},
		{
			"id": "area",
			"title": "Festa 2 · O espaço das torcidas",
			"prompt": (
				"A praça mede %s m por %s m. As torcidas ocupam %s/%s da área. Quantos metros quadrados são das "
				+ "torcidas?"
			) % [
				NumberFormat.plain(square_length),
				NumberFormat.plain(width),
				NumberFormat.plain(crowd_num),
				NumberFormat.plain(crowd_den),
			],
			"equation": "%s/%s de (%s × %s) = ?" % [
				NumberFormat.plain(crowd_num),
				NumberFormat.plain(crowd_den),
				NumberFormat.plain(square_length),
				NumberFormat.plain(width),
			],
			"answer": crowd_area,
			"unit": "m²",
			"options": RuleDraws.shuffled_options(crowd_area, [full_area, (full_area - crowd_area), ((square_length + width) * 2)], rng),
			"hint": "Calcule a área inteira, %s × %s, e divida em %s partes iguais." % [
				NumberFormat.plain(square_length),
				NumberFormat.plain(width),
				NumberFormat.plain(crowd_den),
			],
			"explanation": "%s × %s = %s m². %s/%s de %s = %s m² para as torcidas." % [
				NumberFormat.plain(square_length),
				NumberFormat.plain(width),
				NumberFormat.plain(full_area),
				NumberFormat.plain(crowd_num),
				NumberFormat.plain(crowd_den),
				NumberFormat.plain(full_area),
				NumberFormat.plain(crowd_area),
			],
		},
		{
			"id": "proporcional",
			"title": "Festa 3 · Igual e justo nem sempre são a mesma conta",
			"prompt": (
				"São %s kits de lanche para os brincantes: o Garantido traz %s brincantes e o Caprichoso, %s. "
				+ "Repartindo na proporção dos brincantes, quantos kits vão para o Garantido?"
			) % [NumberFormat.plain(kits), NumberFormat.plain(garantido_players), NumberFormat.plain(caprichoso_players)],
			"equation": "%s × %s/%s = ?" % [
				NumberFormat.plain(kits),
				NumberFormat.plain(ratio_g),
				NumberFormat.plain((ratio_g + ratio_c)),
			],
			"answer": garantido_kits,
			"unit": "kits",
			"options": RuleDraws.shuffled_options(garantido_kits, [NumberFormat.js_round((kits / 2.0)), caprichoso_kits, (garantido_kits + per_part)], rng),
			"hint": "A proporção é %s para %s: são %s partes iguais de %s kits. O Garantido fica com %s partes." % [
				NumberFormat.plain(ratio_g),
				NumberFormat.plain(ratio_c),
				NumberFormat.plain((ratio_g + ratio_c)),
				NumberFormat.plain(per_part),
				NumberFormat.plain(ratio_g),
			],
			"explanation": (
				"%s kits em %s partes de %s: Garantido %s × %s = %s kits, Caprichoso %s × %s = %s kits. Metade "
				+ "para cada um seria igual, mas não justo: quem traz mais gente precisa de mais lanche."
			) % [
				NumberFormat.plain(kits),
				NumberFormat.plain((ratio_g + ratio_c)),
				NumberFormat.plain(per_part),
				NumberFormat.plain(ratio_g),
				NumberFormat.plain(per_part),
				NumberFormat.plain(garantido_kits),
				NumberFormat.plain(ratio_c),
				NumberFormat.plain(per_part),
				NumberFormat.plain(caprichoso_kits),
			],
		},
	]
