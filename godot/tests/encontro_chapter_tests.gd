class_name EncontroChapterTests
extends RefCounted


static func run(expect: Callable) -> void:
	var state: SaveState = SaveState.new()
	state.expedition.story.manaus_lit = true
	var legacy: Dictionary = state.to_dict()
	legacy.erase("encontroChapter")
	state = SaveState.from_dict(legacy)
	var chapter: EncontroChapter = state.encontro
	var travel: RiverTravel = state.river_travel
	var expedition: ExpeditionState = state.expedition
	expect.call(not chapter.heard_guardian and not chapter.survey_done, "legacy saves start before the guardian")
	travel.arrived = true
	travel.scale_done = true
	chapter.hear_guardian(travel, expedition)
	expect.call(not chapter.heard_guardian and not chapter.light(travel, expedition),
		"arrival and scale alone cannot start the guardian chapter")
	travel.measured = true
	chapter.record_survey(travel, expedition)
	expect.call(not chapter.survey_done, "the survey follows the guardian encounter")
	chapter.hear_guardian(travel, expedition)
	expect.call(chapter.heard_guardian and not chapter.light(travel, expedition), "the guardian opens the survey")
	var resumed: SaveState = SaveState.from_dict(state.to_dict())
	expect.call(resumed.encontro.heard_guardian and not resumed.encontro.survey_done,
		"the survey checkpoint survives reload")
	chapter.record_survey(travel, expedition)
	resumed = SaveState.from_dict(state.to_dict())
	expect.call(resumed.encontro.heard_guardian and resumed.encontro.survey_done
		and not resumed.expedition.story.encontro_lit, "the lighthouse checkpoint survives reload")
	var coins: float = expedition.coins
	var respect: float = expedition.respect
	expect.call(chapter.light(travel, expedition) and expedition.story.encontro_lit,
		"finishing the survey lets the player light the lighthouse")
	expect.call(not chapter.light(travel, expedition)
		and expedition.coins == coins + EncontroChapter.REWARD_COINS
		and expedition.respect == respect + EncontroChapter.REWARD_RESPECT, "the lighthouse pays once")
	legacy = state.to_dict()
	legacy.erase("encontroChapter")
	legacy.erase("riverTravel")
	resumed = SaveState.from_dict(legacy)
	resumed.encontro.hear_guardian(travel, resumed.expedition)
	resumed.encontro.record_survey(travel, resumed.expedition)
	expect.call(resumed.expedition.story.encontro_lit and not resumed.encontro.heard_guardian
		and not chapter.light(travel, resumed.expedition) and resumed.expedition.coins == expedition.coins,
		"an already-lit save stays lit and receives no chapter reward again")
	chapter = EncontroChapter.from_dict({"heardGuardian": "true", "surveyDone": 1})
	expect.call(not chapter.heard_guardian and not chapter.survey_done, "invalid chapter fields fall back")
	chapter = EncontroChapter.from_dict({"surveyDone": true})
	expect.call(chapter.heard_guardian and chapter.survey_done, "a saved survey implies the guardian was heard")
	var survey: Dictionary = EncontroChapter.survey_questions()[0]
	expect.call(survey["options"][survey["correct"]] == "360 m" and "um quinto" in survey["wrong"],
		"the survey converts the 10 m difference and explains a retry")
	expect.call(EncontroChapter.NEGRO_SURVEY[0].distance_to(EncontroChapter.NEGRO_SURVEY[1]) == 20.0
		and EncontroChapter.SOLIMOES_SURVEY[0].distance_to(EncontroChapter.SOLIMOES_SURVEY[1]) == 30.0,
		"the survey readings match the distance between the in-world buoys")
