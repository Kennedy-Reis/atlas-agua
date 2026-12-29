class_name NovoAiraoChapter
extends RefCounted
## Fourth lighthouse: upstream on the Rio Negro to Novo Airão and the
## Anavilhanas islands. Fishing teaches measuring and releasing under defeso.

const REWARD_COINS: int = 60
const REWARD_RESPECT: int = 50
const FISH_REACH: float = 4.0
const LIGHTHOUSE_SPOT: Vector2 = Vector2(-272, 31)
const LIGHT_REACH: float = 4.2
const LIGHT_REWARD_COINS: int = 70
const LIGHT_REWARD_RESPECT: int = 55
const ARRIVAL_TEXT: String = (
	"Novo Airão fica na margem direita do Rio Negro, a cerca de 143 km de Manaus "
	+ "por via fluvial. Em frente está o arquipélago de Anavilhanas, com mais de 400 ilhas."
)

static var _board: ObjectiveGuidance = ObjectiveGuidance.new(
	"Embarque rumo a Novo Airão",
	"Volte ao atracadouro de Careiro ou ao Porto Flutuante e escolha Embarcar. A rota segue rio acima, a oeste de Manaus, pelo Rio Negro.",
	"Atracadouro", WorldLayout.CAREIRO_LANDING
)
static var _sail: ObjectiveGuidance = ObjectiveGuidance.new(
	"Navegue até Novo Airão",
	"Siga rio acima, a oeste de Manaus, entre as ilhas de Anavilhanas, até o atracadouro de Novo Airão. No jogo são cerca de 320 m; no rio de verdade, cerca de 143 km desde Manaus.",
	"Novo Airão", WorldLayout.NOVO_DOCK
)
static var _land: ObjectiveGuidance = ObjectiveGuidance.new(
	"Desembarque em Novo Airão",
	"No atracadouro de Novo Airão, em frente às ilhas de Anavilhanas, escolha Desembarcar e siga pela passarela até a Iara pescadora.",
	"Atracadouro de Novo Airão", WorldLayout.NOVO_DOCK
)
static var _fish: ObjectiveGuidance = ObjectiveGuidance.new(
	"Meça e solte com a Iara",
	"Siga pela passarela até a Iara, pescadora de Novo Airão, junto à régua de peixe. Escolha Medir o peixe e decida pelo defeso.",
	"Iara pescadora", WorldLayout.NOVO_FISH
)
static var _light: ObjectiveGuidance = ObjectiveGuidance.new(
	"Acenda o Farol de Novo Airão",
	"O peixe foi medido e solto para crescer. Siga pela passarela até o farol azul e branco e escolha Acender o farol.",
	"Farol de Novo Airão", LIGHTHOUSE_SPOT
)
static var _reboard: ObjectiveGuidance = ObjectiveGuidance.new(
	"Reembarque em Novo Airão",
	"O Farol de Novo Airão está aceso. Volte pela passarela ao atracadouro e escolha Embarcar para seguir a viagem.",
	"Atracadouro de Novo Airão", WorldLayout.NOVO_LANDING
)
static var _explore: ObjectiveGuidance = ObjectiveGuidance.new(
	"Explore Novo Airão",
	"Com o Farol de Novo Airão aceso, explore a passarela, as canoas e a vista das Anavilhanas ou embarque para navegar.",
	"Novo Airão"
)

var arrived: bool = false
var fish_done: bool = false


func objective(spot: Vector2, sailing: bool, lit: bool = false) -> ObjectiveGuidance:
	if sailing:
		return _land if WorldLayout.at_novo_dock(spot) else _sail
	if WorldLayout.NOVO_DECK.has_point(spot):
		if not fish_done:
			return _fish
		return _reboard if lit else _light
	return _explore if fish_done and lit else _board


func complete_fish(expedition: ExpeditionState) -> bool:
	if not expedition.story.careiro_lit or not arrived or fish_done:
		return false
	fish_done = true
	expedition.story.fish_released_with_iara += 1
	expedition.coins += REWARD_COINS
	expedition.respect += REWARD_RESPECT
	return true


## Lights the fourth lighthouse exactly once, after measuring and releasing.
func light(expedition: ExpeditionState) -> bool:
	if not expedition.story.careiro_lit or not fish_done or expedition.story.novo_airao_lit:
		return false
	expedition.story.novo_airao_lit = true
	expedition.seals["novo_airao"] = true
	expedition.coins += LIGHT_REWARD_COINS
	expedition.respect += LIGHT_REWARD_RESPECT
	return true


func to_dict() -> Dictionary:
	return {"arrived": arrived, "fishDone": fish_done}


static func from_dict(data: Dictionary) -> NovoAiraoChapter:
	var chapter: NovoAiraoChapter = NovoAiraoChapter.new()
	chapter.fish_done = JsonRead.boolean(data, "fishDone", false)
	chapter.arrived = chapter.fish_done or JsonRead.boolean(data, "arrived", false)
	return chapter


static func fish_questions() -> Array[Dictionary]:
	return [{
		"title": "Medir antes de decidir",
		"question": (
			"No defeso, a régua deste exercício marca 25 cm como tamanho mínimo. "
			+ "O peixe da Iara mede 18 cm. Quantos centímetros faltam para ele atingir o mínimo?"
		),
		"options": ["5 cm", "7 cm", "43 cm"],
		"correct": 1,
		"wrong": "Subtraia o tamanho do peixe do mínimo: 25 − 18. Se ainda falta, o peixe volta para a água.",
		"right": "25 − 18 = 7 cm. Ainda falta crescer, então soltamos o peixe para crescer e se reproduzir.",
	}]
