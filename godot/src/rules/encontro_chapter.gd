class_name EncontroChapter
extends RefCounted
## The guardian's survey follows the crossing. The existing lighthouse flag
## is also the payout guard, including for saves that predate this chapter.

const REWARD_COINS: int = 60
const REWARD_RESPECT: int = 45
## Off-map target for the next chapter on the game's map.
const CAREIRO_ROUTE_HINT: Vector2 = Vector2(720, 125)
const NEGRO_SURVEY: Array[Vector2] = [Vector2(538, 59), Vector2(558, 59)]
const SOLIMOES_SURVEY: Array[Vector2] = [Vector2(532, 89), Vector2(562, 89)]

var heard_guardian: bool = false
var survey_done: bool = false


func hear_guardian(travel: RiverTravel, expedition: ExpeditionState) -> void:
	if _is_open(travel, expedition):
		heard_guardian = true


func record_survey(travel: RiverTravel, expedition: ExpeditionState) -> void:
	if heard_guardian and _is_open(travel, expedition):
		survey_done = true


func light(travel: RiverTravel, expedition: ExpeditionState) -> bool:
	if not survey_done or not _is_open(travel, expedition):
		return false
	expedition.story.encontro_lit = true
	expedition.coins += REWARD_COINS
	expedition.respect += REWARD_RESPECT
	return true


func _is_open(travel: RiverTravel, expedition: ExpeditionState) -> bool:
	return expedition.story.manaus_lit and not expedition.story.encontro_lit and travel.is_complete()


func to_dict() -> Dictionary:
	return {"heardGuardian": heard_guardian, "surveyDone": survey_done}


static func from_dict(data: Dictionary) -> EncontroChapter:
	var chapter: EncontroChapter = EncontroChapter.new()
	chapter.survey_done = JsonRead.boolean(data, "surveyDone", false)
	chapter.heard_guardian = chapter.survey_done or JsonRead.boolean(data, "heardGuardian", false)
	return chapter


## A fictional conversation. The buoy readings are exercise values and the
## conversion uses the crossing's declared game scale, not field measurements.
static func guardian_dialog() -> Array[String]:
	return [
		"Sou a Cobra Grande. Cuido do encontro dos rios. Chegue devagar e repare nas duas águas.",
		"O termômetro ajudou a testar o que você ouviu sobre os rios. Agora use as boias para conferir distâncias.",
		"As boias marcam um trecho em cada rio. Compare os trechos no Atlas. Depois acenderemos o farol para orientar quem navega.",
	]


static func survey_questions() -> Array[Dictionary]:
	return [{
		"title": "Distâncias entre boias",
		"question": (
			"O Atlas mediu 20 m entre as boias do Negro e 30 m entre as do Solimões, no jogo. "
			+ "Na escala da travessia, cada 50 m no jogo representam cerca de 1 km no rio. "
			+ "Quantos metros a mais o trecho do Solimões representa no rio?"
		),
		"options": ["10 m", "200 m", "1.000 m"],
		"correct": 1,
		"wrong": "A diferença no jogo é 30 − 20 = 10 m. Isso é um quinto de 50 m. Quanto é um quinto de 1.000 m?",
		"right": "30 − 20 = 10 m no jogo. Pela escala do Atlas, 1.000 ÷ 5 = 200 m. O trecho do Solimões representa cerca de 200 m a mais.",
	}]
