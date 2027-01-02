class_name Jimin
extends Node3D
## One cat rig, with world-space hearts and no physics body.

const HEART_SECONDS: float = 1.45
const HEART_DELAY: float = 0.16
const PAVING_LIFT: float = 0.03

var walk: JiminWalk
var hint_target: Vector2 = Vector2.INF

var _model: Node3D = Node3D.new()
var _body: MeshInstance3D
var _head: MeshInstance3D
var _tail: MeshInstance3D
var _ears: Array[MeshInstance3D] = []
var _legs: Array[MeshInstance3D] = []
var _parts: Array[MeshInstance3D] = []
var _hearts: Array[MeshInstance3D] = []
var _heart_origin: Vector3
var _heart_time: float = HEART_SECONDS
var _purr: AudioStreamPlayer3D = AudioStreamPlayer3D.new()
var _idle: float = 0.0
var _stride: float = 0.0
var _swing: float = 0.0
var _sit: float = 1.0


func _ready() -> void:
	name = "Jimin"
	add_child(_model)
	_body = _part("Body", JiminBuilder.body(), _model)
	_head = _part("Head", JiminBuilder.head(), _model)
	_tail = _part("Tail", JiminBuilder.tail(), _body)
	var ear: ArrayMesh = JiminBuilder.ear()
	var front: ArrayMesh = JiminBuilder.leg(false)
	var hind: ArrayMesh = JiminBuilder.leg(true)
	for side: float in [-1.0, 1.0]:
		var ear_part: MeshInstance3D = _part("Ear", ear, _head)
		ear_part.position = Vector3(side * 0.032, 0.038, 0.008)
		_ears.append(ear_part)
		_legs.append(_part("Foreleg", front, _model))
		_legs.append(_part("Hindleg", hind, _model))
	var shadow: MeshInstance3D = _part("ContactShadow", FigureBuilder.shadow(), _model, false)
	shadow.position.y = 0.004
	shadow.scale = Vector3(0.40, 1.0, 0.72)
	var heart_mesh: ArrayMesh = JiminBuilder.heart()
	for i: int in 3:
		_hearts.append(_part("Heart%d" % i, heart_mesh, self, false))
	_purr.name = "Purr"
	_purr.unit_size = 1.8
	_purr.max_distance = 9.0
	add_child(_purr)
	reset()


func reset() -> void:
	walk = JiminWalk.new()
	hint_target = Vector2.INF
	_purr.stop()
	_heart_time = HEART_SECONDS
	_sit = 1.0
	_swing = 0.0
	_place()
	_model.rotation.y = walk.heading
	_pose(0.0, 0.0)
	_float_hearts(0.0)


func set_draw_distance(distance: float) -> void:
	for part: MeshInstance3D in _parts:
		part.visibility_range_end = distance


func pet(player: Vector2) -> void:
	walk.pet(player)
	_heart_origin = position + Vector3(0, 0.42, 0)
	_heart_time = 0.0
	_float_hearts(0.0)
	if _purr.stream == null:
		_purr.stream = JiminBuilder.purr()
	_purr.play()


func step(delta: float, player: Vector2) -> void:
	var speed: float = walk.step(delta, player, hint_target)
	_place()
	_model.rotation.y = lerp_angle(_model.rotation.y, walk.heading, minf(1.0, delta * 12.0))
	_pose(delta, speed)
	_float_hearts(delta)


func _place() -> void:
	var spot: Vector2 = walk.position
	position = Vector3(spot.x, WorldLayout.height_at(spot) + PAVING_LIFT, spot.y)


