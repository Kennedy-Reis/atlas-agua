class_name PirateRace
extends RefCounted
## Playful river pirates: no fighting. Outsmart them with speed maths,
## escape through the Anavilhanas channels and customise the boat.

const COLORS: Array[String] = ["Azul rio", "Vermelho garotão", "Verde mata", "Amarelo sol"]
const COLOR_VALUES: Array[Color] = [Color("1f5fae"), Color("c93a2b"), Color("1f8a4c"), Color("e5a93c")]
const NAMES: Array[String] = ["COMANDANTE KENNEDY", "GAROTÃO DO RIO", "FLECHA DO NEGRO", "ESTRELA DAS ANAVILHANAS"]
const ACCESSORIES: Array[String] = ["Bandeira azul", "Bandeira vermelha", "Bandeira verde", "Bandeira dourada"]
const RACE_REWARD_COINS: int = 70
const RACE_REWARD_RESPECT: int = 45
const ESCAPE_REWARD_COINS: int = 80
const ESCAPE_REWARD_RESPECT: int = 60
const CUSTOM_SPOT: Vector2 = Vector2(36, 54)
const WORKSHOP_SPOT: Vector2 = Vector2(-276, 25)
const PIRATE_SPOT: Vector2 = Vector2(-240, 95)

var style: int = 0
var race_done: bool = false
var escape_done: bool = false


func cycle_style() -> String:
	style = (style + 1) % COLORS.size()
	return "%s · %s · %s" % [NAMES[style], COLORS[style], ACCESSORIES[style]]


func complete_race(expedition: ExpeditionState) -> bool:
	if race_done or not expedition.story.novo_airao_lit:
		return false
	race_done = true
	expedition.coins += RACE_REWARD_COINS
	expedition.respect += RACE_REWARD_RESPECT
	return true


func complete_escape(expedition: ExpeditionState) -> bool:
	if escape_done or not race_done:
		return false
	escape_done = true
	expedition.coins += ESCAPE_REWARD_COINS
	expedition.respect += ESCAPE_REWARD_RESPECT
	return true


func objective() -> ObjectiveGuidance:
	if not race_done:
		return ObjectiveGuidance.new(
			"Corra de lancha nas Anavilhanas",
			"Embarque e navegue rio acima até as ilhas de Anavilhanas, perto de Novo Airão. A lancha pirata espera para uma corrida sem briga: vence quem calcula a velocidade.",
			"Lancha pirata", PIRATE_SPOT)
	return ObjectiveGuidance.new(
		"Escape dos piratas pelos canais",
		"Os piratas querem revanche. Navegue entre as ilhas de Anavilhanas e escolha a rota mais rápida calculando distância e velocidade, sem bater e sem brigar.",
		"Lancha pirata", PIRATE_SPOT)


func to_dict() -> Dictionary:
	return {"style": style, "raceDone": race_done, "escapeDone": escape_done}


static func from_dict(data: Dictionary) -> PirateRace:
	var race: PirateRace = PirateRace.new()
	race.style = clampi(JsonRead.integer(data, "style", 0), 0, COLORS.size() - 1)
	race.race_done = JsonRead.boolean(data, "raceDone", false)
	race.escape_done = race.race_done and JsonRead.boolean(data, "escapeDone", false)
	return race


static func race_questions() -> Array[Dictionary]:
	return [{
		"title": "Corrida de lancha",
		"question": "A lancha pirata faz 60 km em 2 horas. Para empatar, qual velocidade média a tua lancha precisa manter?",
		"options": ["20 km/h", "30 km/h", "120 km/h"],
		"correct": 1,
		"wrong": "Velocidade média é distância dividida pelo tempo: 60 ÷ 2.",
		"right": "60 ÷ 2 = 30 km/h. Empatou na conta e ganhou no estilo garotão!",
	}]


static func escape_questions() -> Array[Dictionary]:
	return [{
		"title": "Fuga pelos canais",
		"question": "Canal A: 45 km a 15 km/h. Canal B: 40 km a 10 km/h. Qual canal chega primeiro?",
		"options": ["Canal A, em 3 h", "Canal B, em 4 h", "Empate"],
		"correct": 0,
		"wrong": "Calcule o tempo de cada canal: distância dividida pela velocidade.",
		"right": "A: 45 ÷ 15 = 3 h. B: 40 ÷ 10 = 4 h. Pelo canal A, os piratas ficam para trás, sem briga.",
	}]
