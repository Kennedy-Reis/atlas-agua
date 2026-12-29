class_name SaveState
extends RefCounted
## Everything that survives closing the game. Reading never fails: a damaged or
## unknown field falls back to its default.

const VERSION: int = 2
const PREVIOUS_VERSION: int = 1

var band: String = GradeBands.DEFAULT_BAND
## The boat's centre and heading while sailing, the player's pose otherwise.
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
var river_travel: RiverTravel = RiverTravel.new()
var encontro: EncontroChapter = EncontroChapter.new()
var careiro: CareiroChapter = CareiroChapter.new()
var novo: NovoAiraoChapter = NovoAiraoChapter.new()
var pirate: PirateRace = PirateRace.new()
var ita: ItacoatiaraChapter = ItacoatiaraChapter.new()


func is_sailing() -> bool:
	return aboard and expedition.story.manaus_lit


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
		"riverTravel": river_travel.to_dict(),
		"encontroChapter": encontro.to_dict(),
		"careiroChapter": careiro.to_dict(),
		"novoAiraoChapter": novo.to_dict(),
		"pirateRace": pirate.to_dict(),
		"itacoatiaraChapter": ita.to_dict(),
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
	state.river_travel = RiverTravel.from_dict(JsonRead.dict(data, "riverTravel"))
	state.encontro = EncontroChapter.from_dict(JsonRead.dict(data, "encontroChapter"))
	state.careiro = CareiroChapter.from_dict(JsonRead.dict(data, "careiroChapter"))
	state.novo = NovoAiraoChapter.from_dict(JsonRead.dict(data, "novoAiraoChapter"))
	state.pirate = PirateRace.from_dict(JsonRead.dict(data, "pirateRace"))
	state.ita = ItacoatiaraChapter.from_dict(JsonRead.dict(data, "itacoatiaraChapter"))
	state._read_place(data)
	return state


## A place the player cannot stand on, such as inside a wall, becomes the start.
func _read_place(data: Dictionary) -> void:
	aboard = JsonRead.boolean(data, "aboard", false)
	var saved: Array = JsonRead.array(data, "position")
	var axes: Dictionary = {"x": saved[0], "z": saved[2]} if saved.size() == 3 else {}
	var spot: Vector2 = Vector2(
		JsonRead.number(axes, "x", INF), JsonRead.number(axes, "z", INF)
	)
	if is_sailing():
		position = WorldLayout.BOAT_CENTER
		yaw = WorldLayout.BOAT_DOCK_YAW
		var heading: float = wrapf(JsonRead.number(data, "yaw", yaw), -PI, PI)
		if river_travel.departed and spot.is_finite() \
				and spot.distance_squared_to(WorldLayout.keep_boat_in_channel(
					spot, heading, expedition.story.encontro_lit, expedition.story.careiro_lit,
					expedition.story.novo_airao_lit
				)) <= 0.000001:
			position = Vector3(spot.x, WorldLayout.WATER_Y, spot.y)
			yaw = heading
		return
	if aboard:
		position = WorldLayout.DECK_SPOT
		return
	if not WorldLayout.is_walkable(spot):
		return
	if WorldLayout.ITA_DECK.has_point(spot):
		if not expedition.story.novo_airao_lit:
			return
		ita.arrived = true
	if WorldLayout.NOVO_DECK.has_point(spot):
		if not expedition.story.careiro_lit:
			return
		novo.arrived = true
	if WorldLayout.CAREIRO_DECK.has_point(spot):
		if not expedition.story.encontro_lit:
			return
		careiro.arrived = true
	position = Vector3(spot.x, WorldLayout.height_at(spot), spot.y)
	yaw = JsonRead.number(data, "yaw", WorldLayout.SPAWN_YAW)
