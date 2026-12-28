class_name DialogFlow
extends RefCounted
## A linear dialog. It may end with an offer to accept or leave, or simply
## close after the last line.

const SPEAKER: String = "Dona Raimunda"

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

var speaker: String = SPEAKER
var lines: Array[String]
var index: int = 0
var offer: bool = true
var accept_label: String = "Aceitar o desafio"


func _init(challenge_done: bool = false) -> void:
	lines = AFTER_CHALLENGE if challenge_done else FIRST_MEETING


## A dialog with its own speaker and lines; without an offer it just closes.
static func make(
	who: String, spoken: Array[String], with_offer: bool = false, accept: String = ""
) -> DialogFlow:
	var flow: DialogFlow = DialogFlow.new()
	flow.speaker = who
	flow.lines = spoken
	flow.offer = with_offer
	if not accept.is_empty():
		flow.accept_label = accept
	return flow


func current_line() -> String:
	return lines[index]


## The last line of an offer dialog asks a question: accept or leave.
func is_offer() -> bool:
	return offer and index == lines.size() - 1


func is_last() -> bool:
	return index == lines.size() - 1


## Returns false when there is nothing left to say.
func advance() -> bool:
	if is_last():
		return false
	index += 1
	return true
