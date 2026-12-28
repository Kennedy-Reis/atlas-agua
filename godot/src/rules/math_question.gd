class_name MathQuestion
extends RefCounted
## One generated multiple-choice question. Field names mirror MathChoiceQuestion.

const OPTION_IDS: Array[String] = ["a", "b", "c"]

var id: String
var stage_title: String
var folklore_prompt: String
## Pairs of [label, value].
var data_card: Array[PackedStringArray] = []
var question: String
## Labels in display order; the id of each one is OPTION_IDS[index].
var options: PackedStringArray = []
var correct_index: int = -1
var hint_level_1: String
var hint_level_2: String
var success_note: String


func set_options(built: OptionSet) -> void:
	options = built.labels
	correct_index = built.correct_index


## Same shape as the TypeScript object, for the golden vectors.
func to_dict() -> Dictionary[String, Variant]:
	var card: Array[Dictionary] = []
	for row: PackedStringArray in data_card:
		card.append({"label": row[0], "value": row[1]})
	var option_list: Array[Dictionary] = []
	for i: int in options.size():
		option_list.append({"id": OPTION_IDS[i], "label": options[i]})
	return {
		"id": id,
		"stageTitle": stage_title,
		"folklorePrompt": folklore_prompt,
		"dataCard": card,
		"question": question,
		"options": option_list,
		"correctOptionId": OPTION_IDS[correct_index],
		"hintLevel1": hint_level_1,
		"hintLevel2": hint_level_2,
		"successNote": success_note,
	}


class OptionSet:
	extends RefCounted

	var labels: PackedStringArray = []
	var correct_index: int = -1
