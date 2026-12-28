class_name MathEngine
extends RefCounted
## Port of generateCobraGrandeQuestions from src/data/mathEngine.ts.
##
## Every random draw happens in the same order as in the TypeScript version, so
## one sequence of draws gives the same questions in both. The golden vectors in
## tests/golden check it: change both sides together and generate them again.
##
## `rng` is a Callable that returns a float in [0, 1).


static func generate(band: String, level: int, rng: Callable = random_draw) -> Array[MathQuestion]:
	if band == GradeBands.SIXTH_SEVENTH:
		return _proportional(level, rng)
	return _algebraic(level, rng)


static func random_draw() -> float:
	# randf() includes 1.0, which would index past the end of a list.
	return minf(randf(), 0.999999)


static func _draw(rng: Callable) -> float:
	var value: float = rng.call()
	return value


static func _rand_int(rng: Callable, low: int, high: int) -> int:
	return low + floori(_draw(rng) * (high - low + 1))


static func _pick(rng: Callable, items: Array[float]) -> float:
	return items[floori(_draw(rng) * items.size())]


static func _shuffle_numbers(rng: Callable, items: Array[float]) -> Array[float]:
	var copy: Array[float] = items.duplicate()
	for i: int in range(copy.size() - 1, 0, -1):
		var j: int = floori(_draw(rng) * (i + 1))
		var held: float = copy[i]
		copy[i] = copy[j]
		copy[j] = held
	return copy


static func _label_options(
	rng: Callable, correct: String, wrong: Array[String]
) -> MathQuestion.OptionSet:
	var labels: Array[String] = [correct]
	labels.append_array(wrong)
	for i: int in range(labels.size() - 1, 0, -1):
		var j: int = floori(_draw(rng) * (i + 1))
		var held: String = labels[i]
		labels[i] = labels[j]
		labels[j] = held
	var built: MathQuestion.OptionSet = MathQuestion.OptionSet.new()
	built.labels = PackedStringArray(labels)
	built.correct_index = labels.find(correct)
	return built


## Three shuffled options: the right one can land in any position.
static func _number_options(
	rng: Callable, correct: float, distractors: Array[float], format: Callable
) -> MathQuestion.OptionSet:
	var values: Array[float] = [correct]
	for candidate: float in _shuffle_numbers(rng, distractors):
		if values.size() >= 3:
			break
		if candidate > 0.0 and not values.has(candidate):
			values.append(candidate)
	var bump: float = 2.0
	while values.size() < 3:
		if not values.has(correct + bump):
			values.append(correct + bump)
		bump += 1.0
	var labels: Array[String] = []
	for value: float in values:
		var label: String = format.call(value)
		labels.append(label)
	var right: String = labels.pop_front()
	return _label_options(rng, right, labels)


static func _question(
	id: String, stage_title: String, folklore_prompt: String, question: String
) -> MathQuestion:
	var built: MathQuestion = MathQuestion.new()
	built.id = id
	built.stage_title = stage_title
	built.folklore_prompt = folklore_prompt
	built.question = question
	return built


