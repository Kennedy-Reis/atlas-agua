class_name StoryFair
extends RefCounted
## Story challenge calculations and original player copy.


static func generate(band: String, rng: Callable) -> Array:
	return _algebraic_deals(rng) if band == GradeBands.EIGHTH_NINTH else _proportional_deals(rng)


static func _proportional_deals(rng: Callable) -> Array:
	var known_qty: float = RuleDraws.pick_number(rng, [2, 3])
	var wanted_qty: float = RuleDraws.pick_number(rng, [4, 5, 6])
	var unit_price: float = RuleDraws.pick_number(rng, [6, 7, 8, 9])
	var known_price: float = (known_qty * unit_price)
	var wanted_price: float = (wanted_qty * unit_price)
	var fractions: Array = [[3, 4], [2, 3], [2, 5], [3, 5]]
	var num_row: Array = RuleDraws.pick_array(rng, fractions)
	var num: float = num_row[0]
	var den: float = num_row[1]
	var part_price: float = RuleDraws.pick_number(rng, [6, 7, 8, 9])
	var whole_price: float = (den * part_price)
	var fraction_price: float = (num * part_price)
	var sacks: float = RuleDraws.pick_number(rng, [2, 3, 4])
	var cost: float = RuleDraws.pick_number(rng, [40, 60, 80])
	var pct: float = RuleDraws.pick_number(rng, [10, 20, 25, 30])
	var profit: float = ((cost * pct) / 100.0)
	var sale_price: float = (cost + profit)
	return [
		{
			"id": "proporcao",
			"title": "Negócio 1 · O mesmo preço por cesta",
			"emoji": "🧺",
			"itemName": "cestas de açaí",
			"objects": wanted_qty,
			"objectLabel": "cesta",
			"prompt": "%s cestas de açaí custam R$ %s. Um comprador quer %s, pelo mesmo preço cada. Quanto ele paga?" % [
				NumberFormat.plain(known_qty),
				NumberFormat.plain(known_price),
				NumberFormat.plain(wanted_qty),
			],
			"equation": "%s → R$ %s · %s → ?" % [
				NumberFormat.plain(known_qty),
				NumberFormat.plain(known_price),
				NumberFormat.plain(wanted_qty),
			],
			"answer": wanted_price,
			"unit": "R$",
			"options": RuleDraws.shuffled_options(wanted_price, [((known_price + wanted_qty) - known_qty), (wanted_price + unit_price), (wanted_price - unit_price)], rng),
			"hint": "Ache primeiro o preço de uma cesta: R$ %s ÷ %s." % [
				NumberFormat.plain(known_price),
				NumberFormat.plain(known_qty),
			],
			"explanation": "Uma cesta: R$ %s ÷ %s = R$ %s. Então %s × R$ %s = R$ %s." % [
				NumberFormat.plain(known_price),
				NumberFormat.plain(known_qty),
				NumberFormat.plain(unit_price),
				NumberFormat.plain(wanted_qty),
				NumberFormat.plain(unit_price),
				NumberFormat.plain(wanted_price),
			],
		},
		{
			"id": "fracao",
			"title": "Negócio 2 · Só uma parte do paneiro",
			"emoji": "🥣",
			"itemName": "partes de cupuaçu",
			"objects": den,
			"objectLabel": "parte",
			"prompt": (
				"O paneiro inteiro de cupuaçu custa R$ %s. Ele foi repartido em %s partes iguais, e a cliente "
				+ "leva %s/%s. Quanto ela paga?"
			) % [NumberFormat.plain(whole_price), NumberFormat.plain(den), NumberFormat.plain(num), NumberFormat.plain(den)],
			"equation": "%s/%s de R$ %s = ?" % [
				NumberFormat.plain(num),
				NumberFormat.plain(den),
				NumberFormat.plain(whole_price),
			],
			"answer": fraction_price,
			"unit": "R$",
			"options": RuleDraws.shuffled_options(fraction_price, [(whole_price - fraction_price), part_price, (fraction_price + part_price)], rng),
			"hint": "Cada parte custa R$ %s ÷ %s. A cliente leva %s partes." % [
				NumberFormat.plain(whole_price),
				NumberFormat.plain(den),
				NumberFormat.plain(num),
			],
			"explanation": "R$ %s ÷ %s = R$ %s por parte. %s × R$ %s = R$ %s." % [
				NumberFormat.plain(whole_price),
				NumberFormat.plain(den),
				NumberFormat.plain(part_price),
				NumberFormat.plain(num),
				NumberFormat.plain(part_price),
				NumberFormat.plain(fraction_price),
			],
		},
		{
			"id": "porcentagem",
			"title": "Negócio 3 · Lucro justo",
			"emoji": "🌰",
			"itemName": "sacos de castanha",
			"objects": sacks,
			"objectLabel": "saco",
			"prompt": (
				"A Dona Raimunda pagou R$ %s por %s sacos de castanha e quer ganhar %s%% sobre esse custo. Por "
				+ "quanto ela vende todos?"
			) % [NumberFormat.plain(cost), NumberFormat.plain(sacks), NumberFormat.plain(pct)],
			"equation": "R$ %s + %s%% de R$ %s = ?" % [
				NumberFormat.plain(cost),
				NumberFormat.plain(pct),
				NumberFormat.plain(cost),
			],
			"answer": sale_price,
			"unit": "R$",
			"options": RuleDraws.shuffled_options(sale_price, [(cost + pct), profit, (sale_price + 5)], rng),
			"hint": "Ache %s%% de R$ %s: 10%% é dividir por 10. Depois some ao custo." % [
				NumberFormat.plain(pct),
				NumberFormat.plain(cost),
			],
			"explanation": "%s%% de R$ %s = R$ %s de lucro. R$ %s + R$ %s = R$ %s." % [
				NumberFormat.plain(pct),
				NumberFormat.plain(cost),
				NumberFormat.plain(profit),
				NumberFormat.plain(cost),
				NumberFormat.plain(profit),
				NumberFormat.plain(sale_price),
			],
		},
	]


