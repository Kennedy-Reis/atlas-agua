class_name SaveState
extends RefCounted
## Everything that survives closing the game. Reading never fails: a damaged or
## unknown field falls back to its default.

const VERSION: int = 2
const PREVIOUS_VERSION: int = 1

var band: String = GradeBands.DEFAULT_BAND
var position: Vector3 = WorldLayout.SPAWN
var yaw: float = WorldLayout.SPAWN_YAW
var aboard: bool = false
var dialog_done: bool = false
var challenge_done: bool = false
var adaptive: AdaptiveState = AdaptiveState.new()
## QualityPolicy.AUTO, or the level chosen by hand.
var quality_choice: int = QualityPolicy.AUTO
var diagnostics: bool = false
var expedition: ExpeditionState = ExpeditionState.new()
## Godot-only chapter progress; older saves simply do not carry it.
var chapter: ManausChapter = ManausChapter.new()


func to_dict() -> Dictionary[String, Variant]:
	return {
		"version": VERSION,
		"band": band,
		"position": [position.x, position.y, position.z],
		"yaw": yaw,
		"aboard": aboard,
		"dialogDone": dialog_done,
		"challengeDone": challenge_done,
		"adaptive": adaptive.to_dict(),
		"qualityChoice": quality_choice,
		"diagnostics": diagnostics,
		"expedition": expedition.to_dict(),
		"manausChapter": chapter.to_dict(),
	}


static func from_dict(data: Dictionary) -> SaveState:
	var state: SaveState = SaveState.new()
	var version: float = JsonRead.number(data, "version", 0)
	if version != VERSION and version != PREVIOUS_VERSION:
		return state
	state.band = GradeBands.normalize(JsonRead.text(data, "band", ""))
	state.dialog_done = JsonRead.boolean(data, "dialogDone", false)
	state.challenge_done = JsonRead.boolean(data, "challengeDone", false)
	state.adaptive = AdaptiveState.from_dict(JsonRead.dict(data, "adaptive"))
	state.quality_choice = clampi(
		JsonRead.integer(data, "qualityChoice", QualityPolicy.AUTO),
		QualityPolicy.AUTO,
		QualityPolicy.LEVELS.size() - 1
	)
	state.diagnostics = JsonRead.boolean(data, "diagnostics", false)
	state.expedition = ExpeditionState.from_dict(JsonRead.dict(data, "expedition"))
	if version == PREVIOUS_VERSION:
		state.expedition.age_profile = state.band
	state.chapter = ManausChapter.restored(
		JsonRead.dict(data, "manausChapter"), state.expedition.story.manaus_lit
	)
	state._read_place(data)
	return state


## A place the player cannot stand on, such as inside a wall, becomes the start.
func _read_place(data: Dictionary) -> void:
	aboard = JsonRead.boolean(data, "aboard", false)
	if aboard:
		position = WorldLayout.DECK_SPOT
		return
	var saved: Array = JsonRead.array(data, "position")
	if saved.size() != 3:
		return
	var axes: Dictionary = {"x": saved[0], "z": saved[2]}
	var spot: Vector2 = Vector2(
		JsonRead.number(axes, "x", INF), JsonRead.number(axes, "z", INF)
	)
	if not WorldLayout.is_walkable(spot):
		return
	position = Vector3(spot.x, WorldLayout.height_at(spot), spot.y)
	yaw = JsonRead.number(data, "yaw", WorldLayout.SPAWN_YAW)
