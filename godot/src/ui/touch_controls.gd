class_name TouchControls
extends Control
## Joystick under the left thumb and camera drag anywhere else.
##
## Presses arrive unhandled, after the buttons had their chance; drags and
## releases are then followed by finger, even when they cross a button.

signal camera_dragged(relative: Vector2)

const RADIUS: float = 92.0
const KNOB_RADIUS: float = 40.0
const DEAD_ZONE: float = 0.14
const MARGIN: Vector2 = Vector2(150, 150)
const NO_FINGER: int = -1

## Joystick direction with length up to 1; y grows downward, toward the camera.
var direction: Vector2 = Vector2.ZERO

var _enabled: bool = false
var _stick_finger: int = NO_FINGER
var _camera_finger: int = NO_FINGER
var _camera_last_position: Vector2 = Vector2.ZERO
var _center: Vector2
var _touch_seen: bool = false


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_touch_seen = DisplayServer.is_touchscreen_available()
	resized.connect(_rest)
	_rest()


func set_enabled(value: bool) -> void:
	_enabled = value
	_stick_finger = NO_FINGER
	_camera_finger = NO_FINGER
	_camera_last_position = Vector2.ZERO
	_rest()


func _unhandled_input(event: InputEvent) -> void:
	if not _enabled:
		return
	var touch: InputEventScreenTouch = event as InputEventScreenTouch
	if touch != null and touch.pressed:
		_touch_seen = true
		if _stick_finger == NO_FINGER and _is_stick_area(touch.position):
			_stick_finger = touch.index
			_center = touch.position
			_move_stick(touch.position)
		elif _camera_finger == NO_FINGER:
			_camera_finger = touch.index
			_camera_last_position = touch.position
		return
	# A real mouse; the one emulated from touch would turn the camera twice.
	var motion: InputEventMouseMotion = event as InputEventMouseMotion
	if motion == null or motion.device == InputEvent.DEVICE_ID_EMULATION:
		return
	if motion.button_mask & (MOUSE_BUTTON_MASK_LEFT | MOUSE_BUTTON_MASK_RIGHT):
		camera_dragged.emit(motion.relative)


func _input(event: InputEvent) -> void:
	if not _enabled:
		return
	var drag: InputEventScreenDrag = event as InputEventScreenDrag
	if drag != null:
		if drag.index == _stick_finger:
			_move_stick(drag.position)
		elif drag.index == _camera_finger:
			# Godot web can mix relative motion between fingers (godotengine/godot#94346).
			var delta: Vector2 = drag.position - _camera_last_position
			_camera_last_position = drag.position
			camera_dragged.emit(delta)
		return
	var touch: InputEventScreenTouch = event as InputEventScreenTouch
	if touch == null or touch.pressed:
		return
	if touch.index == _stick_finger:
		_stick_finger = NO_FINGER
		_rest()
	elif touch.index == _camera_finger:
		_camera_finger = NO_FINGER
		_camera_last_position = Vector2.ZERO


func _draw() -> void:
	if not _enabled or not _touch_seen:
		return
	var held: bool = _stick_finger != NO_FINGER
	draw_circle(_center, RADIUS, Color(UiKit.HUD_DARK, 0.45 if held else 0.3))
	draw_arc(_center, RADIUS, 0.0, TAU, 48, Color(UiKit.HUD_TEXT, 0.55), 3.0, true)
	draw_circle(
		_center + direction * (RADIUS - KNOB_RADIUS * 0.5), KNOB_RADIUS,
		Color(UiKit.HUD_TEXT, 0.95 if held else 0.65)
	)


func _is_stick_area(at: Vector2) -> bool:
	return at.x < size.x * 0.45 and at.y > size.y * 0.35


func _move_stick(at: Vector2) -> void:
	var pull: Vector2 = ((at - _center) / RADIUS).limit_length(1.0)
	direction = pull if pull.length() > DEAD_ZONE else Vector2.ZERO
	queue_redraw()


func _rest() -> void:
	direction = Vector2.ZERO
	if _stick_finger == NO_FINGER:
		_center = Vector2(MARGIN.x, size.y - MARGIN.y)
	queue_redraw()
