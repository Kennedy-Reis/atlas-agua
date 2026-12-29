class_name RiverTravelTests
extends RefCounted
## Crossing progress, save fallbacks and Atlas questions.


static func run(expect: Callable) -> void:
	var travel: RiverTravel = RiverTravel.from_dict({})
	expect.call(travel.to_dict() == {
		"departed": false,
		"arrived": false,
		"scale_done": false,
		"measured": false,
		"reward_paid": false,
	}, "missing travel data starts a new crossing")
	var encontro: EncontroChapter = EncontroChapter.new()
	expect.call(travel.objective(WorldLayout.PIER_SPOT_2D, false, encontro).short_text.contains("Embarque"),
		"crossing starts at the port")
	travel.departed = true
	expect.call(travel.objective(WorldLayout.BOAT_DOCK, true, encontro).short_text.contains("Navegue"),
		"departure leads to navigation")
	travel.arrived = true
	expect.call(travel.objective(WorldLayout.ARRIVAL, true, encontro).short_text.contains("escala"),
		"arrival prompts an unfinished scale exercise")
	travel.scale_done = true
	expect.call(travel.objective(WorldLayout.ARRIVAL, true, encontro).short_text.contains("Meça"),
		"scale completion leads to measurement")
	travel.measured = true
	expect.call(travel.objective(WorldLayout.ARRIVAL, true, encontro).short_text.contains("Cobra Grande"),
		"measurement leads to the guardian")
	travel.reward_paid = true
	var saved: Dictionary = travel.to_dict()
	var data: Variant = JSON.parse_string(JSON.stringify(saved))
	expect.call(RiverTravel.from_dict(data as Dictionary).to_dict() == saved,
		"all travel flags survive a JSON round trip")

	for field: String in saved:
		var expected: Dictionary = saved.duplicate()
		expected[field] = false
		var missing: Dictionary = saved.duplicate()
		missing.erase(field)
		expect.call(RiverTravel.from_dict(missing).to_dict() == expected,
			"missing travel flag falls back independently: %s" % field)
		var invalid: Dictionary = saved.duplicate()
		invalid[field] = "true"
		expect.call(RiverTravel.from_dict(invalid).to_dict() == expected,
			"wrongly typed travel flag falls back independently: %s" % field)

	var mid_crossing: RiverTravel = RiverTravel.from_dict({"departed": true, "scale_done": true})
	expect.call(mid_crossing.scale_done
		and mid_crossing.objective(WorldLayout.BOAT_DOCK, true, encontro).short_text.contains("Navegue"),
		"solving the scale during the crossing still leads to arrival")
	mid_crossing.arrived = true
	expect.call(mid_crossing.objective(WorldLayout.ARRIVAL, true, encontro).short_text.contains("Meça"),
		"arrival keeps an already completed scale exercise")

	var scale: Dictionary = RiverTravel.scale_questions()[0]
	expect.call(scale["options"][scale["correct"]] == "7,2 km", "200 game metres represent about 7.2 km")
	expect.call("50 m" in scale["wrong"] and "7,2 km" in scale["right"],
		"scale feedback explains the conversion")
	var temperature: Dictionary = RiverTravel.temperature_questions()[0]
	expect.call(temperature["options"][temperature["correct"]] == "1 °C", "29 and 28 differ by 1 °C")
	expect.call("Subtraia" in temperature["wrong"] and "mito" in temperature["right"],
		"temperature feedback compares the readings with the myth")
	var slot: SaveState = SaveState.new()
	slot.expedition.story.manaus_lit = true
	slot.aboard = true
	var legacy: Dictionary = slot.to_dict()
	legacy.erase("riverTravel")
	var restored: SaveState = SaveState.from_dict(legacy)
	expect.call(restored.is_sailing() and restored.position == WorldLayout.BOAT_CENTER
		and not restored.river_travel.departed, "a pre-travel save aboard starts safely at the dock")
	slot.position = Vector3(244, WorldLayout.WATER_Y, 75)
	slot.yaw = 1.2
	slot.river_travel = travel
	restored = SaveState.from_dict(slot.to_dict())
	expect.call(restored.position == slot.position and is_equal_approx(restored.yaw, slot.yaw)
		and restored.river_travel.to_dict() == saved, "a boat pose and all travel flags survive a slot save")
	slot.position.z = -100
	restored = SaveState.from_dict(slot.to_dict())
	expect.call(restored.position == WorldLayout.BOAT_CENTER and restored.river_travel.arrived,
		"an unsafe boat pose returns to port with progress intact")
	slot.position = Vector3(608, WorldLayout.WATER_Y, 72)
	restored = SaveState.from_dict(slot.to_dict())
	expect.call(restored.position == WorldLayout.BOAT_CENTER,
		"an old save cannot start beyond the confluence before both lighthouses")
	slot.expedition.story.encontro_lit = true
	var pre_careiro: Dictionary = slot.to_dict()
	pre_careiro.erase("careiroChapter")
	restored = SaveState.from_dict(pre_careiro)
	expect.call(restored.position == slot.position and not restored.careiro.arrived,
		"the lit lighthouse opens the new reach and a missing arrival flag starts clean")
	expect.call(not CareiroChapter.from_dict({"arrived": 1}).arrived,
		"a wrongly typed arrival flag starts clean")
	var careiro: CareiroChapter = CareiroChapter.from_dict({"arrived": true, "fairDone": "true"})
	expect.call(careiro.arrived and not careiro.fair_done, "a malformed feira flag preserves the arrival")
	careiro = CareiroChapter.from_dict({"fairDone": true})
	expect.call(careiro.arrived and careiro.fair_done, "a saved feira milestone implies prior arrival")
	careiro = CareiroChapter.new()
	var fair_expedition: ExpeditionState = ExpeditionState.new()
	fair_expedition.story.encontro_lit = true
	expect.call(not careiro.complete_fair(fair_expedition), "the feira cannot pay before arrival")
	careiro.arrived = true
	var before_coins: float = fair_expedition.coins
	var before_respect: float = fair_expedition.respect
	expect.call(careiro.complete_fair(fair_expedition) and not careiro.complete_fair(fair_expedition)
		and fair_expedition.coins == before_coins + CareiroChapter.REWARD_COINS
		and fair_expedition.respect == before_respect + CareiroChapter.REWARD_RESPECT
		and not fair_expedition.story.careiro_lit, "the feira milestone pays once and leaves its lighthouse dark")
	var light_coins: float = fair_expedition.coins
	var light_respect: float = fair_expedition.respect
	expect.call(careiro.light(fair_expedition) and not careiro.light(fair_expedition)
		and fair_expedition.story.careiro_lit and fair_expedition.seals["careiro"]
		and fair_expedition.coins == light_coins + CareiroChapter.LIGHT_REWARD_COINS
		and fair_expedition.respect == light_respect + CareiroChapter.LIGHT_REWARD_RESPECT
		and fair_expedition.story.lit_count() == 2,
		"lighting Careiro pays once, seals the chapter and counts the third lighthouse")
	expect.call(careiro.objective(WorldLayout.CAREIRO_FAIR, false, false).short_text
		== "Acenda o Farol de Careiro"
		and careiro.objective(WorldLayout.CAREIRO_FAIR, false, true).short_text
		== "Reembarque em Careiro", "the objective leads from the feira to the lighthouse, then home")

	var expedition: ExpeditionState = ExpeditionState.new()
	var crossing: RiverTravel = RiverTravel.from_dict({"departed": true, "arrived": true})
	expect.call(Interactions.available(WorldLayout.ARRIVAL, true, null, crossing) == Interactions.SCALE,
		"the scale remains available on arrival if skipped during sailing")
	var coins: float = expedition.coins
	var respect: float = expedition.respect
	expect.call(not crossing.record_answer(true, expedition) and not crossing.reward_paid,
		"the scale answer alone does not pay the crossing reward")
	expect.call(crossing.record_answer(false, expedition) and crossing.reward_paid,
		"arrival and both answers grant the crossing reward")
	expect.call(not crossing.record_answer(false, expedition)
		and expedition.coins == coins + RiverTravel.REWARD_COINS
		and expedition.respect == respect + RiverTravel.REWARD_RESPECT,
		"repeating the measurement does not pay twice")
	var missing_reward: Dictionary = crossing.to_dict()
	missing_reward.erase("reward_paid")
	crossing = RiverTravel.from_dict(missing_reward)
	expect.call(not crossing.record_answer(false, expedition),
		"completed exercises prevent a second payout when the reward flag is missing")

	var novo: NovoAiraoChapter = NovoAiraoChapter.new()
	var novo_expedition: ExpeditionState = ExpeditionState.new()
	novo_expedition.story.careiro_lit = true
	expect.call(not novo.complete_fish(novo_expedition), "defeso cannot pay before arrival")
	novo.arrived = true
	var novo_coins: float = novo_expedition.coins
	expect.call(novo.complete_fish(novo_expedition) and not novo.complete_fish(novo_expedition)
		and novo_expedition.coins == novo_coins + NovoAiraoChapter.REWARD_COINS
		and novo_expedition.story.fish_released_with_iara == 1,
		"measuring and releasing pays once and records the fish")
	expect.call(novo.light(novo_expedition) and not novo.light(novo_expedition)
		and novo_expedition.story.novo_airao_lit and novo_expedition.seals["novo_airao"],
		"lighting Novo Airão pays once and seals the fourth lighthouse")
	expect.call(novo.objective(WorldLayout.NOVO_FISH, false, false).short_text == "Acenda o Farol de Novo Airão"
		and NovoAiraoChapter.fish_questions()[0]["options"][1] == "7 cm",
		"objective leads to the lighthouse and defeso math is 25-18")
	expect.call(WorldLayout.keep_boat_in_channel(Vector2(-288, 80), 0.0, true, true).x == -288.0
		and WorldLayout.keep_boat_in_channel(Vector2(-288, 80), 0.0, true, false).x == 8.0,
		"Careiro lighthouse opens the upstream Novo Airão reach")

	var ita: ItacoatiaraChapter = ItacoatiaraChapter.new()
	var ita_expedition: ExpeditionState = ExpeditionState.new()
	ita_expedition.story.novo_airao_lit = true
	expect.call(not ita.complete_freight(ita_expedition), "grain freight cannot pay before arrival")
	ita.arrived = true
	var ita_coins: float = ita_expedition.coins
	expect.call(ita.complete_freight(ita_expedition) and not ita.complete_freight(ita_expedition)
		and ita_expedition.coins == ita_coins + ItacoatiaraChapter.REWARD_COINS,
		"freight pays the father's debt instalment once, R$ 40 left over")
	expect.call(ita.light(ita_expedition) and not ita.light(ita_expedition)
		and ita_expedition.story.itacoatiara_lit and ita_expedition.seals["itacoatiara"]
		and ita_expedition.story.lit_count() == 2,
		"lighting Itacoatiara pays once and seals the fifth lighthouse")
	expect.call(ita.objective(WorldLayout.ITA_PORT, false, false).short_text == "Acenda o Farol de Itacoatiara"
		and ItacoatiaraChapter.freight_questions()[0]["options"][0] == "R$ 40"
		and ItacoatiaraChapter.from_dict(ita.to_dict()).freight_done,
		"objective leads to the lighthouse, freight math is 180-60-80, save round-trips")
	expect.call(WorldLayout.keep_boat_in_channel(Vector2(922, 80), 0.0, true, true, true).x == 922.0
		and WorldLayout.keep_boat_in_channel(Vector2(922, 80), 0.0, true, true, false).x == WorldLayout.CAREIRO_DOCK.x + 68.0
		and WorldLayout.is_walkable(WorldLayout.ITA_PORT)
		and WorldLayout.place_name(WorldLayout.ITA_PORT, false) == "Itacoatiara",
		"Novo Airão lighthouse opens the downstream Itacoatiara reach")