## 6th-7th: proportion, fraction of a whole and percentage increase.
static func _proportional(level: int, rng: Callable) -> Array[MathQuestion]:
	var base_min: float = _pick(rng, [20.0, 30.0])
	var base_km: float = 2.0 if level == 3 else _pick(rng, [2.0, 3.0])
	var factors: Array[float] = [1.5, 2.5, 3.5]
	if level == 1:
		factors = [2.0, 3.0]
	elif level == 2:
		factors = [3.0, 4.0, 5.0]
	var factor: float = _pick(rng, factors)
	var target_min: float = base_min * factor
	var target_km: float = base_km * factor

	var fractions: Array[Vector2i] = [
		Vector2i(3, 4), Vector2i(2, 5), Vector2i(3, 8), Vector2i(5, 6)
	]
	if level == 1:
		fractions = [Vector2i(1, 4), Vector2i(3, 4), Vector2i(2, 3)]
	var fraction: Vector2i = fractions[floori(_draw(rng) * fractions.size())]
	var num: int = fraction.x
	var den: int = fraction.y
	var part_m: int = _rand_int(rng, 3, 6 if level == 1 else 12)
	var total_m: int = den * part_m
	var lit_m: int = num * part_m
	var dark_m: int = total_m - lit_m

	var flow_base: float = _pick(rng, [80.0, 100.0, 120.0, 140.0, 160.0, 180.0, 200.0])
	var percents: Array[float] = [15.0, 25.0, 35.0, 45.0]
	if level == 1:
		percents = [10.0, 20.0, 50.0]
	elif level == 2:
		percents = [10.0, 20.0, 25.0, 30.0]
	var pct: float = _pick(rng, percents)
	var increase: float = flow_base * pct / 100.0
	var flood: float = flow_base + increase

	var km_options: MathQuestion.OptionSet = _number_options(
		rng,
		target_km,
		[base_km + target_min - base_min, target_km + base_km, target_km - 1.0],
		func(v: float) -> String: return "%s km" % NumberFormat.decimal_br(v)
	)
	var dark_options: MathQuestion.OptionSet = _number_options(
		rng,
		dark_m,
		[float(lit_m), float(part_m), float(total_m - num)],
		func(v: float) -> String: return "%s m" % NumberFormat.whole(v)
	)
	var flood_options: MathQuestion.OptionSet = _number_options(
		rng,
		flood,
		[flow_base + pct, flow_base + increase / 2.0, increase],
		func(v: float) -> String: return "%s mil m³/s" % NumberFormat.decimal_br(v)
	)

	var base_min_text: String = NumberFormat.whole(base_min)
	var base_km_text: String = NumberFormat.whole(base_km)
	var target_min_text: String = NumberFormat.decimal_br(target_min)
	var flow_text: String = NumberFormat.whole(flow_base)
	var pct_text: String = NumberFormat.whole(pct) + "%"

	var q1: MathQuestion = _question(
		"cg_1",
		"Anel 1 · O ritmo da correnteza",
		"Uma folha de vitória-régia desce o Solimões sempre no mesmo ritmo.",
		"No mesmo ritmo, quantos quilômetros a folha desce em %s minutos?" % target_min_text
	)
	q1.data_card = [
		PackedStringArray(["Em %s min" % base_min_text, "%s km" % base_km_text]),
		PackedStringArray(["Em %s min" % target_min_text, "? km"]),
	]
	q1.set_options(km_options)
	q1.hint_level_1 = (
		"Quantas vezes %s minutos cabem em %s minutos?" % [base_min_text, target_min_text]
	)
	q1.hint_level_2 = (
		"Tempo e distância crescem juntos: multiplique os %s km pelo mesmo número que leva %s até %s."
		% [base_km_text, base_min_text, target_min_text]
	)
	q1.success_note = "Mesmo ritmo, mesma proporção: o tempo e a distância foram multiplicados pelo mesmo número."

	var q2: MathQuestion = _question(
		"cg_2",
		"Anel 2 · As escamas acesas",
		"A Boiúna mede %d m, e %d/%d do corpo dela já brilham." % [total_m, num, den],
		"Quantos metros do corpo ainda estão apagados?"
	)
	q2.data_card = [
		PackedStringArray(["Corpo inteiro", "%d m" % total_m]),
		PackedStringArray(["Parte acesa", "%d/%d" % [num, den]]),
	]
	q2.set_options(dark_options)
	q2.hint_level_1 = "Divida %d m em %d partes iguais." % [total_m, den]
	q2.hint_level_2 = (
		"Se %d das %d partes brilham, conte quantas faltam e junte os metros delas." % [num, den]
	)
	q2.success_note = "A fração apagada é o que falta para completar o corpo inteiro."

	var q3: MathQuestion = _question(
		"cg_3",
		"Anel 3 · Vazão na cheia",
		"Na cheia, a vazão medida pela Boiúna sobe %s em relação à média." % pct_text,
		"Qual é a vazão no pico da cheia?"
	)
	q3.data_card = [
		PackedStringArray(["Vazão média", "%s mil m³/s" % flow_text]),
		PackedStringArray(["Aumento na cheia", "+%s" % pct_text]),
	]
	q3.set_options(flood_options)
	q3.hint_level_1 = (
		"Primeiro ache quanto é %s de %s; 10%% é só dividir por 10." % [pct_text, flow_text]
	)
	q3.hint_level_2 = (
		"Calcule o aumento (%s de %s) e depois some esse aumento à vazão média de %s."
		% [pct_text, flow_text, flow_text]
	)
	q3.success_note = "Os três anéis da Cobra Grande brilham: a porcentagem foi calculada sobre a vazão média."
	return [q1, q2, q3]


