class_name MissionRuleTests
extends RefCounted


static func run(expect: Callable) -> void:
	_phases(expect)
	_upgrades(expect)
	_chase(expect)
	_boat_preparation(expect)
	_band_change(expect)


static func _phases(expect: Callable) -> void:
	var next: Dictionary = {
		"fase1_porto": "fase1_corrida", "fase1_corrida": "fase2_interceptar",
		"fase2_santuario": "fase3_bloqueio", "fase4_comboio": "fase5_megadraga",
		"fase5_coracao": "livre", "livre": "livre",
	}
	for phase: String in next:
		expect.call(Mission.get_next_mission_phase(phase) == next[phase], "next phase after %s" % phase)
	expect.call(Mission.PHASE_SEQUENCE.size() == 10, "ten campaign phases")
	expect.call(Mission.get_phase_after_guardian_seal("fase2_santuario", "careiro") == "fase3_bloqueio", "Careiro advances campaign")
	expect.call(Mission.get_phase_after_guardian_seal("fase3_santuario", "novo_airao") == "fase4_comboio", "Novo Airao advances campaign")
	expect.call(Mission.get_phase_after_guardian_seal("fase5_coracao", "parintins") == "livre", "Parintins ends campaign")
	expect.call(Mission.get_rank_title(0) == "Explorador Iniciante", "beginner rank")
	expect.call(Mission.get_rank_title(200) == "Navegador das Águas", "navigator rank")
	expect.call(Mission.get_rank_title(1600) == "Lenda do Amazonas", "legend rank")


static func _upgrades(expect: Callable) -> void:
	var base: Dictionary = ExpeditionState.DEFAULT_UPGRADES
	var check: Dictionary = Mission.can_purchase_upgrade(100, base, "engineLevel")
	expect.call(not check["allowed"], "upgrade requires sufficient funds")
	expect.call(check["cost"] == 140, "initial engine upgrade cost")
	var first: Dictionary = Mission.apply_upgrade_purchase(200, base, "engineLevel")
	expect.call(first["purchased"], "buy a level 2 engine")
	expect.call(first["coins"] == 60, "first engine upgrade debits cost")
	var first_upgrades: Dictionary = first["upgrades"]
	expect.call(first_upgrades["engineLevel"] == 2, "first engine level")
	var second: Dictionary = Mission.apply_upgrade_purchase(400, first_upgrades, "engineLevel")
	expect.call(second["purchased"], "buy a level 3 engine")
	expect.call(second["coins"] == 120, "second engine upgrade debits cost")
	var second_upgrades: Dictionary = second["upgrades"]
	expect.call(second_upgrades["engineLevel"] == 3, "second engine level")
	var capped: Dictionary = Mission.apply_upgrade_purchase(999, second_upgrades, "engineLevel")
	expect.call(not capped["purchased"], "no purchase above level 3")
	expect.call((capped["upgrades"] as Dictionary)["engineLevel"] == 3, "engine level caps at 3")
	var base_stats: Dictionary = Mission.compute_boat_stats(base, 0.5)
	var top: Dictionary = Mission.compute_boat_stats({"engineLevel": 3, "hullLevel": 3, "sonarLevel": 3}, 0.5)
	for stat: String in ["maxSpeed", "maxHullHp", "sonarRadius"]:
		expect.call(top[stat] > base_stats[stat], "%s increases with upgrades" % stat)
	expect.call(top["sonarCooldownSec"] < base_stats["sonarCooldownSec"], "sonar cooldown decreases")


static func _chase(expect: Callable) -> void:
	for row: Array in [
		["fase1_porto", 0, 0, 0], ["fase2_interceptar", 1, 0, 1],
		["fase2_interceptar", 1, 3, 2], ["fase4_comboio", 0, 0, 3],
		["fase5_megadraga", 0, 0, 3], ["itacoatiara_chase", 0, 0, 2],
	]:
		expect.call(Mission.compute_wanted_stars(row[0] as String, row[1] as int, row[2] as float) == row[3], "wanted stars %s" % [row])
	for phase: String in ["fase1_corrida", "fase4_comboio", "itacoatiara_chase"]:
		var meta: Dictionary = Mission.PHASES[phase]
		expect.call(Mission.get_mission_waypoints(phase).size() == meta["targetCount"], "waypoint count for %s" % phase)
	for phase: String in ["fase2_interceptar", "fase3_bloqueio", "fase5_megadraga"]:
		var meta: Dictionary = Mission.PHASES[phase]
		expect.call(Mission.get_mission_targets(phase).size() == meta["targetCount"], "target count for %s" % phase)
	var chase: Dictionary = Mission.PHASES["itacoatiara_chase"]
	expect.call(chase["targetCount"] == 6, "story chase has six gates")
	expect.call(chase["timeLimitSec"] == 60, "story chase lasts 60 seconds")
	var pursuit: Dictionary = Mission.get_pursuer_setup("itacoatiara_chase")
	expect.call((pursuit["starts"] as Array).size() == 2, "story chase has two boats")
	expect.call(Mission.get_mission_start("itacoatiara_chase") != null, "story chase has a starting point")
	expect.call([chase["rewardCoins"], chase["rewardRespect"]] == [40, 80], "story chase rewards")
	expect.call(not Mission.PHASE_SEQUENCE.has("itacoatiara_chase"), "story chase outside replayable campaign")
	var hunted: Array[String] = []
	for phase: String in Mission.PHASES:
		if Mission.get_pursuer_setup(phase) != null:
			hunted.append(phase)
	expect.call(hunted == ["fase3_bloqueio", "fase4_comboio", "itacoatiara_chase"], "only chase phases have pursuers")
	var questions: Array[MathQuestion] = MathEngine.generate(GradeBands.SIXTH_SEVENTH, 2, RuleTestDraws.new(42).next)
	expect.call(questions.size() == 3, "three adaptive questions")
	for question: MathQuestion in questions:
		expect.call(question.correct_index >= 0 and question.correct_index < question.options.size(), "question includes its answer")
	var adaptive: AdaptiveState = AdaptiveState.from_dict({"level": 2, "streak": 1, "solvedCount": 1})
	adaptive.record(true, false)
	expect.call(adaptive.level == 3, "correct answer raises the adaptive level")


