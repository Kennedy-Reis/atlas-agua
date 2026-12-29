class_name CareiroChapter
extends RefCounted

const REWARD_COINS: int = 50
const REWARD_RESPECT: int = 35
const FAIR_REACH: float = 3.8
const ARRIVAL_TEXT: String = (
	"Careiro da Várzea fica a cerca de 22 a 23 km de Manaus por via fluvial. "
	+ "A sede fica na margem esquerda do Paraná do Careiro."
)

var arrived: bool = false
var fair_done: bool = false


func complete_fair(expedition: ExpeditionState) -> bool:
	if not expedition.story.encontro_lit or not arrived or fair_done:
		return false
	fair_done = true
	expedition.coins += REWARD_COINS
	expedition.respect += REWARD_RESPECT
	return true


func to_dict() -> Dictionary:
	return {"arrived": arrived, "fairDone": fair_done}


static func from_dict(data: Dictionary) -> CareiroChapter:
	var chapter: CareiroChapter = CareiroChapter.new()
	chapter.fair_done = JsonRead.boolean(data, "fairDone", false)
	chapter.arrived = chapter.fair_done or JsonRead.boolean(data, "arrived", false)
	return chapter


static func fair_questions() -> Array[Dictionary]:
	return [{
		"title": "Remando com e contra a correnteza",
		"question": (
			"Para buscar farinha, uma canoa rema 4 km a favor da correnteza e volta pelo mesmo trecho. "
			+ "A canoa avança a 3 km/h em água parada e a correnteza tem 1 km/h. "
			+ "Quanto tempo leva a ida e volta, sem contar a parada?"
		),
		"options": ["2 h", "3 h", "4 h"],
		"correct": 1,
		"wrong": (
			"A favor da correnteza, some 3 + 1. Contra ela, subtraia 3 − 1. "
			+ "Divida os 4 km de cada trecho pela velocidade correspondente e some os tempos."
		),
		"right": "Na ida, 4 ÷ 4 = 1 h. Na volta, 4 ÷ 2 = 2 h. A viagem leva 1 + 2 = 3 h.",
	}]
