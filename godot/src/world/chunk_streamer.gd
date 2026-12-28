class_name ChunkStreamer
extends Node3D
## Opens and frees the two chunks as the player crosses the boundary.

signal open_chunks_changed(open_chunks: Array[int])

## Building time allowed per frame. A 60 fps frame has about 16 700 µs.
const FRAME_BUDGET_USEC: int = 4000

## Longest time spent building in one frame, for the diagnostics.
var worst_slice_usec: int = 0

var _base: BaseWorld
var _chunks: Dictionary[int, MapChunk] = {}


func setup(base: BaseWorld) -> void:
	_base = base


## Opens and closes chunks for a player at z, and builds for one frame's budget.
func update_for(z: float, budget_usec: int = FRAME_BUDGET_USEC) -> void:
	for id: int in WorldLayout.CHUNK_NAMES.size():
		var wanted: bool = WorldLayout.wants_chunk(id, z, _chunks.has(id))
		if wanted and not _chunks.has(id):
			_open(id)
		elif not wanted and _chunks.has(id):
			_close(id)
	_build(z, budget_usec)


func is_building() -> bool:
	return _chunks.values().any(func(chunk: MapChunk) -> bool: return not chunk.is_ready)


## The chunk under the player is complete, so the walk can start.
func is_ready_at(z: float) -> bool:
	var chunk: MapChunk = _chunks.get(WorldLayout.chunk_at(z))
	return chunk != null and chunk.is_ready


func ready_chunks() -> Array[int]:
	var ids: Array[int] = []
	for id: int in _chunks:
		if _chunks[id].is_ready:
			ids.append(id)
	ids.sort()
	return ids


func get_chunk(id: int) -> MapChunk:
	return _chunks.get(id)


## "Orla: aberto · Centro: 40%"
func describe() -> String:
	var parts: PackedStringArray = []
	for id: int in WorldLayout.CHUNK_NAMES.size():
		var state: String = "fechado"
		if _chunks.has(id):
			var chunk: MapChunk = _chunks[id]
			state = "aberto"
			if not chunk.is_ready:
				state = "montando %d%%" % roundi(100.0 * chunk.steps_done / chunk.steps_total)
		parts.append("%s: %s" % [WorldLayout.CHUNK_NAMES[id], state])
	return " · ".join(parts)


func _open(id: int) -> void:
	var chunk: MapChunk = MapChunk.new(id)
	_chunks[id] = chunk
	add_child(chunk)


func _close(id: int) -> void:
	var chunk: MapChunk = _chunks[id]
	_chunks.erase(id)
	_base.show_backdrop(id, true)
	chunk.hide()
	chunk.queue_free()
	open_chunks_changed.emit(ready_chunks())


## Only one chunk is built per frame, starting with the one under the player.
func _build(z: float, budget_usec: int) -> void:
	var ids: Array[int] = _chunks.keys()
	var here: int = WorldLayout.chunk_at(z)
	ids.sort_custom(func(a: int, _b: int) -> bool: return a == here)
	for id: int in ids:
		var chunk: MapChunk = _chunks[id]
		if chunk.is_ready:
			continue
		var started: int = Time.get_ticks_usec()
		var complete: bool = chunk.work(budget_usec)
		worst_slice_usec = maxi(worst_slice_usec, Time.get_ticks_usec() - started)
		if complete:
			_base.show_backdrop(id, false)
			open_chunks_changed.emit(ready_chunks())
		return