## 8th-9th: choose the function, find where two functions meet and solve a system.
static func _algebraic(level: int, rng: Callable) -> Array[MathQuestion]:
	# Level 1 always rises and takes no draw here.
	var rising: bool = level == 1 or _draw(rng) < 0.5
	var start: int = roundi(_pick(rng, [90.0, 120.0, 150.0, 180.0]))
	var rate: int = _rand_int(rng, 3, 9)
	var sign_text: String = "+" if rising else "−"
	var wrong_sign: String = "−" if rising else "+"
	var function_options: MathQuestion.OptionSet = _label_options(
		rng,
		"h = %d %s %dt" % [start, sign_text, rate],
		["h = %d %s %dt" % [rate, sign_text, start], "h = %d %s %dt" % [start, wrong_sign, rate]]
	)

	var day_choices: Array[float] = [9.0, 12.0, 15.0]
	if level == 1:
		day_choices = [3.0, 4.0, 5.0]
	elif level == 2:
		day_choices = [6.0, 7.0, 8.0]
	var days: int = roundi(_pick(rng, day_choices))
	var slow_rate: int = _rand_int(rng, 2, 4)
	var rate_gap: int = _rand_int(rng, 2, 3 if level == 1 else 5)
	var fast_rate: int = slow_rate + rate_gap
	var low_start: int = roundi(_pick(rng, [20.0, 30.0, 40.0, 50.0]))
	var start_gap: int = rate_gap * days
	var high_start: int = low_start + start_gap
	var day_options: MathQuestion.OptionSet = _number_options(
		rng,
		days,
		[
			_js_round(float(start_gap) / fast_rate),
			days + 2.0,
			_js_round(float(start_gap) / (fast_rate + slow_rate)),
		],
		func(v: float) -> String:
			return "%s %s" % [NumberFormat.whole(v), "dia" if v == 1.0 else "dias"]
	)

	var current: int = _rand_int(rng, 2, 3 if level == 1 else 5)
	var boat_choices: Array[float] = [12.0, 14.0, 15.0, 17.0]
	if level == 1:
		boat_choices = [10.0, 12.0]
	var boat: int = roundi(_pick(rng, boat_choices))
	var downstream: int = boat + current
	var upstream: int = boat - current
	var current_options: MathQuestion.OptionSet = _number_options(
		rng,
		current,
		[current * 2.0, float(boat), current + 1.0],
		func(v: float) -> String: return "%s km/h" % NumberFormat.whole(v)
	)

	var direction: String = "sobe" if rising else "desce"
	var q1: MathQuestion = _question(
		"cg_1",
		"Anel 1 · A régua vira função",
		"Samuel anotou a altura da água e quanto ela muda por dia, sempre igual.",
		"Qual função dá a altura h, em cm, depois de t dias?"
	)
	q1.data_card = [
		PackedStringArray(["Hoje", "%d cm" % start]),
		PackedStringArray(["Por dia", "%s %d cm" % [direction, rate]]),
	]
	q1.set_options(function_options)
	q1.hint_level_1 = "Teste t = 0: a função precisa dar a altura de hoje."
	q1.hint_level_2 = (
		(
			"O valor de hoje fica sozinho. O que muda por dia (%d cm) é que multiplica t."
			+ " A água %s: soma ou subtrai?"
		)
		% [rate, direction]
	)
	q1.success_note = "Valor inicial fixo e variação multiplicando o tempo: isso é uma função afim."

	var q2: MathQuestion = _question(
		"cg_2",
		"Anel 2 · Quando as réguas se igualam",
		"As duas réguas sobem em ritmos diferentes, e a Boiúna espera elas se igualarem.",
		"Em quantos dias as duas réguas marcam a mesma altura?"
	)
	q2.data_card = [
		PackedStringArray(["Régua do Negro", "%d cm, +%d/dia" % [high_start, slow_rate]]),
		PackedStringArray(["Régua do Solimões", "%d cm, +%d/dia" % [low_start, fast_rate]]),
	]
	q2.set_options(day_options)
	q2.hint_level_1 = "Escreva a altura de cada régua depois de t dias e iguale as duas."
	q2.hint_level_2 = (
		"Resolva %d + %dt = %d + %dt, juntando os termos com t de um lado só."
		% [high_start, slow_rate, low_start, fast_rate]
	)
	q2.success_note = "Igualar as duas funções mostra o dia em que as retas se cruzam."

	var q3: MathQuestion = _question(
		"cg_3",
		"Anel 3 · A força da correnteza",
		"Com o motor igual, o barco desce o rio mais depressa do que sobe.",
		"Qual é a velocidade da correnteza?"
	)
	q3.data_card = [
		PackedStringArray(["Descendo o rio", "%d km/h" % downstream]),
		PackedStringArray(["Subindo o rio", "%d km/h" % upstream]),
	]
	q3.set_options(current_options)
	q3.hint_level_1 = "Chame o barco de b e a correnteza de c. Descendo elas somam; subindo, a correnteza atrapalha."
	q3.hint_level_2 = (
		"Monte o sistema b + c = %d e b − c = %d. Subtraia uma equação da outra para sobrar só c."
		% [downstream, upstream]
	)
	q3.success_note = "Duas medidas, duas incógnitas: o sistema separou o barco da correnteza."
	return [q1, q2, q3]


## Math.round: halves go up.
static func _js_round(value: float) -> float:
	return floorf(value + 0.5)
