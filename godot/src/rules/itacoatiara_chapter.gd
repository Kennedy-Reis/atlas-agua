class_name ItacoatiaraChapter
extends RefCounted
## Fifth lighthouse: downstream on the Amazonas to Itacoatiara, the painted
## stone port. Grain freight pays the next instalment of the father's debt;
## lighting the lighthouse opens a safe route with no toll to Seu Acelino.

const FREIGHT_REACH: float = 4.0
const LIGHTHOUSE_SPOT: Vector2 = Vector2(938, 31)
const LIGHT_REACH: float = 4.2
## Freight maths: 12 sacks at R$ 15 = R$ 180; fuel R$ 60 and the debt
## instalment R$ 80 leave R$ 40 in Erick's pocket.
const DEBT_INSTALMENT: int = 80
const REWARD_COINS: int = 40
const REWARD_RESPECT: int = 55
const LIGHT_REWARD_COINS: int = 80
const LIGHT_REWARD_RESPECT: int = 60
const ARRIVAL_TEXT: String = (
	"Itacoatiara, a Cidade da Pedra Pintada, fica na margem esquerda do rio "
	+ "Amazonas, a cerca de 200 km de Manaus por via fluvial. O porto de grãos "
	+ "movimenta soja e milho; com o farol apagado, a turma do Seu Acelino cobra "
	+ "pedágio de quem chega à noite."
)

static var _board: ObjectiveGuidance = ObjectiveGuidance.new(
	"Embarque rumo a Itacoatiara",
	"A próxima parcela da dívida do pai vence em Itacoatiara. Volte a um atracadouro e escolha Embarcar: a rota desce o Amazonas, a leste de Manaus, sem pagar pedágio ao Seu Acelino.",
	"Atracadouro", WorldLayout.CAREIRO_LANDING
)
static var _sail: ObjectiveGuidance = ObjectiveGuidance.new(
	"Navegue até Itacoatiara",
	"Desça o rio Amazonas, a leste de Manaus e depois do Careiro, até o porto de Itacoatiara. No jogo são cerca de 900 m; no rio de verdade, cerca de 200 km desde Manaus.",
	"Itacoatiara", WorldLayout.ITA_DOCK
)
static var _land: ObjectiveGuidance = ObjectiveGuidance.new(
	"Desembarque em Itacoatiara",
	"No porto de Itacoatiara, junto aos silos de grãos, escolha Desembarcar e siga pela passarela até o conferente do porto.",
	"Porto de Itacoatiara", WorldLayout.ITA_DOCK
)
static var _freight: ObjectiveGuidance = ObjectiveGuidance.new(
	"Feche o frete de grãos e pague a parcela",
	"Siga pela passarela até o conferente do porto de Itacoatiara. Escolha Fechar o frete: a conta paga o combustível e a parcela da dívida do pai, da aposta de dominó com o Seu Acelino.",
	"Conferente do porto", WorldLayout.ITA_PORT
)
static var _light: ObjectiveGuidance = ObjectiveGuidance.new(
	"Acenda o Farol de Itacoatiara",
	"Parcela paga e frete fechado na conta certa. Siga pela passarela até o farol verde e branco e escolha Acender o farol: rota segura, sem pedágio.",
	"Farol de Itacoatiara", LIGHTHOUSE_SPOT
)
static var _reboard: ObjectiveGuidance = ObjectiveGuidance.new(
	"Reembarque em Itacoatiara",
	"O Farol de Itacoatiara está aceso e a rota ficou segura. Volte pela passarela ao porto e escolha Embarcar para seguir a viagem.",
	"Porto de Itacoatiara", WorldLayout.ITA_LANDING
)
static var _explore: ObjectiveGuidance = ObjectiveGuidance.new(
	"Explore Itacoatiara",
	"Com o Farol de Itacoatiara aceso, explore a passarela, a Pedra Pintada e os silos ou embarque para navegar.",
	"Itacoatiara"
)

var arrived: bool = false
var freight_done: bool = false


func objective(spot: Vector2, sailing: bool, lit: bool = false) -> ObjectiveGuidance:
	if sailing:
		return _land if WorldLayout.at_ita_dock(spot) else _sail
	if WorldLayout.ITA_DECK.has_point(spot):
		if not freight_done:
			return _freight
		return _reboard if lit else _light
	return _explore if freight_done and lit else _board


func complete_freight(expedition: ExpeditionState) -> bool:
	if not expedition.story.novo_airao_lit or not arrived or freight_done:
		return false
	freight_done = true
	expedition.coins += REWARD_COINS
	expedition.respect += REWARD_RESPECT
	return true


## Lights the fifth lighthouse exactly once, after the freight pays the debt.
func light(expedition: ExpeditionState) -> bool:
	if not expedition.story.novo_airao_lit or not freight_done \
			or expedition.story.itacoatiara_lit:
		return false
	expedition.story.itacoatiara_lit = true
	expedition.seals["itacoatiara"] = true
	expedition.coins += LIGHT_REWARD_COINS
	expedition.respect += LIGHT_REWARD_RESPECT
	return true


func to_dict() -> Dictionary:
	return {"arrived": arrived, "freightDone": freight_done}


static func from_dict(data: Dictionary) -> ItacoatiaraChapter:
	var chapter: ItacoatiaraChapter = ItacoatiaraChapter.new()
	chapter.freight_done = JsonRead.boolean(data, "freightDone", false)
	chapter.arrived = chapter.freight_done or JsonRead.boolean(data, "arrived", false)
	return chapter


static func freight_questions() -> Array[Dictionary]:
	return [{
		"title": "Frete, combustível e parcela",
		"question": (
			"O conferente fecha 12 sacas de grãos a R$ 15 cada. Do frete saem "
			+ "R$ 60 de combustível e a parcela de R$ 80 da dívida do pai. "
			+ "Quanto sobra no bolso do Erick?"
		),
		"options": ["R$ 40", "R$ 100", "R$ 180"],
		"correct": 0,
		"wrong": "Primeiro o frete inteiro: 12 × 15. Depois tire combustível e parcela.",
		"right": "12 × 15 = 180; 180 − 60 − 80 = R$ 40. Parcela paga, da aposta de dominó com o Seu Acelino.",
	}]
