class_name RiverTravel
extends RefCounted
## Progress and Atlas questions for the crossing from Manaus.

const REWARD_COINS: int = 40
const REWARD_RESPECT: int = 30

static var _board: ObjectiveGuidance = ObjectiveGuidance.new(
	"Embarque no Porto Flutuante",
	"Vá até a prancha de embarque no cais do Porto Flutuante, em Manaus. Escolha Embarcar para assumir o leme.",
	"Porto Flutuante", WorldLayout.PIER_SPOT_2D
)
static var _sail: ObjectiveGuidance = ObjectiveGuidance.new(
	"Navegue até o Encontro das Águas",
	"Avance e vire para seguir rio abaixo, a leste do Porto Flutuante. Aproxime o barco da faixa onde o Negro e o Solimões se encontram.",
	"Encontro das Águas", WorldLayout.ARRIVAL
)
static var _scale: ObjectiveGuidance = ObjectiveGuidance.new(
	"Resolva a escala no Atlas",
	"No barco, junto à faixa das duas águas, escolha Abrir o Atlas. Use a escala para converter a distância do jogo em quilômetros no rio.",
	"Encontro das Águas", WorldLayout.ARRIVAL
)
static var _temperature: ObjectiveGuidance = ObjectiveGuidance.new(
	"Meça a temperatura dos rios",
	"No barco, onde o Negro encontra o Solimões, escolha Medir os rios. Compare as duas temperaturas no termômetro.",
	"Encontro das Águas", WorldLayout.ARRIVAL
)

var departed: bool = false
var arrived: bool = false
var scale_done: bool = false
var measured: bool = false
var reward_paid: bool = false


func objective(spot: Vector2, sailing: bool, encontro: EncontroChapter) -> ObjectiveGuidance:
	if not sailing:
		return _board
	if not arrived or not WorldLayout.at_confluence(spot):
		return _sail
	if not scale_done:
		return _scale
	if not measured:
		return _temperature
	return encontro.objective()


func is_complete() -> bool:
	return arrived and scale_done and measured


func record_answer(scale: bool, expedition: ExpeditionState) -> bool:
	var complete_before: bool = is_complete()
	if scale:
		scale_done = true
	else:
		measured = true
	if complete_before or not is_complete() or reward_paid or expedition.story.encontro_lit:
		return false
	reward_paid = true
	expedition.coins += REWARD_COINS
	expedition.respect += REWARD_RESPECT
	return true


func to_dict() -> Dictionary:
	return {
		"departed": departed,
		"arrived": arrived,
		"scale_done": scale_done,
		"measured": measured,
		"reward_paid": reward_paid,
	}


static func from_dict(data: Dictionary) -> RiverTravel:
	var travel: RiverTravel = RiverTravel.new()
	travel.departed = JsonRead.boolean(data, "departed", false)
	travel.arrived = JsonRead.boolean(data, "arrived", false)
	travel.scale_done = JsonRead.boolean(data, "scale_done", false)
	travel.measured = JsonRead.boolean(data, "measured", false)
	travel.reward_paid = JsonRead.boolean(data, "reward_paid", false)
	return travel


## The declared Atlas scale is approximately 36:1 in real-to-game metres.
static func scale_questions() -> Array[Dictionary]:
	return [{
		"title": "A escala da travessia",
		"question": (
			"Do Porto Flutuante ao Encontro das Águas são cerca de 18 km no rio e 500 m no jogo, uma distância cerca de 36 vezes menor. "
			+ "Na escala do Atlas, cada 50 m navegados no jogo representam cerca de 1,8 km no rio. "
			+ "Se você navegar 200 m no jogo, quantos quilômetros isso representa no rio?"
		),
		"options": ["1,8 km", "7,2 km", "18 km"],
		"correct": 1,
		"wrong": "Divida 200 m em trechos de 50 m. Cada trecho representa cerca de 1,8 km no rio.",
		"right": "200 ÷ 50 = 4. São quatro trechos de 50 m, 4 × 1,8 = 7,2 km, aproximadamente.",
	}]


## The readings are exercise values for this day in the game. Real temperature
## differences vary and need confirmation before being quoted as field data.
static func temperature_questions() -> Array[Dictionary]:
	return [{
		"title": "Dois rios, duas temperaturas",
		"question": (
			"Já ouviu dizer que os dois rios têm 6 °C de diferença? Vamos conferir com o termômetro. "
			+ "Nas medições de hoje no jogo, o Negro marcou 29 °C e o Solimões, 28 °C. "
			+ "Qual foi a diferença entre as duas temperaturas?"
		),
		"options": ["1 °C", "6 °C", "57 °C"],
		"correct": 0,
		"wrong": "Compare as duas leituras do termômetro. Subtraia 28 de 29.",
		"right": "29 − 28 = 1 °C. A diferença medida hoje foi pequena. O mito dos 6 °C não bate com essas medições.",
	}]
