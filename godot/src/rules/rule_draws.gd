class_name RuleDraws
extends RefCounted
## Shared picks and shuffles. The caller supplies each float in [0, 1).


static func pick_number(draw: Callable, values: Array) -> float:
	return values[_index(draw, values.size())]


static func pick_array(draw: Callable, rows: Array) -> Array:
	return rows[_index(draw, rows.size())]


static func shuffle(draw: Callable, values: Array) -> Array:
	var shuffled: Array = values.duplicate()
	for i: int in range(shuffled.size() - 1, 0, -1):
		var j: int = _index(draw, i + 1)
		var held: Variant = shuffled[i]
		shuffled[i] = shuffled[j]
		shuffled[j] = held
	return shuffled


static func shuffled_options(answer: float, distractors: Array, draw: Callable) -> Array:
	var values: Array[float] = [answer]
	for distractor: float in distractors:
		if distractor > 0 and not values.has(distractor):
			values.append(distractor)
			if values.size() == 3:
				break
	var bump: int = 2
	while values.size() < 3:
		if not values.has(answer + bump):
			values.append(answer + bump)
		bump += 3
	return shuffle(draw, values)


static func _index(draw: Callable, count: int) -> int:
	var sample: float = draw.call()
	return floori(sample * count)
