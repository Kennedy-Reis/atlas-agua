class_name NpcWalker
extends RefCounted
## Movement of one person: picks a destination, follows the streets, steps aside
## for whoever is ahead and rests at stalls and landmarks. No scene nodes here.

const REACH: float = 0.25
const KEEP_RIGHT: float = 0.55
const DODGE: float = 0.75
## Distance from the middle of the street that is never exceeded.
const MAX_SIDESTEP: float = 1.3
const PERSONAL_SPACE: float = 1.7
const TURN_RATE: float = 7.0

var position: Vector2
var yaw: float = 0.0
var speed: float
var resting: bool = false
## Total rests at stops, for the tests.
var rests: int = 0

var _graph: StreetGraph
var _random: RandomNumberGenerator
var _open_chunks: Array[int]
var _route: Array[int] = []
var _from: int
var _rest_left: float = 0.0
var _side: float = KEEP_RIGHT
## Point on the line between two nodes, without the sidestep.
var _on_line: Vector2


func _init(graph: StreetGraph, seed_value: int, start_node: int, open_chunks: Array[int]) -> void:
	_graph = graph
	_random = RandomNumberGenerator.new()
	_random.seed = seed_value
	speed = _random.randf_range(1.1, 1.7)
	place(start_node, open_chunks)


## Puts the person on a node and forgets the old route.
func place(node: int, open_chunks: Array[int]) -> void:
	_open_chunks = open_chunks
	_from = node
	_on_line = _graph.position_of(node)
	position = _on_line
	_route.clear()
	resting = false


## Chunks changed. Returns false when this person stood on ground that is gone.
func set_open_chunks(open_chunks: Array[int]) -> bool:
	_open_chunks = open_chunks
	if not open_chunks.has(WorldLayout.chunk_at(position.y)):
		return false
	for node: int in _route:
		if not open_chunks.has(_graph.chunk_of(node)):
			_turn_back()
			break
	return open_chunks.has(_graph.chunk_of(_from))


func step(delta: float, others: Array[Vector2]) -> void:
	if _rest_left > 0.0:
		_rest_left -= delta
		resting = _rest_left > 0.0
		return
	if _route.is_empty():
		_choose_route()
		if _route.is_empty():
			return
	var target: Vector2 = _graph.position_of(_route[0])
	var direction: Vector2 = _on_line.direction_to(target)
	var crowd: Vector2 = _crowd_ahead(direction, others)
	_side = move_toward(_side, crowd.x, delta * 1.5)
	_on_line = _on_line.move_toward(target, speed * crowd.y * delta)
	var goal: Vector2 = _on_line + _right_of(direction) * _side
	# A little faster than the lane point, to catch up with it after a corner.
	var before: Vector2 = position
	position = position.move_toward(goal, speed * 1.4 * delta)
	var moved: Vector2 = position - before
	if moved.length() > 0.0005:
		yaw = lerp_angle(yaw, atan2(moved.x, moved.y), minf(1.0, delta * TURN_RATE))
	if _on_line.distance_to(target) < REACH:
		_arrive()


## x: wanted sidestep; y: speed factor.
func _crowd_ahead(direction: Vector2, others: Array[Vector2]) -> Vector2:
	for other: Vector2 in others:
		var offset: Vector2 = other - position
		var distance: float = offset.length()
		if distance > PERSONAL_SPACE or distance < 0.001 or offset.dot(direction) <= 0.0:
			continue
		var on_right: bool = offset.dot(_right_of(direction)) > 0.0
		var side: float = -DODGE if on_right else DODGE + KEEP_RIGHT
		return Vector2(clampf(side, -MAX_SIDESTEP, MAX_SIDESTEP), 0.6)
	return Vector2(KEEP_RIGHT, 1.0)


func _right_of(direction: Vector2) -> Vector2:
	return Vector2(-direction.y, direction.x)


func _arrive() -> void:
	_from = _route.pop_front()
	if not _route.is_empty():
		return
	if _graph.is_stop(_from):
		rests += 1
		resting = true
		_rest_left = _random.randf_range(2.5, 6.0)


func _choose_route() -> void:
	var nodes: Array[int] = _graph.open_nodes(_open_chunks)
	for _attempt: int in 4:
		var goal: int = nodes[_random.randi_range(0, nodes.size() - 1)]
		# Half of the walks end at a stall or landmark.
		if not _graph.is_stop(goal) and _random.randf() < 0.5:
			continue
		var found: Array[int] = _graph.route(_from, goal, _open_chunks)
		if found.size() > 1:
			_route = found.slice(1)
			return


## Drops the route and returns to the last node, if it is still open.
func _turn_back() -> void:
	_route.clear()
	if _open_chunks.has(_graph.chunk_of(_from)):
		_route = [_from]
