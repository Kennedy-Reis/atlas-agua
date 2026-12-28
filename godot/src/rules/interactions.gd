class_name Interactions
extends RefCounted
## What the player can do from a given place. Chapter steps win over
## landmark visits at the same spot, so a visit never steals the action
## button from the work in progress.

const NONE: String = ""
const TALK: String = "talk"
const GAUGE: String = "gauge"
const FORECAST: String = "forecast"
const HOLD: String = "hold"
const LANDMARK_PREFIX: String = "landmark:"
const EMBARK: String = "embark"
const DISEMBARK: String = "disembark"

const PROMPTS: Dictionary[String, String] = {
	TALK: "Conversar",
	GAUGE: "Ler a régua",
	FORECAST: "Registrar previsão",
	HOLD: "Carregar o porão",
	EMBARK: "Embarcar",
	DISEMBARK: "Desembarcar",
}


static func available(spot: Vector2, aboard: bool, chapter: ManausChapter = null) -> String:
	if aboard:
		return DISEMBARK
	if spot.distance_to(WorldLayout.VENDOR) <= WorldLayout.TALK_RANGE:
		return TALK
	if chapter != null:
		if chapter.step == ManausChapter.STEP_GAUGE and _near(spot, ManausChapter.GAUGE_SPOT):
			return GAUGE
		if chapter.step == ManausChapter.STEP_FORECAST and _near(spot, ManausChapter.GAUGE_SPOT):
			return FORECAST
		if chapter.step in [ManausChapter.STEP_HOLD, ManausChapter.STEP_DONE] \
				and _near(spot, ManausChapter.HOLD_SPOT):
			return HOLD
	var landmark_id: String = _landmark_at(spot)
	if not landmark_id.is_empty():
		return LANDMARK_PREFIX + landmark_id
	if spot.distance_to(WorldLayout.PIER_SPOT_2D) <= WorldLayout.EMBARK_RANGE:
		return EMBARK
	return NONE


## Text of the action button; empty when there is nothing to do.
static func prompt(action: String) -> String:
	if action.begins_with(LANDMARK_PREFIX):
		var entry: Dictionary = ManausChapter.landmark(action.trim_prefix(LANDMARK_PREFIX))
		return "Conhecer: " + str(entry.get("name", ""))
	return PROMPTS[action] if PROMPTS.has(action) else ""


static func _near(spot: Vector2, target: Vector2) -> bool:
	return spot.distance_to(target) <= ManausChapter.REACH


static func _landmark_at(spot: Vector2) -> String:
	var best: String = ""
	var best_distance: float = ManausChapter.REACH
	for entry: Dictionary in ManausChapter.LANDMARKS:
		var distance: float = spot.distance_to(entry["spot"] as Vector2)
		if distance <= best_distance:
			best_distance = distance
			best = str(entry["id"])
	return best
