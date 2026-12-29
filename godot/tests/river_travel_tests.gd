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
	expect.call(travel.objective_text().contains("Embarque"), "crossing starts at the port")
	travel.departed = true
	expect.call(travel.objective_text().contains("Navegue"), "departure leads to navigation")
	travel.arrived = true
	expect.call(travel.objective_text().contains("escala"), "arrival prompts an unfinished scale exercise")
	travel.scale_done = true
	expect.call(travel.objective_text().contains("Meça"), "scale completion leads to measurement")
	travel.measured = true
	expect.call(travel.objective_text().contains("Cobra Grande"), "measurement leads to the guardian")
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
	expect.call(mid_crossing.scale_done and mid_crossing.objective_text().contains("Navegue"),
		"solving the scale during the crossing still leads to arrival")
	mid_crossing.arrived = true
	expect.call(mid_crossing.objective_text().contains("Meça"),
		"arrival keeps an already completed scale exercise")

	var scale: Dictionary = RiverTravel.scale_questions()[0]
	expect.call(scale["options"][scale["correct"]] == "4 km", "200 game metres represent about 4 km")
	expect.call("50 m" in scale["wrong"] and "4 km" in scale["right"],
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
