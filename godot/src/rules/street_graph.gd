class_name StreetGraph
extends RefCounted
## Waypoints on the streets. People walk only along the edges, which are checked
## against every solid of the layout, so no route can cross a building.

var _paths: AStar2D = AStar2D.new()


func _init() -> void:
	for i: int in WorldLayout.WAYPOINTS.size():
		_paths.add_point(i, WorldLayout.WAYPOINTS[i])
	for edge: Vector2i in WorldLayout.STREETS:
		_paths.connect_points(edge.x, edge.y)


func size() -> int:
	return _paths.get_point_count()


func position_of(node: int) -> Vector2:
	return _paths.get_point_position(node)


func chunk_of(node: int) -> int:
	return WorldLayout.chunk_at(position_of(node).y)


func is_stop(node: int) -> bool:
	return WorldLayout.STOPS.has(node)


## Nodes inside the open chunks. Closed chunks leave the network.
func open_nodes(open_chunks: Array[int]) -> Array[int]:
	var nodes: Array[int] = []
	for i: int in size():
		if open_chunks.has(chunk_of(i)):
			nodes.append(i)
	return nodes


## Node list from one node to another, both included; empty when unreachable.
func route(from_node: int, to_node: int, open_chunks: Array[int]) -> Array[int]:
	for i: int in size():
		_paths.set_point_disabled(i, not open_chunks.has(chunk_of(i)))
	var nodes: Array[int] = []
	for id: int in _paths.get_id_path(from_node, to_node):
		nodes.append(id)
	return nodes
