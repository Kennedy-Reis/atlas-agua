class_name StoryRuleTests
extends RefCounted


static func run(expect: Callable) -> void:
	_objectives(expect)
	_choices(expect)
	_deals_and_routes(expect)
	_fish_cases(expect)
	_destinations(expect)
	_footprints(expect)
	_ending(expect)


static func _objectives(expect: Callable) -> void:
	var state: ExpeditionState.StoryState = ExpeditionState.StoryState.new()
	_objective_contains(expect, state, "title", "Atlas")
	expect.call(Story.count_lighthouses(state) == 0, "story starts with no lighthouses")
	expect.call(Story.days_until_flood(state) == 7, "flood clock starts at seven days")
	state.atlas_received = true
	_objective_contains(expect, state, "title", "Carregue")
	state.manaus_lit = true
	_objective_contains(expect, state, "title", "Cobra Grande")
	expect.call(Story.days_until_flood(state) == 6, "six days after Manaus")
	state.encontro_lit = true
	_objective_contains(expect, state, "nextDestination", "Careiro")
	_objective_contains(expect, state, "title", "feira justa de Careiro")
	expect.call(Story.count_lighthouses(state) == 2, "two lighthouses after Encontro")
	expect.call(Story.days_until_flood(state) == 5, "five days after Encontro")
	state.careiro_lit = true
	_objective_contains(expect, state, "title", "Iara")
	expect.call(Story.count_lighthouses(state) == 3, "three lighthouses after Careiro")
	expect.call(Story.days_until_flood(state) == 4, "four days after Careiro")
	state.novo_airao_lit = true
	_objective_contains(expect, state, "nextDestination", "Itacoatiara")
	_objective_contains(expect, state, "title", "Curupira")
	expect.call(Story.count_lighthouses(state) == 4, "four lighthouses after Novo Airao")
	expect.call(Story.days_until_flood(state) == 3, "three days after Novo Airao")
	state.itacoatiara_lit = true
	_objective_contains(expect, state, "title", "Parintins")
	expect.call(Story.count_lighthouses(state) == 5, "five lighthouses after Itacoatiara")
	expect.call(Story.days_until_flood(state) == 2, "two days after Itacoatiara")
	state.parintins_lit = true
	_objective_contains(expect, state, "title", "Volte a Manaus")
	expect.call(Story.count_lighthouses(state) == 6, "six lighthouses after Parintins")
	state.complete = true
	_objective_contains(expect, state, "title", "Rio Livre")


static func _objective_contains(
	expect: Callable, state: ExpeditionState.StoryState, field: String, expected: String
) -> void:
	var objective: Dictionary = Story.get_story_objective(state)
	expect.call((objective[field] as String).contains(expected), "objective contains %s" % expected)


static func _choices(expect: Callable) -> void:
	var manaus: Dictionary = Story.resolve_acelino_choice("atalho", 90)
	expect.call(manaus["coinsBefore"] == 90, "Manaus shortcut starting coins")
	expect.call(manaus["coinsAfter"] == 70, "Manaus shortcut deducts 20 coins")
	expect.call((manaus["lesson"] as String).contains("90 + 80 − 100 = 70"), "Manaus shortcut shows the full calculation")
	expect.call(manaus["fuelDelta"] < 0, "Manaus shortcut costs fuel")
	expect.call(Story.resolve_acelino_choice("atalho", 0)["coinsAfter"] == 0, "Manaus shortcut caps losses")
	manaus = Story.resolve_acelino_choice("caminho_do_rio", 90)
	expect.call(manaus["coinsAfter"] == 90, "Manaus river choice keeps coins")
	expect.call(manaus["respectDelta"] == 50, "Manaus river choice earns respect")
	expect.call(manaus["fuelDelta"] == 0, "Manaus river choice keeps fuel")
	for row: Array in [
		[Story.resolve_acelino_careiro_choice, 200, 170, "200 + 120 − 150 = 170", 60],
		[Story.resolve_acelino_parintins_choice, 300, 240, "300 + 200 − 260 = 240", 80],
	]:
		var resolve: Callable = row[0]
		var shortcut: Dictionary = resolve.call("atalho", row[1])
		expect.call(shortcut["coinsAfter"] == row[2], "shortcut coins at %s" % shortcut["title"])
		expect.call((shortcut["lesson"] as String).contains(row[3] as String), "shortcut shows the full calculation")
		var no_coins: Dictionary = resolve.call("atalho", 0)
		expect.call(no_coins["coinsAfter"] == 0, "shortcut caps losses")
		var river: Dictionary = resolve.call("caminho_do_rio", row[1])
		expect.call(river["coinsAfter"] == row[1], "river choice keeps coins")
		expect.call(river["respectDelta"] == row[4], "river choice earns respect")


