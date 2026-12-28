class_name NpcCrowd
extends Node3D
## People walking on the streets of the open chunks.

const MAX_COUNT: int = 10
const SPEED_ESTIMATE_RATE: float = 8.0

var walkers: Array[NpcWalker] = []

var _graph: StreetGraph = StreetGraph.new()
var _figures: Array[Figure] = []
var _speeds: PackedFloat32Array = []
var _open_chunks: Array[int] = []
var _count: int = MAX_COUNT


func set_open_chunks(open_chunks: Array[int], player: Vector2) -> void:
	_open_chunks = open_chunks
	if open_chunks.is_empty():
		return
	if walkers.is_empty():
		_create(player)
		return
	for i: int in walkers.size():
		if not walkers[i].set_open_chunks(open_chunks):
			walkers[i].place(_far_node(player, i), open_chunks)


func set_quality(level: QualityPolicy.Level) -> void:
	_count = mini(level.npc_count, MAX_COUNT)
	for i: int in _figures.size():
		_figures[i].visible = i < _count
		_figures[i].set_animated(level.npc_animation)
		_figures[i].set_draw_distance(level.detail_distance)


func active_count() -> int:
	return mini(_count, walkers.size())


func step(delta: float, player: Vector2) -> void:
	var count: int = active_count()
	var places: Array[Vector2] = [player]
	for i: int in count:
		places.append(walkers[i].position)
	for i: int in count:
		var walker: NpcWalker = walkers[i]
		var before: Vector2 = walker.position
		walker.step(delta, places)
		var figure: Figure = _figures[i]
		figure.position = Vector3(walker.position.x, 0.03, walker.position.y)
		figure.rotation.y = walker.yaw
		var measured: float = before.distance_to(walker.position) / maxf(delta, 0.001)
		_speeds[i] = lerpf(_speeds[i], measured, minf(1.0, delta * SPEED_ESTIMATE_RATE))
		figure.animate(delta, _speeds[i])


func _create(player: Vector2) -> void:
	_speeds.resize(MAX_COUNT)
	for i: int in MAX_COUNT:
		walkers.append(NpcWalker.new(_graph, 100 + i, _far_node(player, i, 6.0), _open_chunks))
		var figure: Figure = Figure.new(FigureBuilder.varied(i))
		_figures.append(figure)
		figure.visible = i < _count
		add_child(figure)


## A node away from the player, so that nobody appears in plain sight.
func _far_node(player: Vector2, index: int, minimum: float = 24.0) -> int:
	var nodes: Array[int] = _graph.open_nodes(_open_chunks)
	for offset: int in nodes.size():
		var node: int = nodes[(index * 3 + offset) % nodes.size()]
		if _graph.position_of(node).distance_to(player) >= minimum:
			return node
	return nodes[0]
