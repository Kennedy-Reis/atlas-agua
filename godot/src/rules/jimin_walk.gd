class_name JiminWalk
extends RefCounted
## Session-local movement on the streets around the market and the historic centre.

const HOME: Vector2 = Vector2(8.9, 25.8)
const AREA: Rect2 = Rect2(-29, -24, 59, 61)
const PET_REACH: float = 2.0
const FOLLOW_SECONDS: float = 25.0
const FOLLOW_GAP: float = 1.45
const CLEARANCE: float = 0.60
const WALK_SPEED: float = 1.55
const FOLLOW_SPEED: float = 5.6
const REPATH_SECONDS: float = 0.25
const VENDOR_HINT: Vector2 = Vector2(-16.9, 32)

const STOPS: Array[Vector2] = [
	HOME, Vector2(18.7, 20.9), Vector2(4.7, 19), Vector2(-1, -21), Vector2(-24, 32),
]
const JUNCTIONS: Array[Vector2] = [
	Vector2(11.4, 26.1), Vector2(11.4, 18.9), Vector2(18.7, 25.7), Vector2(4.7, 25.6),
	Vector2(-6, 31.8), Vector2(-1, 19), Vector2(-1, 6), Vector2(4.7, 12.4),
	Vector2(27, 12.4), Vector2(27, 6), Vector2(27, -21),
]

var position: Vector2 = HOME
var heading: float = 0.32
var sitting: bool = true
var follow_left: float = 0.0

var _solids: Array[Rect2] = WorldLayout.solids(WorldLayout.CHUNK_WATERFRONT)
var _graph: AStar2D = AStar2D.new()
var _anchors: Array[Vector2] = []
var _path: PackedVector2Array = []
var _next_step: int = 0
var _stop: int = 0
var _visits: int = 0
var _rest: float = 5.0
var _repath: float = 0.0


func _init() -> void:
	_solids.append_array(WorldLayout.solids(WorldLayout.CHUNK_INLAND))
	# The fair's ground crates, bunting and sign poles are outside some stall colliders.
	_solids.append(Rect2(1.9, 13.7, 19.2, 1.55))
	for x: float in [9.7, 13.3]:
		_solids.append(Rect2(x - 0.08, 23.72, 0.16, 0.16))
	_solids.append(Rect2(WorldLayout.VENDOR - Vector2(0.45, 0.45), Vector2(0.90, 0.90)))
	_anchors.append_array(STOPS)
	_anchors.append(VENDOR_HINT)
	_anchors.append_array(JUNCTIONS)
	for i: int in _anchors.size():
		_graph.add_point(i, _anchors[i])
		for j: int in i:
			if segment_clear(_anchors[i], _anchors[j]):
				_graph.connect_points(i, j)


func can_pet(player: Vector2) -> bool:
	return position.distance_squared_to(player) <= PET_REACH * PET_REACH \
		and segment_clear(position, player, 0.0)


func pet(player: Vector2) -> void:
	follow_left = FOLLOW_SECONDS
	_rest = 0.65
	_set_path([])
	_repath = 0.0
	sitting = true
	_face(player)


func step(delta: float, player: Vector2, objective: Vector2) -> float:
	if follow_left > 0.0:
		follow_left = maxf(follow_left - delta, 0.0) if AREA.has_point(player) else 0.0
		if follow_left > 0.0:
			return _follow(delta, player)
		_set_path([])
		_rest = 0.0
	if _rest > 0.0:
		_rest -= delta
		return 0.0
	if _next_step >= _path.size():
		_choose_stop(objective)
		return 0.0
	return _move(delta, WALK_SPEED)


func segment_clear(from: Vector2, to: Vector2, clearance: float = CLEARANCE) -> bool:
	if not AREA.has_point(from) or not AREA.has_point(to):
		return false
	for footprint: Rect2 in _solids:
		var solid: Rect2 = footprint.grow(clearance)
		if solid.has_point(from) or solid.has_point(to):
			return false
		var top_right: Vector2 = Vector2(solid.end.x, solid.position.y)
		var bottom_left: Vector2 = Vector2(solid.position.x, solid.end.y)
		if Geometry2D.segment_intersects_segment(from, to, solid.position, top_right) != null \
			or Geometry2D.segment_intersects_segment(from, to, top_right, solid.end) != null \
			or Geometry2D.segment_intersects_segment(from, to, solid.end, bottom_left) != null \
			or Geometry2D.segment_intersects_segment(from, to, bottom_left, solid.position) != null:
			return false
	return true


func _follow(delta: float, player: Vector2) -> float:
	if _rest > 0.0:
		_rest -= delta
		return 0.0
	var gap: float = position.distance_to(player)
	if gap <= FOLLOW_GAP and segment_clear(position, player, 0.0):
		sitting = true
		_set_path([])
		_repath = 0.0
		_face(player)
		return 0.0
	_repath -= delta
	if _repath <= 0.0:
		_repath = REPATH_SECONDS
		_set_path([])
		var behind: Vector2 = player.direction_to(position)
		for angle: float in [0.0, PI / 4.0, -PI / 4.0, PI / 2.0, -PI / 2.0, PI]:
			var target: Vector2 = player + behind.rotated(angle) * FOLLOW_GAP
			if segment_clear(target, player, 0.0) and _plot_to(target):
				break
	var speed: float = _move(delta, FOLLOW_SPEED)
	if speed == 0.0:
		sitting = true
	return speed


func _choose_stop(objective: Vector2) -> void:
	_visits += 1
	# Take a seat off the interaction pad while Banca 7 is the current objective.
	if _visits % 3 == 1 and objective == WorldLayout.VENDOR \
			and position.distance_to(VENDOR_HINT) >= 1.0 and _plot_to(VENDOR_HINT):
		return
	_stop = (_stop + 1) % STOPS.size()
	_plot_to(STOPS[_stop])


func _plot_to(target: Vector2) -> bool:
	if segment_clear(position, target):
		_set_path([target])
		return true
	if not segment_clear(target, target):
		return false
	var start: int = _anchors.size()
	var end: int = start + 1
	_graph.add_point(start, position)
	_graph.add_point(end, target)
	for i: int in _anchors.size():
		if segment_clear(position, _anchors[i]):
			_graph.connect_points(start, i)
		if segment_clear(target, _anchors[i]):
			_graph.connect_points(end, i)
	var route: PackedVector2Array = _graph.get_point_path(start, end)
	_graph.remove_point(start)
	_graph.remove_point(end)
	if route.is_empty():
		return false
	_set_path(route.slice(1))
	return true


func _set_path(points: PackedVector2Array) -> void:
	_path = points
	_next_step = 0


func _move(delta: float, speed: float) -> float:
	if _next_step >= _path.size() or delta <= 0.0:
		return 0.0
	var target: Vector2 = _path[_next_step]
	_face(target)
	var next: Vector2 = position.move_toward(target, delta * speed)
	var moved: float = position.distance_to(next)
	position = next
	sitting = false
	if position.is_equal_approx(target):
		_next_step += 1
		if _next_step == _path.size() and follow_left <= 0.0:
			sitting = true
			_rest = 3.75 if _visits % 2 == 0 else 6.0
	return moved / delta


func _face(target: Vector2) -> void:
	if target.distance_squared_to(position) > 0.0001:
		var offset: Vector2 = target - position
		heading = atan2(offset.x, offset.y)