static func _deals_and_routes(expect: Callable) -> void:
	for band: String in GradeBands.ALL:
		var ids: Array = ["proporcao", "fracao", "porcentagem"]
		if band == GradeBands.EIGHTH_NINTH:
			ids = ["equacao", "sistema", "otimizacao"]
		for seed: int in range(1, 301):
			var label: String = "%s seed %d" % [band, seed]
			var deals: Array = Story.generate_fair_deals(band, RuleTestDraws.new(seed).next)
			var actual_ids: Array = []
			for deal: Dictionary in deals:
				actual_ids.append(deal["id"])
				var answer: String = NumberFormat.plain(deal["answer"])
				expect.call(RegEx.create_from_string("\\b%s\\b" % answer).search(deal["explanation"] as String) != null, "%s fair explanation includes its answer" % label)
			expect.call(actual_ids == ids, "%s fair deal IDs" % label)

			var route: Array = Story.generate_route_challenges(band, RuleTestDraws.new(seed).next)
			for i: int in 3:
				_challenge_options(expect, route[i] as Dictionary, label)
			if band == GradeBands.SIXTH_SEVENTH:
				expect.call(_explanation(route[2] as Dictionary).contains("mais curto nem sempre é o mais rápido"), "%s route compares times" % label)

			var festival: Array = Story.generate_festival_challenges(band, RuleTestDraws.new(seed).next)
			for challenge: Dictionary in festival:
				_challenge_options(expect, challenge, label)
			expect.call(_explanation(festival[2] as Dictionary).contains("Garantido"), "%s shares with Garantido" % label)
			expect.call(_explanation(festival[2] as Dictionary).contains("Caprichoso"), "%s shares with Caprichoso" % label)
			expect.call(_explanation(festival[1] as Dictionary).contains("m²"), "%s explains the area" % label)


static func _explanation(challenge: Dictionary) -> String:
	return challenge["explanation"]


static func _challenge_options(expect: Callable, challenge: Dictionary, label: String) -> void:
	var answer: float = challenge["answer"]
	var options: Array = challenge["options"]
	var unique: Dictionary = {}
	for option: float in options:
		unique[option] = true
	expect.call(answer == floorf(answer) and answer > 0, "%s positive integer answer" % label)
	expect.call(options.has(answer), "%s options include the answer" % label)
	expect.call(unique.size() == options.size(), "%s options are distinct" % label)


static func _fish_cases(expect: Callable) -> void:
	for band: String in GradeBands.ALL:
		var cases: Array = Story.generate_iara_fish_cases(band, RuleTestDraws.new(7).next)
		expect.call(cases.size() == 3, "%s has three fish cases" % band)
		var decisions: Array[String] = []
		for fish: Dictionary in cases:
			var decision: String = fish["correctDecision"]
			decisions.append(decision)
			var legality: Dictionary = Economy.evaluate_catch_legality(
				fish["fishId"] as String, fish["month"] as int, fish["sizeCm"]
			)
			expect.call(legality["mustRelease"] == (decision == "soltar"), "%s follows conservation rules" % fish["id"])
			if decision == "soltar":
				expect.call(fish["releaseRewardCoins"] > 0, "%s earns a release reward" % fish["id"])
		expect.call(decisions == ["soltar", "soltar", "ficar"], "%s correct fish decisions" % band)


