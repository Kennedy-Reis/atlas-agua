class_name NpcCrowd
extends Node3D
## People walking on the streets of the open chunks.

const MAX_COUNT: int = 10
const SPEED_ESTIMATE_RATE: float = 8.0
const SPAWN_CLEARANCE: float = 1.4

var walkers: Array[NpcWalker] = []

var _graph: StreetGraph = StreetGraph.new()
var _bodies: Array[NpcBody] = []
var _speeds: PackedFloat32Array = []
var _open_chunks: Array[int] = []
var _level: QualityPolicy.Level = QualityPolicy.LEVELS[QualityPolicy.HIGH]


func set_open_chunks(open_chunks: Array[int], player: Vector2, clear_spawn: bool = false) -> void:
	var was_closed: bool = _open_chunks.is_empty()
	_open_chunks = open_chunks
	if open_chunks.is_empty():
		for body: NpcBody in _bodies:
			body.set_active(false)
		return
	if walkers.is_empty():
		_create(player)
		return

	var occupied: Array[Vector2] = [player, WorldLayout.VENDOR]
	var moving: Array[int] = []
	for i: int in walkers.size():
		var spot: Vector2 = walkers[i].position
		var stays: bool = walkers[i].set_open_chunks(open_chunks)
		var clear: bool = not clear_spawn or spot.distance_to(player) >= SPAWN_CLEARANCE
		if stays and clear and (not was_closed or _clear(spot, occupied)):
			occupied.append(spot)
		else:
			moving.append(i)
	for i: int in moving:
		_place(i, _spawn_node(player, i, occupied, 24.0), occupied)
	_apply_quality()


func set_quality(level: QualityPolicy.Level, player: Vector2) -> void:
	var previous: int = active_count()
	_level = level
	var count: int = active_count()
	if count > previous:
		var occupied: Array[Vector2] = [player, WorldLayout.VENDOR]
		for i: int in previous:
			occupied.append(walkers[i].position)
		for i: int in range(previous, count):
			if _clear(walkers[i].position, occupied):
				occupied.append(walkers[i].position)
			else:
				_place(i, _spawn_node(player, i, occupied, 24.0), occupied)
	_apply_quality()


func active_count() -> int:
	return 0 if _open_chunks.is_empty() else mini(_level.npc_count, walkers.size())


func step(delta: float, player: Vector2) -> void:
	var count: int = active_count()
	var places: Array[Vector2] = [player]
	for i: int in count:
		places.append(walkers[i].position)
	for i: int in count:
		var walker: NpcWalker = walkers[i]
		var body: NpcBody = _bodies[i]
		var before: Vector2 = walker.position
		walker.step(delta, places, body.move_on_street)
		places[i + 1] = walker.position
		body.position.y = 0.0
		body.figure.scale = Vector3.ONE
		body.figure.rotation.y = walker.yaw
		var measured: float = before.distance_to(walker.position) / delta
		_speeds[i] = lerpf(_speeds[i], measured, minf(1.0, delta * SPEED_ESTIMATE_RATE))
		body.figure.animate(delta, _speeds[i])


func _create(player: Vector2) -> void:
	var occupied: Array[Vector2] = [player, WorldLayout.VENDOR]
	_speeds.resize(MAX_COUNT)
	for i: int in MAX_COUNT:
		var node: int = _spawn_node(player, i, occupied, 6.0)
		var walker: NpcWalker = NpcWalker.new(_graph, 100 + i, node, _open_chunks)
		walkers.append(walker)
		occupied.append(walker.position)
		var body: NpcBody = NpcBody.new(FigureBuilder.varied(i))
		body.position = Vector3(walker.position.x, 0, walker.position.y)
		_bodies.append(body)
		add_child(body)
	_apply_quality()


func _apply_quality() -> void:
	for i: int in _bodies.size():
		var body: NpcBody = _bodies[i]
		body.set_active(i < active_count())
		body.figure.set_animated(_level.npc_animation)
		body.figure.set_draw_distance(_level.detail_distance)


func _place(i: int, node: int, occupied: Array[Vector2]) -> void:
	var walker: NpcWalker = walkers[i]
	walker.place(node, _open_chunks)
	occupied.append(walker.position)
	var body: NpcBody = _bodies[i]
	body.position = Vector3(walker.position.x, 0, walker.position.y)
	body.velocity = Vector3.ZERO
	_speeds[i] = 0.0


## Prefers a clear node out of sight, then the farthest clear node available.
func _spawn_node(player: Vector2, index: int, occupied: Array[Vector2], minimum: float) -> int:
	var nodes: Array[int] = _graph.open_nodes(_open_chunks)
	var farthest: int = nodes[0]
	var best_distance: float = -1.0
	for offset: int in nodes.size():
		var node: int = nodes[(index * 3 + offset) % nodes.size()]
		var spot: Vector2 = _graph.position_of(node)
		if not _clear(spot, occupied):
			continue
		var distance: float = spot.distance_to(player)
		if distance >= minimum:
			return node
		if distance > best_distance:
			farthest = node
			best_distance = distance
	return farthest


func _clear(spot: Vector2, occupied: Array[Vector2]) -> bool:
	for other: Vector2 in occupied:
		if spot.distance_to(other) < SPAWN_CLEARANCE:
			return false
	return true
