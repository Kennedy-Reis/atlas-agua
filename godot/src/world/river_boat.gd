class_name RiverBoat
extends Node3D
## The same regional boat at the pier and on the river.

const SPEED: float = 6.4
const REVERSE_SPEED: float = 3.2
const ACCELERATION: float = 2.8
const TURN_RATE: float = 1.10
const HELM: Vector3 = Vector3(1.8, PortBuilder.FLOOR, 0.7)

var heading: float = WorldLayout.BOAT_DOCK_YAW
var _speed: float = 0.0
var _upper: MeshInstance3D


func _ready() -> void:
	var hull: MeshBuilder = MeshBuilder.new()
	PortBuilder.hull(hull)
	add_child(hull.instance("BoatHull"))
	var upper: MeshBuilder = MeshBuilder.new()
	PortBuilder.superstructure(upper)
	_upper = upper.instance("BoatUpper")
	add_child(_upper)
	PortBuilder.boat_name(self)
	restore(WorldLayout.BOAT_DOCK, WorldLayout.BOAT_DOCK_YAW)


func set_aboard(aboard: bool) -> void:
	_upper.visible = not aboard


func spot() -> Vector2:
	return Vector2(position.x, position.z)


func helm_position() -> Vector3:
	return to_global(HELM)


func restore(at: Vector2, yaw: float) -> void:
	_speed = 0.0
	_set_pose(at, yaw)


func steer(input: Vector2, delta: float) -> void:
	var before: Vector2 = spot()
	var turn: float = wrapf(heading - input.x * TURN_RATE * delta, -PI, PI)
	# A turning hull can slide away from a bank to make room for its bow.
	before = WorldLayout.keep_boat_in_channel(before, turn)
	var forward: Vector2 = Vector2(sin(turn), cos(turn))
	var throttle: float = -input.y
	var limit: float = SPEED if throttle >= 0.0 else REVERSE_SPEED
	_speed = move_toward(_speed, throttle * limit, ACCELERATION * delta)
	var moved: Vector2 = WorldLayout.keep_boat_in_channel(before + forward * _speed * delta, turn)
	_speed = (moved - before).dot(forward) / delta
	_set_pose(moved, turn)


func _set_pose(at: Vector2, yaw: float) -> void:
	heading = yaw
	position = Vector3(at.x, WorldLayout.WATER_Y, at.y)
	# The hull was modelled pointing east (+x).
	rotation.y = yaw - WorldLayout.BOAT_DOCK_YAW