static func _boat_preparation(expect: Callable) -> void:
	var extras: Array[Dictionary] = []
	var essentials: Array[Dictionary] = []
	for item: Dictionary in BoatPreparation.EXPEDITION_ITEMS:
		if item["essential"]:
			essentials.append(item)
		else:
			extras.append(item)
	for level: int in [1, 2, 3]:
		var rules: Dictionary = BoatPreparation.get_rules(GradeBands.EIGHTH_NINTH, level)
		var fuel: Array[float] = []
		for mask: int in 1 << extras.size():
			var load_items: Array[Dictionary] = essentials.duplicate()
			for i: int in extras.size():
				if mask & (1 << i):
					load_items.append(extras[i])
			var weight: float = 0
			var cost: float = 0
			var bonus: float = 0
			for item: Dictionary in load_items:
				weight += item["weightKg"]
				cost += item["cost"]
				bonus += item.get("fuelBonus", 0)
			if weight <= rules["maxCargoKg"] and cost <= rules["budget"] and load_items.size() - essentials.size() >= rules["minOptionalCount"]:
				fuel.append(bonus)
		expect.call(fuel.max() == rules["minFuelBonus"], "cargo clipboard goal is the real maximum")
		expect.call(fuel.min() < rules["minFuelBonus"], "a valid load can miss the fuel goal")
	expect.call(BoatPreparation.get_rules(GradeBands.SIXTH_SEVENTH, 1)["minFuelBonus"] == 0, "lower band fuel goal")


static func _band_change(expect: Callable) -> void:
	var lower: String = GradeBands.SIXTH_SEVENTH
	var upper: String = GradeBands.EIGHTH_NINTH
	expect.call(GradeBands.LABELS.values() == ["6º e 7º ano", "8º e 9º ano"], "available grade labels")
	for invalid: String in ["mirim_5_8", "", "something else"]:
		expect.call(GradeBands.normalize(invalid) == lower, "retired and unknown bands fall back")
	expect.call(GradeBands.normalize(upper) == upper, "upper band preserved")
	var played: ExpeditionState = ExpeditionState.from_dict({
		"coins": 321, "respect": 210, "boatPrepared": true, "collectedPageIds": ["page_curupira"],
		"story": {"farolManausAceso": true, "pendingStep": "acelino"},
		"adaptive": {"level": 3, "solvedCount": 9},
	})
	var old: Dictionary = played.to_dict()
	var changed: ExpeditionState = GradeBands.change_expedition_band(played, upper)
	old["ageProfile"] = upper
	var prior_adaptive: Dictionary = old["adaptive"]
	prior_adaptive["profile"] = upper
	expect.call(changed.to_dict() == old, "band change preserves all progress")
	expect.call(GradeBands.change_expedition_band(changed, upper) == changed, "the same band returns the same state")
	var store: SaveStore = SaveStore.new("user://rules_band_save.json")
	var state: SaveState = SaveState.new()
	state.expedition = changed
	expect.call(store.write_slot(2, state, 1) == OK, "changed band written to slot")
	var view: Dictionary = store.read_slot(2)
	expect.call(view["status"] == "ready", "changed band slot ready")
	var saved: Dictionary = view["save"]
	var loaded: SaveState = saved["state"]
	expect.call(loaded.expedition.to_dict() == changed.to_dict(), "changed band survives reloading")
	store.delete_slot(2)
	var restored: ExpeditionState = ExpeditionState.from_dict({
		"ageProfile": "mirim_5_8", "coins": 55,
		"adaptive": {"profile": "mirim_5_8", "level": 1, "solvedCount": 4},
	})
	expect.call(restored.age_profile == lower, "retired band restores as lower")
	expect.call(restored.to_dict()["adaptive"] == {
		"profile": lower, "level": 1, "streak": 0.0, "mistakes": 0, "hintsUsed": 0, "solvedCount": 4,
	}, "adaptive profile normalized with the grade band")
	expect.call(restored.coins == 55, "retired band restores progress")
