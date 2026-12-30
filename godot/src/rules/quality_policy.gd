class_name QualityPolicy
extends RefCounted
## Picks a quality level from the measured frame time.
##
## Going down is quick and going up is slow. A level that had to be abandoned
## soon after it was tried is not tried again, so the game does not keep
## switching back and forth.

const AUTO: int = -1
const LOW: int = 0
const MEDIUM: int = 1
const HIGH: int = 2

const WINDOW_SECONDS: float = 1.5
const SLOW_FRAME_MS: float = 24.0
const FAST_FRAME_MS: float = 18.0
## Fast windows in a row before going up.
const WINDOWS_TO_RISE: int = 6
## Windows in which a slow result blames the level that was just raised.
const TRIAL_WINDOWS: int = 8
## Longer frames come from a hidden tab or from loading, not from the scene.
const IGNORED_FRAME_MS: float = 250.0


class Level:
	extends RefCounted

	var label: String
	var resolution_scale: float
	var npc_count: int
	var npc_animation: bool
	var view_distance: float
	## Signs, lamps and trees disappear beyond this distance.
	var detail_distance: float
	var shadows: bool = false

	func _init(
		level_label: String, scale: float, npcs: int, animated: bool, view: float, detail: float, cast_shadows: bool = false
	) -> void:
		label = level_label
		resolution_scale = scale
		npc_count = npcs
		npc_animation = animated
		view_distance = view
		detail_distance = detail
		shadows = cast_shadows


static var LEVELS: Array[Level] = [
	Level.new("Baixa", 0.6, 4, false, 110.0, 45.0),
	Level.new("Média", 0.8, 7, true, 170.0, 75.0),
	Level.new("Alta", 1.0, 10, true, 240.0, 130.0, true),
]

var level: int = HIGH
var choice: int = AUTO

var _ceiling: int = HIGH
var _time: float = 0.0
var _frames: int = 0
var _fast_windows: int = 0
var _trial_left: int = 0


func settings() -> Level:
	return LEVELS[level]


## AUTO starts over from the current level; anything else fixes the level.
func choose(new_choice: int) -> void:
	choice = clampi(new_choice, AUTO, HIGH)
	_ceiling = HIGH
	_trial_left = 0
	_fast_windows = 0
	_restart_window()
	if choice != AUTO:
		level = choice


## Feeds one frame. Returns true when the level changed.
func add_frame(seconds: float) -> bool:
	if choice != AUTO or seconds * 1000.0 > IGNORED_FRAME_MS:
		return false
	_time += seconds
	_frames += 1
	if _time < WINDOW_SECONDS:
		return false
	var average_ms: float = _time * 1000.0 / _frames
	_restart_window()
	return _judge(average_ms)


func _judge(average_ms: float) -> bool:
	if average_ms > SLOW_FRAME_MS:
		_fast_windows = 0
		if level == LOW:
			return false
		if _trial_left > 0:
			_ceiling = level - 1
		_trial_left = 0
		level -= 1
		return true
	_trial_left = maxi(0, _trial_left - 1)
	_fast_windows = _fast_windows + 1 if average_ms < FAST_FRAME_MS else 0
	if _fast_windows < WINDOWS_TO_RISE or level >= _ceiling:
		return false
	_fast_windows = 0
	_trial_left = TRIAL_WINDOWS
	level += 1
	return true


func _restart_window() -> void:
	_time = 0.0
	_frames = 0
