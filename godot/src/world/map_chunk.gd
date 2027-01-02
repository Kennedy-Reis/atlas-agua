class_name MapChunk
extends Node3D
## One part of the map, built a few steps per frame.
##
## The web export runs on a single thread, so the work is cut into small steps and
## work() stops as soon as the time budget of the frame is spent.

var chunk_id: int
var is_ready: bool = false
var steps_done: int = 0
var steps_total: int = 0

var _steps: Array[Callable] = []
var _builders: Array[MeshBuilder] = []


func _init(id: int) -> void:
	chunk_id = id
	name = "Chunk%s" % ["Waterfront", "Inland"][id]
	# Walls first: nobody can enter a building that is still being drawn.
	_steps.append(_add_colliders)
	if id == WorldLayout.CHUNK_WATERFRONT:
		_plan_waterfront()
	else:
		_plan_inland()
	steps_total = _steps.size()


## Runs steps for about `budget_usec`. Returns true when the chunk is complete.
func work(budget_usec: int) -> bool:
	var started: int = Time.get_ticks_usec()
	while not _steps.is_empty():
		var step: Callable = _steps.pop_front()
		step.call()
		steps_done += 1
		if Time.get_ticks_usec() - started >= budget_usec:
			break
	is_ready = _steps.is_empty()
	return is_ready


func _plan_waterfront() -> void:
	_plan_mesh("Market", MarketBuilder.steps.bind(self))
	_plan_mesh("MarketTiles", MarketBuilder.roof_steps)
	_steps.append(MarketBuilder.shadow.bind(self))
	_plan_mesh("Fair", FairBuilder.steps.bind(self))
	_plan_stalls("Vendor", true)
	_plan_stalls("Fair", false)
	_steps.append(WaterfrontStalls.attendants.bind(self))
	_plan_mesh("Promenade", WaterfrontPromenade.steps)
	_steps.append_array(WaterfrontPromenade.rail_steps(self))
	_steps.append_array(WaterfrontPromenade.vegetation_steps(self))
	_steps.append(GroundDetail.waterfront.bind(self))
	_plan_mesh("Pier", _single(PortBuilder.pier, [self]))
	_steps.append(func() -> void: add_child(Vendor.new()))
	_steps.append(func() -> void: add_child(ChapterProps.new()))
	_plan_mesh("CustomsHouse", _single(StreetBuilder.customs_house))
	_plan_streets(WorldLayout.BLOCKS_WATERFRONT)


func _plan_stalls(prefix: String, vendor: bool) -> void:
	_plan_mesh(prefix + "Timber", WaterfrontStalls.timber_steps.bind(vendor))
	_plan_mesh(prefix + "Canvas", WaterfrontStalls.canvas_steps.bind(vendor))
	_plan_mesh(prefix + "Baskets", WaterfrontStalls.basket_steps.bind(vendor))
	_plan_mesh(prefix + "Produce", WaterfrontStalls.produce_steps.bind(vendor))


func _plan_inland() -> void:
	_plan_mesh("Theatre", TheatreBuilder.steps.bind(self))
	_plan_mesh("Monument", _single(StreetBuilder.monument))
	_plan_streets(WorldLayout.BLOCKS_INLAND)


func _plan_streets(blocks: Array[Rect2]) -> void:
	for i: int in blocks.size():
		_plan_mesh("Houses%d" % i, HouseRow.steps.bind(blocks[i], true))
	_plan_mesh("Signs", StreetBuilder.sign_steps.bind(self, chunk_id))
	_plan_mesh("Props", StreetBuilder.prop_steps.bind(chunk_id))


## Lights or darkens the chapter lighthouse when the chunk holds it.
func set_lighthouse_lit(lit: bool) -> void:
	var props: ChapterProps = get_node_or_null(^"ChapterProps") as ChapterProps
	if props != null:
		props.set_lit(lit)


## Turns one painting function into a list with a single step.
func _single(paint: Callable, extra: Array = []) -> Callable:
	return func(builder: MeshBuilder) -> Array[Callable]:
		return [paint.bindv([builder] + extra)]


## `make_steps` receives the builder and returns the steps that paint on it.
func _plan_mesh(node_name: String, make_steps: Callable) -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	_builders.append(builder)
	var painting: Array[Callable] = make_steps.call(builder)
	_steps.append_array(painting)
	_steps.append(
		func() -> void:
			add_child(builder.instance(node_name))
			_builders.erase(builder)
	)


func _add_colliders() -> void:
	var body: StaticBody3D = StaticBody3D.new()
	body.name = "Solids"
	body.collision_layer = 1
	body.collision_mask = 0
	for rect: Rect2 in WorldLayout.solids(chunk_id):
		var shape: BoxShape3D = BoxShape3D.new()
		var tall: bool = rect.size.x > 4.0 and rect.size.y > 4.0
		shape.size = Vector3(rect.size.x, 14.0 if tall else 4.0, rect.size.y)
		var node: CollisionShape3D = CollisionShape3D.new()
		node.shape = shape
		var middle: Vector2 = rect.get_center()
		node.position = Vector3(middle.x, shape.size.y / 2.0 - 2.0, middle.y)
		body.add_child(node)
	add_child(body)
