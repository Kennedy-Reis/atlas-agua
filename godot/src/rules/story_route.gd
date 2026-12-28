class_name StoryRoute
extends RefCounted
## Story challenge calculations and original player copy.


static func generate(band: String, rng: Callable) -> Array:
	return _algebraic_route(rng) if band == GradeBands.EIGHTH_NINTH else _proportional_route(rng)


static func _algebraic_route(rng: Callable) -> Array:
	var pursuits: Array = [[1, 12, 18, 2], [1, 12, 16, 3], [1, 15, 20, 3], [1, 16, 20, 4], [2, 12, 18, 4]]
	var head_start_row: Array = RuleDraws.pick_array(rng, pursuits)
	var head_start: float = head_start_row[0]
	var own_speed: float = head_start_row[1]
	var chaser_speed: float = head_start_row[2]
	var caught_after: float = head_start_row[3]
	var liters_per_hour: float = RuleDraws.pick_number(rng, [4, 5, 6])
	var max_hours: float = RuleDraws.pick_number(rng, [5, 6, 8])
	var reserve: float = RuleDraws.pick_number(rng, [10, 12, 15])
	var tank: float = ((liters_per_hour * max_hours) + reserve)
	var trips: Array = [[60, 5], [60, 4], [72, 4], [80, 5]]
	var distance_row: Array = RuleDraws.pick_array(rng, trips)
	var distance: float = distance_row[0]
	var deadline: float = distance_row[1]
	var best_speed: float = (distance / deadline)
	var late_speed: float = (best_speed - 2)
	var fast_speed: float = (best_speed + RuleDraws.pick_number(rng, [3, 4]))
	var trip_liters: Callable = func(speed: float) -> String: return NumberFormat.decimal_br(((distance * speed) / 10.0))
	return [
		{
			"id": "tempo",
			"title": "Plano 1 · Quando a Veloz te alcança?",
			"prompt": (
				"Você sai %s h antes, a %s km/h. A Veloz do Rio vem atrás a %s km/h. Quantas horas depois de "
				+ "sair ela te alcança?"
			) % [NumberFormat.plain(head_start), NumberFormat.plain(own_speed), NumberFormat.plain(chaser_speed)],
			"equation": "você: %s km/h, %s h antes · Veloz: %s km/h" % [
				NumberFormat.plain(own_speed),
				NumberFormat.plain(head_start),
				NumberFormat.plain(chaser_speed),
			],
			"answer": caught_after,
			"unit": "h",
			"options": RuleDraws.shuffled_options(caught_after, [(caught_after + head_start), (caught_after - 1), (caught_after + 3)], rng),
			"hint": (
				"Depois de t horas, a Veloz andou %st e você, %s(t + %s). Ela alcança quando as distâncias são "
				+ "iguais."
			) % [NumberFormat.plain(chaser_speed), NumberFormat.plain(own_speed), NumberFormat.plain(head_start)],
			"explanation": "%st = %s(t + %s) dá %st = %s, então t = %s h. É o tempo que você tem para chegar antes dela." % [
				NumberFormat.plain(chaser_speed),
				NumberFormat.plain(own_speed),
				NumberFormat.plain(head_start),
				NumberFormat.plain((chaser_speed - own_speed)),
				NumberFormat.plain((own_speed * head_start)),
				NumberFormat.plain(caught_after),
			],
		},
		{
			"id": "tanque",
			"title": "Plano 2 · Combustível com reserva",
			"prompt": (
				"O tanque tem %s L e o motor gasta %s L por hora. Você precisa chegar com pelo menos %s L. Por "
				+ "quantas horas, no máximo, pode navegar?"
			) % [NumberFormat.plain(tank), NumberFormat.plain(liters_per_hour), NumberFormat.plain(reserve)],
			"equation": "tanque %s L · %s L/h · reserva ≥ %s L" % [
				NumberFormat.plain(tank),
				NumberFormat.plain(liters_per_hour),
				NumberFormat.plain(reserve),
			],
			"answer": max_hours,
			"unit": "h",
			"options": RuleDraws.shuffled_options(max_hours, [floori((tank / liters_per_hour)), (max_hours + 1), (max_hours - 1)], rng),
			"hint": "Depois de t horas sobram %s − %st litros. Isso precisa ser maior ou igual a %s." % [
				NumberFormat.plain(tank),
				NumberFormat.plain(liters_per_hour),
				NumberFormat.plain(reserve),
			],
			"explanation": "%s − %st ≥ %s dá %st ≤ %s, então t ≤ %s h. Sem contar a reserva, você ficaria à deriva." % [
				NumberFormat.plain(tank),
				NumberFormat.plain(liters_per_hour),
				NumberFormat.plain(reserve),
				NumberFormat.plain(liters_per_hour),
				NumberFormat.plain((tank - reserve)),
				NumberFormat.plain(max_hours),
			],
		},
		{
			"id": "rota",
			"title": "Plano 3 · A velocidade certa",
			"prompt": (
				"São %s km, e a chuva chega em %s h. A v km/h, o motor gasta v² ÷ 10 litros por hora. Qual "
				+ "velocidade chega a tempo gastando menos?"
			) % [NumberFormat.plain(distance), NumberFormat.plain(deadline)],
			"equation": "%s km · até %s h · v² ÷ 10 L/h" % [NumberFormat.plain(distance), NumberFormat.plain(deadline)],
			"answer": best_speed,
			"unit": "km/h",
			"options": RuleDraws.shuffled_options(best_speed, [late_speed, fast_speed], rng),
			"hint": (
				"Para cada velocidade, ache o tempo (%s ÷ v) e multiplique pelo gasto por hora. Descarte quem "
				+ "passa de %s h."
			) % [NumberFormat.plain(distance), NumberFormat.plain(deadline)],
			"explanation": (
				"A %s km/h a chuva chega antes. A %s km/h são %s h e %s L; a %s km/h, %s L. Pressa a mais só "
				+ "queima combustível."
			) % [
				NumberFormat.plain(late_speed),
				NumberFormat.plain(best_speed),
				NumberFormat.plain(deadline),
				(trip_liters.call(best_speed) as String),
				NumberFormat.plain(fast_speed),
				(trip_liters.call(fast_speed) as String),
			],
		},
	]


