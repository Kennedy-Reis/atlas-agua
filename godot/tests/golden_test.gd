extends SceneTree
## Checks the GDScript maths against the vectors written by the TypeScript engine.
##
##   godot --headless --path godot --script res://tests/golden_test.gd

const VECTORS: String = "res://tests/golden/math_vectors.json"
const TWO_POW_32: float = 4294967296.0

var _checks: int = 0
var _failures: int = 0


## Hands out a recorded sequence of draws.
class Replay:
	extends RefCounted

	var draws: Array
	var used: int = 0

	func next() -> float:
		if used >= draws.size():
			used += 1
			return 0.0
		var draw: float = draws[used]
		used += 1
		return draw / TWO_POW_32


func _init() -> void:
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(VECTORS))
	if not parsed is Dictionary:
		push_error("Cannot read %s" % VECTORS)
		quit(1)
		return
	var vectors: Dictionary = parsed
	var bands: Dictionary[String, int] = {}
	for entry: Dictionary in JsonRead.array(vectors, "questions"):
		_check_questions(entry)
		var band: String = JsonRead.text(entry, "band", "")
		bands[band] = bands.get(band, 0) + 1
	for entry: Dictionary in JsonRead.array(vectors, "adaptive"):
		_check_adaptive(entry)
	for entry: Dictionary in JsonRead.array(vectors, "formats"):
		var value: float = JsonRead.number(entry, "value", 0.0)
		_equal(NumberFormat.decimal_br(value), entry["text"], "format %s" % value)
	_equal(bands.size(), GradeBands.ALL.size(), "both grade bands have vectors")
	print("Question cases by band: ", bands)
	print("Golden vectors: %d checks passed, %d failed" % [_checks - _failures, _failures])
	quit(1 if _failures > 0 else 0)


func _check_questions(entry: Dictionary) -> void:
	var case_name: String = JsonRead.text(entry, "name", "?")
	var replay: Replay = Replay.new()
	replay.draws = JsonRead.array(entry, "draws")
	var questions: Array[MathQuestion] = MathEngine.generate(
		JsonRead.text(entry, "band", ""), JsonRead.integer(entry, "level", 0), replay.next
	)
	_equal(replay.used, replay.draws.size(), "%s number of draws" % case_name)
	var expected: Array = JsonRead.array(entry, "questions")
	_equal(questions.size(), expected.size(), "%s number of questions" % case_name)
	for i: int in mini(questions.size(), expected.size()):
		var want: Dictionary = expected[i]
		var got: Dictionary[String, Variant] = questions[i].to_dict()
		_equal(got.size(), want.size(), "%s #%d number of fields" % [case_name, i])
		for key: String in want:
			_equal(got.get(key), want[key], "%s #%d %s" % [case_name, i, key])


func _check_adaptive(entry: Dictionary) -> void:
	var state: AdaptiveState = AdaptiveState.new()
	_equal_state(state, JsonRead.dict(entry, "initial"), "adaptive initial")
	var steps: Array = JsonRead.array(entry, "steps")
	for i: int in steps.size():
		var step: Dictionary = steps[i]
		state.record(
			JsonRead.boolean(step, "correct", false), JsonRead.boolean(step, "usedHint", false)
		)
		_equal_state(state, JsonRead.dict(step, "state"), "adaptive step %d" % i)


func _equal_state(state: AdaptiveState, want: Dictionary, label: String) -> void:
	var got: Dictionary[String, Variant] = state.to_dict()
	for key: String in got:
		_equal(
			JsonRead.number(got, key, -1.0), JsonRead.number(want, key, -2.0), "%s %s" % [label, key]
		)


func _equal(got: Variant, want: Variant, label: String) -> void:
	_checks += 1
	if JSON.stringify(got) == JSON.stringify(want):
		return
	_failures += 1
	if _failures <= 20:
		printerr("FAIL %s\n  got:  %s\n  want: %s" % [label, got, want])