func _pose(delta: float, speed: float) -> void:
	_idle = fmod(_idle + delta * 2.0, TAU)
	# Stride frequency follows speed so the small paws do not skate.
	_stride = fmod(_stride + delta * (2.0 + speed * 3.4) if speed > 0.05 else _stride, TAU)
	_sit = move_toward(_sit, 1.0 if walk.sitting else 0.0, delta * 2.6)
	_swing = move_toward(_swing, clampf(speed * 0.17, 0.0, 0.52), delta * 5.0)
	var bob: float = absf(cos(_stride)) * _swing * 0.012
	var breathing: float = sin(_idle) * 0.0022
	_body.position = Vector3(0, lerpf(0.230 + bob, 0.168, _sit) + breathing, 0)
	_body.rotation.x = -0.54 * _sit
	_head.position = Vector3(0, lerpf(0.315 + bob, 0.342, _sit) + breathing, lerpf(0.255, 0.205, _sit))
	_head.rotation = Vector3(cos(_stride * 2.0) * _swing * 0.056 + sin(_idle) * 0.034,
		sin(_idle * 2.0) * (0.085 + _sit * 0.035), cos(_idle) * 0.032)
	_tail.position = Vector3(0, lerpf(0.018, 0.052, _sit), -0.225)
	_tail.rotation = Vector3(-0.22 * _sit + cos(_idle * 2.0) * 0.09,
		0.73 * _sit + sin(_idle * 2.0) * 0.33, 0.08 * sin(_idle))
	for i: int in _ears.size():
		var side: float = -1.0 if i == 0 else 1.0
		var flick: float = pow(maxf(0.0, sin(_idle + side * 1.6)), 14.0)
		_ears[i].rotation = Vector3(flick * -0.23, side * 0.19, side * (-0.23 - flick * 0.14))
		var stride_angle: float = side * sin(_stride) * _swing
		var fore: MeshInstance3D = _legs[i * 2]
		var hind: MeshInstance3D = _legs[i * 2 + 1]
		var lift: float = side * cos(_stride) * _swing * (1.0 - _sit) * 0.045
		fore.rotation.x = lerpf(stride_angle, -0.06, _sit)
		hind.rotation.x = lerpf(-stride_angle * 0.90, -1.18, _sit)
		fore.position = Vector3(side * 0.048,
			_paw_height(fore.rotation.x) + maxf(0.0, -lift), lerpf(0.160, 0.175, _sit))
		hind.position = Vector3(side * lerpf(0.052, 0.066, _sit),
			_paw_height(hind.rotation.x) + maxf(0.0, lift), lerpf(-0.160, -0.138, _sit))


static func _paw_height(angle: float) -> float:
	# The toe follows the leg pivot. Keep the lowest point at the paving.
	var sole: float = Vector2(0.009 * cos(angle), 0.021 * sin(angle)).length()
	return (JiminBuilder.LEG_LENGTH - 0.009) * cos(angle) + 0.010 * sin(angle) + sole


func _float_hearts(delta: float) -> void:
	if _heart_time >= HEART_SECONDS and not _hearts[0].visible:
		return
	_heart_time = minf(HEART_SECONDS, _heart_time + delta)
	for i: int in _hearts.size():
		var heart: MeshInstance3D = _hearts[i]
		var t: float = (_heart_time - i * HEART_DELAY) / (HEART_SECONDS - i * HEART_DELAY)
		heart.visible = t >= 0.0 and t < 1.0
		if heart.visible:
			var drift: float = (i - 1) * (0.09 + 0.11 * t)
			heart.position = _heart_origin - position + Vector3(drift, t * 0.44, -drift * 0.5)
			var size_factor: float = smoothstep(0.0, 0.09, t) * (1.0 - smoothstep(0.57, 1.0, t))
			heart.scale = Vector3.ONE * maxf(0.01, size_factor * (1.0 - i * 0.13))


func _part(label: String, mesh: ArrayMesh, parent: Node3D, cast: bool = true) -> MeshInstance3D:
	var part: MeshInstance3D = MeshInstance3D.new()
	part.name = label
	part.mesh = mesh
	part.cast_shadow = (GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast
		else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF)
	parent.add_child(part, true)
	_parts.append(part)
	return part
