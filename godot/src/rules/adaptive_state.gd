class_name AdaptiveState
extends RefCounted
## Difficulty level from 1 to 3. Same rules as updateAdaptiveState in the web game:
## a right answer is worth one step, or half a step with a hint, and two steps go
## up a level; two mistakes in a row go down one. Any change of level clears the
## counters.

const MIN_LEVEL: int = 1
const MAX_LEVEL: int = 3
const INITIAL_LEVEL: int = 2

var level: int = INITIAL_LEVEL
var streak: float = 0.0
var mistakes: int = 0
var hints_used: int = 0
var solved_count: int = 0


func record(was_correct: bool, used_hint: bool) -> void:
	if not was_correct:
		streak = 0.0
		mistakes += 1
		if mistakes >= 2:
			level = maxi(MIN_LEVEL, level - 1)
			mistakes = 0
		return
	mistakes = 0
	solved_count += 1
	hints_used += 1 if used_hint else 0
	streak += 0.5 if used_hint else 1.0
	if streak >= 2.0:
		level = mini(MAX_LEVEL, level + 1)
		streak = 0.0


func to_dict() -> Dictionary[String, Variant]:
	return {
		"level": level,
		"streak": streak,
		"mistakes": mistakes,
		"hintsUsed": hints_used,
		"solvedCount": solved_count,
	}


static func from_dict(data: Dictionary) -> AdaptiveState:
	var state: AdaptiveState = AdaptiveState.new()
	state.level = clampi(JsonRead.integer(data, "level", INITIAL_LEVEL), MIN_LEVEL, MAX_LEVEL)
	state.streak = clampf(JsonRead.number(data, "streak", 0.0), 0.0, 1.5)
	state.mistakes = clampi(JsonRead.integer(data, "mistakes", 0), 0, 1)
	state.hints_used = maxi(0, JsonRead.integer(data, "hintsUsed", 0))
	state.solved_count = maxi(0, JsonRead.integer(data, "solvedCount", 0))
	return state