static func _algebraic_deals(rng: Callable) -> Array:
	var margin: float = RuleDraws.pick_number(rng, [4, 5, 6])
	var baskets: float = RuleDraws.pick_number(rng, [9, 12, 15])
	var buy_price: float = RuleDraws.pick_number(rng, [7, 8, 10])
	var sell_price: float = (buy_price + margin)
	var fixed_cost: float = (margin * baskets)
	var acai_price: float = RuleDraws.pick_number(rng, [7, 8, 9, 11])
	var cupuacu_price: float = RuleDraws.pick_number(rng, [5, 6, 10])
	var quantities: Array = [[2, 1, 1], [3, 1, 1], [3, 1, 2], [4, 2, 1]]
	var acai_a_row: Array = RuleDraws.pick_array(rng, quantities)
	var acai_a: float = acai_a_row[0]
	var acai_b: float = acai_a_row[1]
	var cupuacu: float = acai_a_row[2]
	var total_a: float = ((acai_a * acai_price) + (cupuacu * cupuacu_price))
	var total_b: float = ((acai_b * acai_price) + (cupuacu * cupuacu_price))
	var jars: Callable = func(acai: float) -> String: return "%s %s de açaí e %s de cupuaçu" % [
		NumberFormat.plain(acai),
		("pote" if (acai == 1) else "potes"),
		NumberFormat.plain(cupuacu),
	]
	var best_price: float = RuleDraws.pick_number(rng, [8, 10, 12])
	var lost_per_real: float = RuleDraws.pick_number(rng, [1, 2])
	var low_price: float = (best_price - RuleDraws.pick_number(rng, [2, 3]))
	var high_price: float = (best_price + 4)
	var sales_at: Callable = func(price: float) -> float: return (lost_per_real * ((2 * best_price) - price))
	var revenue_text: Callable = func(price: float) -> String: return "R$ %s × %s = R$ %s" % [
		NumberFormat.plain(price),
		NumberFormat.plain((sales_at.call(price) as float)),
		NumberFormat.plain((price * (sales_at.call(price) as float))),
	]
	return [
		{
			"id": "equacao",
			"title": "Negócio 1 · Quando a banca se paga?",
			"emoji": "🧺",
			"itemName": "cestas de açaí",
			"objects": 0,
			"objectLabel": "cesta",
			"prompt": (
				"A banca custa R$ %s por dia. A Dona Raimunda compra a cesta de açaí por R$ %s e vende por R$ "
				+ "%s. Quantas cestas precisa vender para pagar a banca?"
			) % [NumberFormat.plain(fixed_cost), NumberFormat.plain(buy_price), NumberFormat.plain(sell_price)],
			"equation": "banca R$ %s · cesta R$ %s → R$ %s" % [
				NumberFormat.plain(fixed_cost),
				NumberFormat.plain(buy_price),
				NumberFormat.plain(sell_price),
			],
			"answer": baskets,
			"unit": "cestas",
			"options": RuleDraws.shuffled_options(baskets, [ceili((fixed_cost / sell_price)), (baskets + 3), ceili((fixed_cost / buy_price))], rng),
			"hint": "Com x cestas, o ganho é (%s − %s)x. Iguale esse ganho ao custo da banca." % [
				NumberFormat.plain(sell_price),
				NumberFormat.plain(buy_price),
			],
			"explanation": "%sx = %s, então x = %s cestas. Da próxima em diante, é lucro." % [
				NumberFormat.plain(margin),
				NumberFormat.plain(fixed_cost),
				NumberFormat.plain(baskets),
			],
		},
		{
			"id": "sistema",
			"title": "Negócio 2 · Duas compras, dois preços",
			"emoji": "🥣",
			"itemName": "potes",
			"objects": 0,
			"objectLabel": "pote",
			"prompt": "Uma cliente levou %s por R$ %s. Outra levou %s por R$ %s. Quanto custa um pote de açaí?" % [
				(jars.call(acai_a) as String),
				NumberFormat.plain(total_a),
				(jars.call(acai_b) as String),
				NumberFormat.plain(total_b),
			],
			"equation": "açaí = x · cupuaçu = y",
			"answer": acai_price,
			"unit": "R$",
			"options": RuleDraws.shuffled_options(acai_price, [cupuacu_price, (total_a - total_b), (acai_price + 2)], rng),
			"hint": "Escreva uma equação para cada compra. O cupuaçu é igual nas duas: subtraia uma da outra.",
			"explanation": "Subtraindo as compras: %sx = %s − %s = %s, então x = R$ %s. O cupuaçu sai a R$ %s." % [
				NumberFormat.plain(("" if ((acai_a - acai_b) == 1) else (acai_a - acai_b))),
				NumberFormat.plain(total_a),
				NumberFormat.plain(total_b),
				NumberFormat.plain((total_a - total_b)),
				NumberFormat.plain(acai_price),
				NumberFormat.plain(cupuacu_price),
			],
		},
		{
			"id": "otimizacao",
			"title": "Negócio 3 · O preço que rende mais",
			"emoji": "🌰",
			"itemName": "sacos de castanha",
			"objects": 0,
			"objectLabel": "saco",
			"prompt": (
				"A R$ %s, ela vende %s sacos de castanha. Cada R$ 1 a mais no preço tira %s %s da venda. Qual "
				+ "destes preços traz a maior receita?"
			) % [
				NumberFormat.plain(low_price),
				NumberFormat.plain((sales_at.call(low_price) as float)),
				NumberFormat.plain(lost_per_real),
				("saco" if (lost_per_real == 1) else "sacos"),
			],
			"equation": "receita = preço × quantidade",
			"answer": best_price,
			"unit": "R$",
			"options": RuleDraws.shuffled_options(best_price, [low_price, high_price], rng),
			"hint": "Subindo x reais, a receita é (%s + x) × (%s − %sx). Calcule para cada preço." % [
				NumberFormat.plain(low_price),
				NumberFormat.plain((sales_at.call(low_price) as float)),
				NumberFormat.plain(("" if (lost_per_real == 1) else lost_per_real)),
			],
			"explanation": "%s; %s; %s. Nem o mais barato nem o mais caro: o meio rende mais." % [
				(revenue_text.call(low_price) as String),
				(revenue_text.call(best_price) as String),
				(revenue_text.call(high_price) as String),
			],
		},
	]
