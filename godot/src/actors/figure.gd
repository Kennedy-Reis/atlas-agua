class_name Figure
extends Node3D
## A person on screen: body and two legs that swing with the walking speed.

const STRIDE_RATE: float = 5.2

static var _shadow_mesh: ArrayMesh

var animated: bool = true

var _model: Node3D = Node3D.new()
var _body: MeshInstance3D
var _legs: Array[MeshInstance3D] = []
var _arms: Array[MeshInstance3D] = []
var _idle: float = 0.0
## The contact shadow also grounds figures at lower quality levels.
var _shadow: MeshInstance3D
var _phase: float = 0.0
var _swing: float = 0.0


## `build_model` is false for ready-made figures, which bring their own
## mesh and only reuse this contract (animate, quality, draw distance).
func _init(look: FigureBuilder.Look, floor_shadow: bool = true, build_model: bool = true) -> void:
	add_child(_model)
	if not build_model:
		return
	_model.scale.y = look.stature
	var cast: bool = look.swing_arms or look.has_apron and look.tailored
	var body_mesh: ArrayMesh = WaterfrontFigure.body(look) if look.tailored else FigureBuilder.body(look)
	_body = _part(body_mesh, Vector3.ZERO, cast)
	var leg_mesh: ArrayMesh = WaterfrontFigure.leg(look) if look.tailored else FigureBuilder.leg(look)
	for side: float in [-1.0, 1.0]:
		_legs.append(_part(leg_mesh, Vector3(side * 0.11 * look.width, 0.78, 0), cast))
		if look.swing_arms:
			_arms.append(_part(WaterfrontFigure.arm(look, side),
				WaterfrontFigure.shoulder(look, side), cast, _body))
	if floor_shadow:
		_shadow = _part(_shadow_disc(), Vector3(0, 0.044, 0))


func animate(delta: float, speed: float) -> void:
	if not animated or _legs.is_empty():
		return
	_phase = fmod(_phase + delta * speed * STRIDE_RATE, TAU)
	_swing = lerpf(_swing, clampf(speed * 0.35, 0.0, 0.75), minf(1.0, delta * 10.0))
	var angle: float = sin(_phase) * _swing
	_legs[0].rotation.x = angle
	_legs[1].rotation.x = -angle
	_body.position.y = absf(cos(_phase)) * _swing * 0.048
	_idle = fmod(_idle + delta * 1.65, TAU)
	for i: int in _arms.size():
		var side: float = -1.0 if i == 0 else 1.0
		_arms[i].rotation.x = side * (angle * 0.64 + sin(_idle) * 0.035)
		_arms[i].rotation.z = side * cos(_idle) * 0.019


## Stops the legs in a neutral pose, when a low quality level turns animation off.
func set_animated(value: bool) -> void:
	animated = value
	if not value and _body != null:
		_body.position.y = 0.0
		for leg: MeshInstance3D in _legs:
			leg.rotation.x = 0.0


func set_draw_distance(distance: float) -> void:
	var parts: Array[MeshInstance3D] = []
	if _body != null:
		parts.append(_body)
	parts.append_array(_legs)
	parts.append_array(_arms)
	for part: MeshInstance3D in parts:
		part.visibility_range_end = distance
	if _shadow != null:
		_shadow.visibility_range_end = distance


static func _shadow_disc() -> ArrayMesh:
	if _shadow_mesh == null:
		_shadow_mesh = FigureBuilder.shadow()
	return _shadow_mesh


func _part(
	mesh: ArrayMesh, at: Vector3, cast: bool = false, parent: Node3D = null
) -> MeshInstance3D:
	var node: MeshInstance3D = MeshInstance3D.new()
	node.mesh = mesh
	node.position = at
	node.cast_shadow = (GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast
		else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF)
	(parent if parent != null else _model).add_child(node)
	return node
