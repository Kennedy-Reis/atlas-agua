class_name RiverTravel
extends RefCounted
## Progress and Atlas questions for the crossing from Manaus.

const REWARD_COINS: int = 40
const REWARD_RESPECT: int = 30

var departed: bool = false
var arrived: bool = false
var scale_done: bool = false
var measured: bool = false
var reward_paid: bool = false


func objective_text() -> String:
	if not departed:
		return "Embarque no Porto Flutuante"
	if not arrived:
		return "Navegue até o Encontro das Águas"
	if not scale_done:
		return "Resolva a escala no Atlas"
	if not measured:
		return "Meça a temperatura dos rios"
	return "Próxima etapa: farol do Encontro"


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


## The real distance from Porto Flutuante to Encontro das Águas is approximately
## 10 km and needs maintainer confirmation. The 500 m route is a game distance.
static func scale_questions() -> Array[Dictionary]:
	return [{
		"title": "A escala da travessia",
		"question": (
			"Do Porto Flutuante ao Encontro das Águas são cerca de 10 km no rio e 500 m no jogo. "
			+ "Na escala do Atlas, cada 50 m navegados no jogo representam cerca de 1 km no rio. "
			+ "Se você navegar 200 m no jogo, quantos quilômetros isso representa no rio?"
		),
		"options": ["2 km", "4 km", "10 km"],
		"correct": 1,
		"wrong": "Divida 200 m em trechos de 50 m. Cada trecho representa cerca de 1 km no rio.",
		"right": "200 ÷ 50 = 4. São quatro trechos de 50 m, cerca de 4 km no rio.",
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
