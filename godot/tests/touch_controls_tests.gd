class_name TouchControlsTests
extends RefCounted


static func run(expect: Callable) -> void:
	var controls: TouchControls = TouchControls.new()
	# The control stays outside the scene tree, so _ready does not size it.
	controls.size = Vector2(1000, 600)
	controls.set_enabled(true)
	var camera_steps: Array[Vector2] = []
	controls.camera_dragged.connect(func(step: Vector2) -> void: camera_steps.append(step))

	var stick_start: Vector2 = Vector2(150, 450)
	var camera_start: Vector2 = Vector2(720, 300)
	_touch(controls, 0, stick_start, true)
	_touch(controls, 1, camera_start, true)
	_drag(controls, 0, stick_start + Vector2(TouchControls.RADIUS / 2.0, 0))
	expect.call(controls.direction == Vector2(0.5, 0), "the stick finger moves the joystick")
	expect.call(camera_steps.is_empty(), "the stick finger does not turn the camera")

	var first_step: Vector2 = Vector2(3, -4)
	var second_step: Vector2 = Vector2(-2, 6)
	var camera_end: Vector2 = camera_start + first_step + second_step
	_drag(controls, 1, camera_start + first_step)
	expect.call(camera_steps == [first_step], "the first camera drag starts at the press position")
	_drag(controls, 1, camera_end)
	expect.call(camera_steps == [first_step, second_step],
		"camera drags use consecutive positions despite contaminated relative motion")
	expect.call(controls.direction == Vector2(0.5, 0), "camera drags preserve the stick direction")

	camera_steps.clear()
	_touch(controls, 1, camera_end, false)
	_drag(controls, 1, camera_end + Vector2.ONE)
	expect.call(camera_steps.is_empty(), "a released camera index does not emit drags")
	var reused_start: Vector2 = Vector2(880, 110)
	var reused_step: Vector2 = Vector2(-4, 2)
	_touch(controls, 1, reused_start, true)
	_drag(controls, 1, reused_start + reused_step)
	expect.call(camera_steps == [reused_step], "reusing the camera index starts at the new press")

	camera_steps.clear()
	_touch(controls, 1, reused_start + reused_step, false, true)
	_drag(controls, 1, reused_start + reused_step + Vector2.ONE)
	expect.call(camera_steps.is_empty(), "a canceled camera index does not emit drags")

	_touch(controls, 1, camera_start, true)
	controls.set_enabled(false)
	controls.set_enabled(true)
	_drag(controls, 1, camera_start + first_step)
	expect.call(camera_steps.is_empty(), "reenabling drops camera drags from the old press")
	controls.free()


static func _touch(
	controls: TouchControls, index: int, position: Vector2, pressed: bool, canceled: bool = false
) -> void:
	var touch: InputEventScreenTouch = InputEventScreenTouch.new()
	touch.index = index
	touch.position = position
	touch.pressed = pressed
	touch.canceled = canceled
	if pressed:
		controls._unhandled_input(touch)
	else:
		controls._input(touch)


static func _drag(controls: TouchControls, index: int, position: Vector2) -> void:
	var drag: InputEventScreenDrag = InputEventScreenDrag.new()
	drag.index = index
	drag.position = position
	drag.relative = Vector2(500, 500)
	controls._input(drag)
