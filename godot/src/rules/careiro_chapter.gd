class_name CareiroChapter
extends RefCounted

const REWARD_COINS: int = 50
const REWARD_RESPECT: int = 35
const FAIR_REACH: float = 3.8
const LIGHTHOUSE_SPOT: Vector2 = Vector2(676, 31)
const LIGHT_REACH: float = 4.2
const LIGHT_REWARD_COINS: int = 60
const LIGHT_REWARD_RESPECT: int = 45
const ARRIVAL_TEXT: String = (
	"Careiro da Várzea fica a cerca de 22 a 23 km de Manaus por via fluvial. "
	+ "A sede fica na margem esquerda do Paraná do Careiro."
)

static var _board: ObjectiveGuidance = ObjectiveGuidance.new(
	"Embarque rumo a Careiro",
	"Vá à prancha de embarque no cais do Porto Flutuante, em Manaus. Escolha Embarcar para partir rumo a Careiro da Várzea.",
	"Porto Flutuante", WorldLayout.PIER_SPOT_2D
)
static var _sail: ObjectiveGuidance = ObjectiveGuidance.new(
	"Navegue até Careiro da Várzea",
	"Siga rio abaixo, a leste do Encontro das Águas, até o atracadouro de madeira junto às palafitas de Careiro da Várzea.",
	"Careiro da Várzea", WorldLayout.CAREIRO_DOCK
)
static var _land: ObjectiveGuidance = ObjectiveGuidance.new(
	"Desembarque em Careiro",
	"No atracadouro de Careiro da Várzea, junto às palafitas, escolha Desembarcar para seguir a pé até a feira.",
	"Atracadouro de Careiro", WorldLayout.CAREIRO_DOCK
)
static var _fair: ObjectiveGuidance = ObjectiveGuidance.new(
	"Planeje o abastecimento na feira",
	"Siga pela passarela até as barracas da Feira de Careiro. Escolha Planejar o abastecimento e calcule o tempo de ida e volta da canoa.",
	"Feira de Careiro", WorldLayout.CAREIRO_FAIR
)
static var _light: ObjectiveGuidance = ObjectiveGuidance.new(
	"Acenda o Farol de Careiro",
	"O abastecimento está planejado. Siga pela passarela até o farol vermelho e branco, ao lado da feira, e escolha Acender o farol.",
	"Farol de Careiro", LIGHTHOUSE_SPOT
)
static var _reboard: ObjectiveGuidance = ObjectiveGuidance.new(
	"Reembarque em Careiro",
	"O Farol de Careiro está aceso. Volte pela passarela ao atracadouro de Careiro e escolha Embarcar para retornar a Manaus.",
	"Atracadouro de Careiro", WorldLayout.CAREIRO_LANDING
)
static var _return: ObjectiveGuidance = ObjectiveGuidance.new(
	"Volte ao Porto Flutuante",
	"Navegue rio acima, a oeste de Careiro, passe pelo Encontro das Águas e aproxime-se do cais do Porto Flutuante em Manaus.",
	"Porto Flutuante", WorldLayout.BOAT_DOCK
)
static var _disembark: ObjectiveGuidance = ObjectiveGuidance.new(
	"Desembarque em Manaus",
	"Junto ao cais do Porto Flutuante, em Manaus, escolha Desembarcar para encerrar a travessia.",
	"Porto Flutuante", WorldLayout.BOAT_DOCK
)
static var _explore: ObjectiveGuidance = ObjectiveGuidance.new(
	"Explore a orla de Manaus",
	"Com o Farol de Careiro aceso, explore a pé a orla de Manaus ou embarque no Porto Flutuante para navegar.",
	"Orla de Manaus"
)

var arrived: bool = false
var fair_done: bool = false


func objective(spot: Vector2, sailing: bool, lit: bool = false) -> ObjectiveGuidance:
	if sailing:
		if fair_done and lit:
			return _disembark if spot.distance_to(WorldLayout.BOAT_DOCK) <= WorldLayout.DOCK_RANGE else _return
		return _land if WorldLayout.at_careiro_dock(spot) else _sail
	if WorldLayout.CAREIRO_DECK.has_point(spot):
		if not fair_done:
			return _fair
		return _reboard if lit else _light
	return _explore if fair_done and lit else _board


func complete_fair(expedition: ExpeditionState) -> bool:
	if not expedition.story.encontro_lit or not arrived or fair_done:
		return false
	fair_done = true
	expedition.coins += REWARD_COINS
	expedition.respect += REWARD_RESPECT
	return true


## Lights the third lighthouse exactly once, after the fair supply run.
func light(expedition: ExpeditionState) -> bool:
	if not expedition.story.encontro_lit or not fair_done or expedition.story.careiro_lit:
		return false
	expedition.story.careiro_lit = true
	expedition.seals["careiro"] = true
	expedition.coins += LIGHT_REWARD_COINS
	expedition.respect += LIGHT_REWARD_RESPECT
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
