class_name ManausChapterTests
extends RefCounted
## Chapter step machine, questions, landmarks and reward-once rules.


static func run(expect: Callable) -> void:
	var chapter: ManausChapter = ManausChapter.new()
	var expedition: ExpeditionState = ExpeditionState.new()
	expect.call(chapter.step == ManausChapter.STEP_ATLAS, "chapter starts at the Atlas")
	expect.call(not chapter.answer_gauge(), "gauge waits for the Atlas")
	expect.call(chapter.receive_atlas(expedition), "Atlas received")
	expect.call(
		expedition.story.intro_seen and expedition.story.atlas_received,
		"Atlas flags are set"
	)
	expect.call(not chapter.receive_atlas(expedition), "Atlas is received once")
	expect.call(chapter.answer_gauge(), "gauge read")
	expect.call(not chapter.register_forecast("talvez"), "forecast needs a real choice")
	expect.call(chapter.register_forecast(ManausChapter.FORECAST_RAIN), "forecast registered")
	expect.call(chapter.step == ManausChapter.STEP_LANDMARKS, "visits come after the forecast")
	for entry: Dictionary in ManausChapter.LANDMARKS:
		expect.call(chapter.visit_landmark(str(entry["id"])), "first visit counts: %s" % entry["id"])
		expect.call(not chapter.visit_landmark(str(entry["id"])), "repeat visit is free")
	expect.call(not chapter.visit_landmark("igarape"), "unknown landmark does not count")
	expect.call(chapter.step == ManausChapter.STEP_HOLD, "hold comes after the visits")
	var coins: float = expedition.coins
	var respect: float = expedition.respect
	expect.call(chapter.complete_hold(expedition), "hold grants the reward")
	expect.call(expedition.coins == coins + 80 and expedition.respect == respect + 60,
		"phase reward is paid")
	expect.call(
		expedition.story.manaus_lit and expedition.story.manaus_hold_solved
		and expedition.boat_prepared and expedition.seals["manaus"],
		"lighthouse, hold, boat and seal are set"
	)
	expect.call(not chapter.complete_hold(expedition), "reward is granted exactly once")
	expect.call(expedition.coins == coins + 80, "repeat hold pays nothing")

	var early: ManausChapter = ManausChapter.new()
	early.receive_atlas(ExpeditionState.new())
	early.answer_gauge()
	for entry: Dictionary in ManausChapter.LANDMARKS:
		early.visit_landmark(str(entry["id"]))
	early.register_forecast(ManausChapter.FORECAST_DRY)
	expect.call(early.step == ManausChapter.STEP_HOLD, "early visits are not lost")

	var restored: ManausChapter = ManausChapter.restored(chapter.to_dict(), false)
	expect.call(restored.step == ManausChapter.STEP_DONE, "chapter state round-trips")
	expect.call(restored.forecast == ManausChapter.FORECAST_RAIN, "forecast round-trips")
	expect.call(restored.visited_count() == ManausChapter.LANDMARKS.size(),
		"visited landmarks round-trip")
	expect.call(ManausChapter.restored({}, false).step == ManausChapter.STEP_ATLAS,
		"pre-chapter save starts cleanly")
	expect.call(ManausChapter.restored({}, true).is_done(), "lit save is never rewound")
	expect.call(
		ManausChapter.restored({"step": "???", "visited": ["nope", 3]}, false).visited.is_empty(),
		"damaged chapter data falls back"
	)
	for entry: Dictionary in ManausChapter.LANDMARKS:
		expect.call(WorldLayout.is_walkable(entry["spot"] as Vector2), "landmark spot is walkable: %s" % entry["id"])
	expect.call(WorldLayout.is_walkable(ManausChapter.GAUGE_SPOT), "gauge spot is walkable")
	expect.call(WorldLayout.is_walkable(ManausChapter.HOLD_SPOT), "hold spot is walkable")
	var gauge: Dictionary = ManausChapter.gauge_questions()[0]
	expect.call(gauge["options"][gauge["correct"]] == "25 cm", "gauge answer is 25 cm")
	var forecast: Array[Dictionary] = ManausChapter.forecast_questions()
	expect.call(forecast[0]["options"][forecast[0]["correct"]] == "7 em 10",
		"forecast answer is 7 in 10")
	expect.call(forecast[1]["correct"] == -1, "either forecast choice is accepted")
	var walking: ManausChapter = ManausChapter.new()
	expect.call(Interactions.available(WorldLayout.VENDOR, false, walking) == Interactions.TALK,
		"vendor offers talk")
	walking.receive_atlas(ExpeditionState.new())
	expect.call(
		Interactions.available(ManausChapter.GAUGE_SPOT, false, walking) == Interactions.GAUGE,
		"gauge wins over the port landmark"
	)
	walking.answer_gauge()
	expect.call(
		Interactions.available(ManausChapter.GAUGE_SPOT, false, walking) == Interactions.FORECAST,
		"guard offers the forecast next"
	)
	expect.call(
		Interactions.prompt(Interactions.LANDMARK_PREFIX + "teatro_amazonas")
		== "Conhecer: Teatro Amazonas",
		"landmark prompt names the place"
	)
	var saved: SaveState = SaveState.new()
	saved.chapter = walking
	var loaded: SaveState = SaveState.from_dict(saved.to_dict())
	expect.call(loaded.chapter.step == ManausChapter.STEP_FORECAST,
		"chapter step survives the save")
	var legacy: Dictionary = SaveState.new().to_dict()
	legacy.erase("manausChapter")
	expect.call(SaveState.from_dict(legacy).chapter.step == ManausChapter.STEP_ATLAS,
		"save without the chapter field starts cleanly")
