class_name EncontroChapter
extends RefCounted
## The guardian's survey follows the crossing. The existing lighthouse flag
## is also the payout guard, including for saves that predate this chapter.

const REWARD_COINS: int = 60
const REWARD_RESPECT: int = 45
const GUARDIAN_SPOT: Vector2 = Vector2(548, 83)
const NEGRO_SURVEY: Array[Vector2] = [Vector2(538, 59), Vector2(558, 59)]
const SOLIMOES_SURVEY: Array[Vector2] = [Vector2(532, 89), Vector2(562, 89)]
const SURVEY_SPOT: Vector2 = (NEGRO_SURVEY[0] + NEGRO_SURVEY[1] + SOLIMOES_SURVEY[0] + SOLIMOES_SURVEY[1]) / 4.0

static var _guardian: ObjectiveGuidance = ObjectiveGuidance.new(
	"Ouça a Cobra Grande",
	"Fique a bordo no Encontro das Águas, perto das boias dos dois rios. Escolha Ouvir a Cobra Grande e aceite medir com o Atlas.",
	"Cobra Grande", GUARDIAN_SPOT
)
static var _survey: ObjectiveGuidance = ObjectiveGuidance.new(
	"Meça entre as boias",
	"No barco, junto às boias do Negro e do Solimões, escolha Medir entre as boias. Compare os trechos e use a escala do Atlas.",
	"Boias dos dois rios", SURVEY_SPOT
)
## The lighthouse is activated from the river, beside the survey buoys.
static var _light: ObjectiveGuidance = ObjectiveGuidance.new(
	"Acenda o Farol do Encontro",
	"Fique a bordo junto às boias do Encontro das Águas e escolha Acender o farol para ligar o Farol do Encontro na margem.",
	"Farol do Encontro", SURVEY_SPOT
)

var heard_guardian: bool = false
var survey_done: bool = false


func objective() -> ObjectiveGuidance:
	if not heard_guardian:
		return _guardian
	return _light if survey_done else _survey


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
			+ "Na escala da travessia, cada 50 m no jogo representam cerca de 1,8 km no rio. "
			+ "Quantos metros a mais o trecho do Solimões representa no rio?"
		),
		"options": ["10 m", "360 m", "1.800 m"],
		"correct": 1,
		"wrong": "A diferença no jogo é 30 − 20 = 10 m. Isso é um quinto de 50 m. Quanto é um quinto de 1.800 m?",
		"right": "30 − 20 = 10 m no jogo. Pela escala do Atlas, 1.800 ÷ 5 = 360 m. O trecho do Solimões representa cerca de 360 m a mais.",
	}]
