class_name TouchButton
extends Button
## A button that also answers to a second finger.
##
## Godot turns only one finger at a time into mouse clicks, so a normal button is
## dead while the thumb holds the joystick. This one listens to the touch itself.

signal activated

var _finger: int = -1


func _ready() -> void:
	focus_mode = Control.FOCUS_NONE
	pressed.connect(_on_pressed)


func _gui_input(event: InputEvent) -> void:
	var touch: InputEventScreenTouch = event as InputEventScreenTouch
	if touch != null and touch.pressed and _finger < 0:
		_finger = touch.index
		accept_event()
		activated.emit()


func _input(event: InputEvent) -> void:
	var touch: InputEventScreenTouch = event as InputEventScreenTouch
	if touch != null and not touch.pressed and touch.index == _finger:
		_finger = -1


## Mouse click. The click emulated from a touch already counted is skipped.
func _on_pressed() -> void:
	if _finger < 0:
		activated.emit()