static func _proportional_route(rng: Callable) -> Array:
	var speed: float = RuleDraws.pick_number(rng, [8, 10, 12])
	var known_hours: float = RuleDraws.pick_number(rng, [2, 3])
	var known_km: float = (speed * known_hours)
	var hours: float = RuleDraws.pick_number(rng, [4, 5, 7])
	var distance: float = (speed * hours)
	var fractions: Array = [[3, 4], [2, 5], [5, 8]]
	var num_row: Array = RuleDraws.pick_array(rng, fractions)
	var num: float = num_row[0]
	var den: float = num_row[1]
	var tank: float = (den * RuleDraws.pick_number(rng, [10, 12, 15]))
	var used: float = ((tank * num) / den)
	var left: float = (tank - used)
	var main_routes: Array = [[36, 12], [48, 12], [60, 15]]
	var main_dist_row: Array = RuleDraws.pick_array(rng, main_routes)
	var main_dist: float = main_dist_row[0]
	var main_speed: float = main_dist_row[1]
	var main_hours: float = (main_dist / main_speed)
	var channel_distance: float = (main_dist / 2.0)
	var channel_speed: float = (6 if ((fmod(channel_distance, 6) == 0) and ((channel_distance / 6.0) > main_hours)) else 3)
	var channel_hours: float = (channel_distance / channel_speed)
	var saved_hours: float = (channel_hours - main_hours)
	var pursuits: Array = [[12, 16, 8], [12, 15, 9], [12, 18, 18], [10, 15, 20], [15, 20, 20]]
	var own_speed_row: Array = RuleDraws.pick_array(rng, pursuits)
	var own_speed: float = own_speed_row[0]
	var chaser_speed: float = own_speed_row[1]
	var gap_km: float = own_speed_row[2]
	var closing_speed: float = (chaser_speed - own_speed)
	var caught_after: float = (gap_km / closing_speed)
	return [
		{
			"id": "tempo",
			"title": "Plano 1 · Quanto tempo até a comunidade?",
			"prompt": (
				"Em %s horas, seu barco anda %s km. A comunidade fica a %s km. No mesmo ritmo, em quantas horas "
				+ "você chega?"
			) % [NumberFormat.plain(known_hours), NumberFormat.plain(known_km), NumberFormat.plain(distance)],
			"equation": "%s km → %s h · %s km → ? h" % [
				NumberFormat.plain(known_km),
				NumberFormat.plain(known_hours),
				NumberFormat.plain(distance),
			],
			"answer": hours,
			"unit": "h",
			"options": RuleDraws.shuffled_options(hours, [(hours + 1), (hours - 1), (hours + 2)], rng),
			"hint": "Ache quantos quilômetros o barco anda em 1 hora: %s ÷ %s." % [
				NumberFormat.plain(known_km),
				NumberFormat.plain(known_hours),
			],
			"explanation": "%s ÷ %s = %s km em cada hora. %s ÷ %s = %s horas no mesmo ritmo." % [
				NumberFormat.plain(known_km),
				NumberFormat.plain(known_hours),
				NumberFormat.plain(speed),
				NumberFormat.plain(distance),
				NumberFormat.plain(speed),
				NumberFormat.plain(hours),
			],
		},
		{
			"id": "tanque",
			"title": "Plano 2 · Fração do tanque",
			"prompt": "O tanque cheio tem %s litros. A viagem gasta %s/%s do tanque. Quantos litros sobram para a volta?" % [
				NumberFormat.plain(tank),
				NumberFormat.plain(num),
				NumberFormat.plain(den),
			],
			"equation": "%s − (%s/%s de %s) = ?" % [
				NumberFormat.plain(tank),
				NumberFormat.plain(num),
				NumberFormat.plain(den),
				NumberFormat.plain(tank),
			],
			"answer": left,
			"unit": "L",
			"options": RuleDraws.shuffled_options(left, [used, (left + (tank / den)), maxf(1, (left - (tank / den)))], rng),
			"hint": "Divida o tanque em %s partes iguais: cada parte tem %s litros. A viagem usa %s dessas partes." % [
				NumberFormat.plain(den),
				NumberFormat.plain((tank / den)),
				NumberFormat.plain(num),
			],
			"explanation": "%s/%s de %s L = %s L gastos. Sobram %s − %s = %s L. Fração é parte de um todo que você conhece." % [
				NumberFormat.plain(num),
				NumberFormat.plain(den),
				NumberFormat.plain(tank),
				NumberFormat.plain(used),
				NumberFormat.plain(tank),
				NumberFormat.plain(used),
				NumberFormat.plain(left),
			],
		},
		{
			"id": "rota",
			"title": "Plano 3 · O mais curto nem sempre é o mais rápido",
			"prompt": (
				"Rota do rio principal: %s km a %s km/h, a favor da correnteza. Rota do furo: só %s km, mas "
				+ "contra a correnteza o barco anda a %s km/h. Quantas horas a mais o furo demora?"
			) % [
				NumberFormat.plain(main_dist),
				NumberFormat.plain(main_speed),
				NumberFormat.plain(channel_distance),
				NumberFormat.plain(channel_speed),
			],
			"equation": "(%s ÷ %s) − (%s ÷ %s) = ?" % [
				NumberFormat.plain(channel_distance),
				NumberFormat.plain(channel_speed),
				NumberFormat.plain(main_dist),
				NumberFormat.plain(main_speed),
			],
			"answer": saved_hours,
			"unit": "h",
			"options": RuleDraws.shuffled_options(saved_hours, [(saved_hours + 1), maxf(1, (saved_hours - 1)), channel_hours], rng),
			"hint": "Calcule o tempo de cada rota separado: rio principal %s ÷ %s; furo %s ÷ %s. Depois compare." % [
				NumberFormat.plain(main_dist),
				NumberFormat.plain(main_speed),
				NumberFormat.plain(channel_distance),
				NumberFormat.plain(channel_speed),
			],
			"explanation": (
				"Rio principal: %s ÷ %s = %s h. Furo: %s ÷ %s = %s h. O furo tem metade da distância e demora %s "
				+ "h a mais: o mais curto nem sempre é o mais rápido."
			) % [
				NumberFormat.plain(main_dist),
				NumberFormat.plain(main_speed),
				NumberFormat.plain(main_hours),
				NumberFormat.plain(channel_distance),
				NumberFormat.plain(channel_speed),
				NumberFormat.plain(channel_hours),
				NumberFormat.plain(saved_hours),
			],
		},
		{
			"id": "perseguicao",
			"title": "Plano 4 · Quando a Veloz te alcança?",
			"prompt": (
				"Você navega a %s km/h. A Veloz do Rio está %s km atrás, a %s km/h. Se ninguém mudar o ritmo, em "
				+ "quantas horas ela te alcança?"
			) % [NumberFormat.plain(own_speed), NumberFormat.plain(gap_km), NumberFormat.plain(chaser_speed)],
			"equation": "%s km ÷ (%s − %s) km/h = ?" % [
				NumberFormat.plain(gap_km),
				NumberFormat.plain(chaser_speed),
				NumberFormat.plain(own_speed),
			],
			"answer": caught_after,
			"unit": "h",
			"options": RuleDraws.shuffled_options(caught_after, [closing_speed, (caught_after + 1), (caught_after - 1)], rng),
			"hint": "Em 1 hora ela anda %s km e você, %s km. Veja quantos quilômetros ela tira da distância a cada hora." % [
				NumberFormat.plain(chaser_speed),
				NumberFormat.plain(own_speed),
			],
			"explanation": (
				"%s − %s = %s km a menos por hora. %s ÷ %s = %s horas. É o tempo que você tem para chegar antes "
				+ "dela."
			) % [
				NumberFormat.plain(chaser_speed),
				NumberFormat.plain(own_speed),
				NumberFormat.plain(closing_speed),
				NumberFormat.plain(gap_km),
				NumberFormat.plain(closing_speed),
				NumberFormat.plain(caught_after),
			],
		},
	]
