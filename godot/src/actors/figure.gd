class_name Figure
extends Node3D
## A person on screen: body and two legs that swing with the walking speed.

const STRIDE_RATE: float = 5.2

static var _shadow_mesh: ArrayMesh

var animated: bool = true

var _body: MeshInstance3D
var _legs: Array[MeshInstance3D] = []
## A soft disc on the floor; real shadows are off.
var _shadow: MeshInstance3D
var _phase: float = 0.0
var _swing: float = 0.0


func _init(look: FigureBuilder.Look, floor_shadow: bool = true) -> void:
	scale = Vector3.ONE
	_body = _part(FigureBuilder.body(look), Vector3.ZERO)
	for x: float in [-0.11, 0.11]:
		_legs.append(_part(FigureBuilder.leg(look), Vector3(x, 0.78, 0)))
	if floor_shadow:
		_shadow = _part(_shadow_disc(), Vector3(0, 0.06, 0))


func animate(delta: float, speed: float) -> void:
	if not animated:
		return
	_phase = fmod(_phase + delta * speed * STRIDE_RATE, TAU)
	_swing = lerpf(_swing, clampf(speed * 0.35, 0.0, 0.75), minf(1.0, delta * 10.0))
	var angle: float = sin(_phase) * _swing
	_legs[0].rotation.x = angle
	_legs[1].rotation.x = -angle
	_body.position.y = absf(cos(_phase)) * _swing * 0.05


## Stops the legs in a neutral pose, when a low quality level turns animation off.
func set_animated(value: bool) -> void:
	animated = value
	if not value:
		_body.position.y = 0.0
		for leg: MeshInstance3D in _legs:
			leg.rotation.x = 0.0


func set_draw_distance(distance: float) -> void:
	for part: MeshInstance3D in [_body, _legs[0], _legs[1]]:
		part.visibility_range_end = distance
	if _shadow != null:
		_shadow.visibility_range_end = distance


static func _shadow_disc() -> ArrayMesh:
	if _shadow_mesh == null:
		_shadow_mesh = FigureBuilder.shadow()
	return _shadow_mesh


func _part(mesh: ArrayMesh, at: Vector3) -> MeshInstance3D:
	var node: MeshInstance3D = MeshInstance3D.new()
	node.mesh = mesh
	node.position = at
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)
	return node
