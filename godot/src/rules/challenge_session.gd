class_name ChallengeSession
extends RefCounted
## One run of the three-ring challenge. Follows the guardian puzzle of the web
## game: a mistake opens the next hint, a right answer closes the question, and
## every attempt feeds the adaptive level.

enum Result { IGNORED, WRONG, RIGHT }

const MAX_HINTS: int = 2

var band: String
var questions: Array[MathQuestion]
var index: int = 0
## Hints open on the current question.
var hint_tier: int = 0
## The current question was answered right and waits for advance().
var solved: bool = false

var _adaptive: AdaptiveState


func _init(
	grade_band: String, adaptive: AdaptiveState, rng: Callable = MathEngine.random_draw
) -> void:
	band = GradeBands.normalize(grade_band)
	_adaptive = adaptive
	questions = MathEngine.generate(band, adaptive.level, rng)


func current() -> MathQuestion:
	return questions[mini(index, questions.size() - 1)]


func is_complete() -> bool:
	return index >= questions.size()


func answer(option_index: int) -> Result:
	if is_complete() or solved:
		return Result.IGNORED
	var right: bool = option_index == current().correct_index
	_adaptive.record(right, hint_tier > 0)
	if right:
		solved = true
		return Result.RIGHT
	open_hint()
	return Result.WRONG


func can_open_hint() -> bool:
	return not is_complete() and not solved and hint_tier < MAX_HINTS


func open_hint() -> void:
	if can_open_hint():
		hint_tier += 1


func visible_hints() -> PackedStringArray:
	if is_complete() or solved:
		return []
	return PackedStringArray([current().hint_level_1, current().hint_level_2]).slice(0, hint_tier)


## Goes to the next question. Returns false until the current one is solved.
func advance() -> bool:
	if not solved or is_complete():
		return false
	index += 1
	hint_tier = 0
	solved = false
	return true
