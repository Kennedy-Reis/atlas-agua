class_name Interactions
extends RefCounted
## What the player can do from a given place. Chapter steps win over
## landmark visits at the same spot, so a visit never steals the action
## button from the work in progress.

const NONE: String = ""
const TALK: String = "talk"
const PET_JIMIN: String = "pet_jimin"
const GAUGE: String = "gauge"
const FORECAST: String = "forecast"
const HOLD: String = "hold"
const LANDMARK_PREFIX: String = "landmark:"
const EMBARK: String = "embark"
const DISEMBARK: String = "disembark"
const SCALE: String = "scale"
const MEASURE: String = "measure"
const GUARDIAN: String = "guardian"
const SURVEY: String = "survey"
const LIGHT_ENCONTRO: String = "light_encontro"
const CAREIRO_FAIR: String = "careiro_fair"
const LIGHT_CAREIRO: String = "light_careiro"
const NOVO_FISH: String = "novo_fish"
const LIGHT_NOVO: String = "light_novo"
const CUSTOMIZE: String = "customize"
const PIRATE_RACE: String = "pirate_race"
const PIRATE_ESCAPE: String = "pirate_escape"
const ITA_FREIGHT: String = "ita_freight"
const LIGHT_ITA: String = "light_ita"

const PROMPTS: Dictionary[String, String] = {
	TALK: "Conversar",
	PET_JIMIN: "Acariciar Jimin",
	GAUGE: "Ler a régua",
	FORECAST: "Registrar previsão",
	HOLD: "Carregar o porão",
	EMBARK: "Embarcar",
	DISEMBARK: "Desembarcar",
	SCALE: "Abrir o Atlas",
	MEASURE: "Medir os rios",
	GUARDIAN: "Ouvir a Cobra Grande",
	SURVEY: "Medir entre as boias",
	LIGHT_ENCONTRO: "Acender o farol",
	CAREIRO_FAIR: "Planejar o abastecimento",
	LIGHT_CAREIRO: "Acender o farol",
	NOVO_FISH: "Medir o peixe",
	LIGHT_NOVO: "Acender o farol",
	CUSTOMIZE: "Personalizar o barco",
	PIRATE_RACE: "Correr de lancha",
	PIRATE_ESCAPE: "Escapar dos piratas",
	ITA_FREIGHT: "Fechar o frete de grãos",
	LIGHT_ITA: "Acender o farol",
}


static func available(
	spot: Vector2, aboard: bool, chapter: ManausChapter = null, travel: RiverTravel = null,
	encontro: EncontroChapter = null, encontro_lit: bool = false, careiro: CareiroChapter = null,
	careiro_lit: bool = false, novo: NovoAiraoChapter = null, novo_lit: bool = false,
	pirate: PirateRace = null, ita: ItacoatiaraChapter = null, ita_lit: bool = false
) -> String:
	if aboard:
		if novo_lit and pirate != null and spot.x < -170.0 and not pirate.escape_done:
			return PIRATE_ESCAPE if pirate.race_done else PIRATE_RACE
		if travel == null or spot.distance_to(WorldLayout.BOAT_DOCK) <= WorldLayout.DOCK_RANGE:
			return DISEMBARK
		if encontro_lit and WorldLayout.at_careiro_dock(spot):
			return DISEMBARK
		if careiro_lit and WorldLayout.at_novo_dock(spot):
			return DISEMBARK
		if novo_lit and WorldLayout.at_ita_dock(spot):
			return DISEMBARK
		var at_confluence: bool = WorldLayout.at_confluence(spot)
		if encontro_lit:
			return MEASURE if at_confluence and travel.is_complete() else NONE
		if not travel.scale_done:
			return SCALE
		if not at_confluence:
			return NONE
		if encontro == null or not travel.is_complete():
			return MEASURE
		if not encontro.heard_guardian:
			return GUARDIAN
		return LIGHT_ENCONTRO if encontro.survey_done else SURVEY
	if novo_lit and WorldLayout.ITA_DECK.has_point(spot):
		if spot.distance_to(WorldLayout.ITA_LANDING) <= WorldLayout.EMBARK_RANGE:
			return EMBARK
		if ita != null and ita.arrived and not ita.freight_done \
				and spot.distance_to(WorldLayout.ITA_PORT) <= ItacoatiaraChapter.FREIGHT_REACH:
			return ITA_FREIGHT
		if ita != null and ita.freight_done and not ita_lit \
				and spot.distance_to(ItacoatiaraChapter.LIGHTHOUSE_SPOT) <= ItacoatiaraChapter.LIGHT_REACH:
			return LIGHT_ITA
		return NONE
	if careiro_lit and WorldLayout.NOVO_DECK.has_point(spot):
		if spot.distance_to(WorldLayout.NOVO_LANDING) <= WorldLayout.EMBARK_RANGE:
			return EMBARK
		if novo != null and novo.arrived and not novo.fish_done \
				and spot.distance_to(WorldLayout.NOVO_FISH) <= NovoAiraoChapter.FISH_REACH:
			return NOVO_FISH
		if novo != null and novo.fish_done and not novo_lit \
				and spot.distance_to(NovoAiraoChapter.LIGHTHOUSE_SPOT) <= NovoAiraoChapter.LIGHT_REACH:
			return LIGHT_NOVO
		if spot.distance_to(PirateRace.WORKSHOP_SPOT) <= 3.8:
			return CUSTOMIZE
		return NONE
	if encontro_lit and WorldLayout.CAREIRO_DECK.has_point(spot):
		if spot.distance_to(WorldLayout.CAREIRO_LANDING) <= WorldLayout.EMBARK_RANGE:
			return EMBARK
		if careiro != null and careiro.arrived and not careiro.fair_done \
				and spot.distance_to(WorldLayout.CAREIRO_FAIR) <= CareiroChapter.FAIR_REACH:
			return CAREIRO_FAIR
		if careiro != null and careiro.fair_done and not careiro_lit \
				and spot.distance_to(CareiroChapter.LIGHTHOUSE_SPOT) <= CareiroChapter.LIGHT_REACH:
			return LIGHT_CAREIRO
		return NONE
	var at_boarding: bool = spot.distance_to(WorldLayout.PIER_SPOT_2D) <= WorldLayout.EMBARK_RANGE
	if travel != null and at_boarding:
		return EMBARK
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
	if spot.distance_to(PirateRace.CUSTOM_SPOT) <= 3.4:
		return CUSTOMIZE
	var landmark_id: String = _landmark_at(spot)
	if not landmark_id.is_empty():
		return LANDMARK_PREFIX + landmark_id
	if at_boarding:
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