static func _destinations(expect: Callable) -> void:
	var novo: ExpeditionState.StoryState = ExpeditionState.StoryState.new()
	novo.atlas_received = true
	novo.manaus_lit = true
	novo.encontro_lit = true
	novo.careiro_lit = true
	expect.call(Story.get_story_destination("livre", null) == null, "no destination without story")
	expect.call(Story.get_story_destination("livre", novo) == null, "no destination before Novo Airao")
	novo.novo_airao_lit = true
	expect.call(Story.get_story_destination("livre", novo) == "itacoatiara", "route leads to Itacoatiara")
	novo.pending_step = "chase_briefing"
	expect.call(Story.get_story_destination("livre", novo) == null, "pending step leads before destination")
	novo.pending_step = null
	expect.call(Story.get_story_destination("itacoatiara_chase", novo) == null, "no destination during chase")
	expect.call(Story.get_story_destination("fase1_corrida", novo) == null, "no destination during campaign")
	var free: Dictionary = Story.get_current_objective("livre", novo)
	expect.call(free["chapter"] == "História · Itacoatiara", "free river objective chapter")
	expect.call((free["title"] as String).contains("Itacoatiara"), "free river objective title")
	expect.call(not ("%s %s" % [free["title"], free["text"]]).contains("Careiro"), "free river follows the current story port")
	expect.call(Story.get_current_objective("itacoatiara_chase", novo)["title"] == "Fuga até o Uatumã", "chase objective comes from mission")
	novo.itacoatiara_lit = true
	expect.call(Story.get_story_destination("livre", novo) == "parintins", "then route leads to Parintins")
	expect.call((Story.get_current_objective("livre", novo)["title"] as String).contains("Parintins"), "next current objective is Parintins")
	novo.parintins_lit = true
	expect.call(Story.get_story_destination("livre", novo) == null, "no beacon after Parintins")
	novo.complete = true
	expect.call((Story.get_current_objective("livre", novo)["chapter"] as String).contains("Rio Livre"), "completed chapter")
	var initial: Dictionary = Story.get_current_objective("fase1_porto", ExpeditionState.StoryState.new())
	expect.call((initial["title"] as String).contains("Atlas"), "initial current objective")


static func _footprints(expect: Callable) -> void:
	expect.call(Story.footprint_direction("esquerda") == "direita", "left print points right")
	expect.call(Story.footprint_direction("direita") == "esquerda", "right print points left")
	var prints: Array = Story.generate_footprints(RuleTestDraws.new(3).next)
	expect.call(prints.size() == 4, "four prints by default")
	expect.call(prints.all(func(print_id: String) -> bool: return print_id in ["esquerda", "direita"]), "only left or right prints")
	var route: Array = ["esquerda", "direita", "esquerda"]
	expect.call(Story.next_footprint_index(route, 1, "direita") == 1, "wrong turn repeats a print")
	expect.call(Story.next_footprint_index(route, 1, "esquerda") == 2, "right turn advances a print")
	expect.call(Story.next_footprint_index(route, 2, "direita") == route.size(), "last right turn ends the trail")
	var restored: ExpeditionState.StoryState = ExpeditionState.StoryState.from_dict({
		"missionPhase": "livre", "story": {"farolNovoAiraoAceso": true, "pendingStep": "chase_briefing"},
	})
	expect.call(restored.pending_step == "chase_briefing", "reloading the chase reopens its briefing")


static func _ending(expect: Callable) -> void:
	var state: ExpeditionState.StoryState = ExpeditionState.StoryState.new()
	state.acelino_choice = "caminho_do_rio"
	state.acelino_careiro_choice = "atalho"
	state.acelino_parintins_choice = "caminho_do_rio"
	expect.call(Story.count_river_choices(state) == 2, "river choices counted across all chapters")
	var page: Array = Story.build_final_page({
		"lighthouses": 6, "releasedFish": 2, "riverChoices": 2, "atlasPages": 9, "respect": 640,
	})
	expect.call((page[0] as String).contains("6 de 6 faróis"), "final page records the lighthouses")
	expect.call((page[1] as String).contains("2 peixes"), "final page records released fish")
	expect.call((page[2] as String).contains("2 vezes"), "final page counts river choices")
	expect.call((page[4] as String).contains("acordo entre rio e gente"), "final page closes the story")
