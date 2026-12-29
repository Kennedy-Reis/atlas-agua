class_name FollowCamera
extends Node3D
## Orbits the player. Dragging turns it; walking brings it slowly behind.

const MIN_PITCH: float = -1.05
const MAX_PITCH: float = -0.05
const DEFAULT_PITCH: float = -0.22
const DISTANCE: float = 6.2
const DISTANCE_ABOARD: float = 8.5
const DISTANCE_SAILING: float = 25.5
const DISTANCE_SAILING_PORTRAIT: float = 33.0
const PITCH_SAILING: float = -0.36
## Rear-quarter offset: the hull length reads instead of only the stern.
const YAW_OFFSET_SAILING: float = 0.58
const PITCH_ABOARD: float = -0.46
const DRAG_RATE: float = 0.0052
## Walking does not turn the camera for this long after a drag.
const HOLD_AFTER_DRAG: float = 1.6

## Direction of the view around the vertical axis.
var yaw: float = 0.0
var pitch: float = DEFAULT_PITCH

var _hold: float = 0.0
var _sailing: bool = false
var _aboard: bool = false
var _distance_target: float = DISTANCE
var _heading: float = 0.0
var _focus: float = 0.0

@onready var _arm: SpringArm3D = $SpringArm3D
@onready var _camera: Camera3D = $SpringArm3D/Camera3D


func _ready() -> void:
	_arm.spring_length = DISTANCE
	var body: CollisionObject3D = get_parent() as CollisionObject3D
	if body != null:
		_arm.add_excluded_object(body.get_rid())
	_apply()


func _process(delta: float) -> void:
	_hold = maxf(0.0, _hold - delta)
	# Distance and sailing pitch ease between walking, deck and helm.
	var target: float = _distance_target
	if _sailing:
		var view: Vector2 = get_viewport().get_visible_rect().size
		if view.y > view.x:
			target = DISTANCE_SAILING_PORTRAIT
	_arm.spring_length = move_toward(_arm.spring_length, target, delta * 7.0)
	if _sailing and _hold <= 0.0:
		pitch = move_toward(pitch, PITCH_SAILING, delta * 0.35)
	# The helm sits forward; focus a little astern so the hull is centred.
	_focus = move_toward(_focus, 3.2 if _sailing else 0.0, delta * 2.4)
	position = Vector3(-sin(_heading), 0, -cos(_heading)) * _focus
	_apply()


func drag(relative: Vector2) -> void:
	yaw = wrapf(yaw - relative.x * DRAG_RATE, -PI, PI)
	pitch = clampf(pitch - relative.y * DRAG_RATE, MIN_PITCH, MAX_PITCH)
	_hold = HOLD_AFTER_DRAG


## Turns toward the back of a player who walks sideways, never when walking
## toward the camera.
func follow_heading(heading: float, amount: float, sailing: bool = false) -> void:
	_heading = heading
	if _hold > 0.0:
		return
	var offset: float = YAW_OFFSET_SAILING if sailing else 0.0
	var difference: float = wrapf(heading + PI + offset - yaw, -PI, PI)
	if not sailing and absf(difference) > 2.4:
		return
	# A slower catch-up under way lets the boat turn inside the frame first.
	var rate: float = 0.42 if sailing else 0.9
	yaw = wrapf(yaw + difference * minf(1.0, amount * rate), -PI, PI)


func snap_behind(heading: float) -> void:
	_heading = heading
	_hold = 0.0
	var offset: float = YAW_OFFSET_SAILING if _sailing else 0.0
	yaw = wrapf(heading + PI + offset, -PI, PI)
	pitch = PITCH_SAILING if _sailing else (PITCH_ABOARD if _aboard else DEFAULT_PITCH)
	_apply()


func set_aboard(aboard: bool, sailing: bool = false) -> void:
	_sailing = sailing
	_aboard = aboard
	_distance_target = DISTANCE_ABOARD if aboard else DISTANCE
	if sailing:
		_distance_target = DISTANCE_SAILING


func set_view_distance(distance: float) -> void:
	_camera.far = distance + 40.0


func _apply() -> void:
	pitch = clampf(pitch, MIN_PITCH, MAX_PITCH)
	rotation = Vector3(pitch, yaw, 0)
