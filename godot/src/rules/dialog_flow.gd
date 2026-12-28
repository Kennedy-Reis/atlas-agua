class_name DialogFlow
extends RefCounted
## A linear dialog that ends with an offer.

const SPEAKER: String = "Feirante do Mercado"

const FIRST_MEETING: Array[String] = [
	"Que bom ver você por aqui! Este é o Mercado Adolpho Lisboa, aberto em 1883 na beira do Rio Negro.",
	"As peças de ferro dele vieram da Europa de navio. Hoje chegam aqui peixe, farinha, tucumã e banana.",
	"Quem vive do rio faz conta o dia inteiro. A Boiúna, a Cobra Grande, deixou três anéis de números na água.",
	"Quer me ajudar a acender os três anéis?",
]

const AFTER_CHALLENGE: Array[String] = [
	"Os três anéis da Boiúna brilharam até o Teatro Amazonas. Que conta bem feita!",
	"Os números do rio mudam todo dia. Quer tentar outra vez?",
]

var lines: Array[String]
var index: int = 0


func _init(challenge_done: bool) -> void:
	lines = AFTER_CHALLENGE if challenge_done else FIRST_MEETING


func current_line() -> String:
	return lines[index]


## The last line asks a question: accept or leave.
func is_offer() -> bool:
	return index == lines.size() - 1


## Returns false when there is nothing left to say.
func advance() -> bool:
	if is_offer():
		return false
	index += 1
	return true
