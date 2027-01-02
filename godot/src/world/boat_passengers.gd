class_name BoatPassengers
extends Node3D
## Six boat-local figures share its motion. Each occupied hammock pivots
## along the line between the knots, keeping the ropes fixed to the rails.

const DRAW_DISTANCE: float = 105.0
const HAMMOCK_COLORS: Array[Color] = [
	Palette.MOSAIC_RED, Palette.MOSAIC_YELLOW, Palette.MOSAIC_BLUE,
	Palette.MOSAIC_GREEN, Palette.MOSAIC_RED, Palette.MOSAIC_BLUE,
]

var _hammocks: Array[Node3D] = []
var _walkers: Array[Figure] = []


func _ready() -> void:
	var fixed_hammocks: MeshBuilder = MeshBuilder.new()
	for i: int in HAMMOCK_COLORS.size():
		var side: float = 1.0 if i < 3 else -1.0
		var center: Vector3 = Vector3(-4.7 + 3.0 * (i % 3), BoatBuilder.FLOOR + 1.62, side * 1.15)
		BoatBuilder.hammock_ropes(fixed_hammocks, center)
		if i in [1, 3]:
			_add_swing(center, HAMMOCK_COLORS[i], i)
		else:
			BoatBuilder.hammock_fabric(fixed_hammocks, center, HAMMOCK_COLORS[i])
	add_child(fixed_hammocks.instance("Hammocks"))
	_items()
	for i: int in 2:
		var walker: Figure = _figure(KenneyFigure.SKINS[3 + i * 4], 0.96 + i * 0.12, 1.0)
		walker.name = "DeckWalker%d" % i
		walker.position = Vector3(-2.5 + 4.0 * i, BoatBuilder.UPPER + 0.07, (i * 2.0 - 1.0) * 0.76)
		add_child(walker)
		_walkers.append(walker)
		var lookout: Figure = _figure(KenneyFigure.SKINS[5 + i * 3], 1.0, 1.03 - i * 0.06, true)
		lookout.name = "BowLookout%d" % i
		lookout.position = Vector3(8.2 + 0.4 * i, BoatBuilder.FLOOR, (1.0 - i * 2.0) * 0.62)
		lookout.rotation.y = PI / 2.0
		add_child(lookout)


## Cargo and gear that travel with the boat: crates, drums, cooler,
## rope coil and a life ring on the upper-deck rail.
func _items() -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	GroundDetail.crate(builder, Vector3(-7.6, BoatBuilder.FLOOR, 1.55), Vector3(0.9, 0.55, 0.9), Palette.TUCUMA)
	GroundDetail.crate(builder, Vector3(-7.5, BoatBuilder.FLOOR + 0.55, 1.5), Vector3(0.8, 0.48, 0.8), Palette.ACAI)
	GroundDetail.drum(builder, Vector3(-8.6, BoatBuilder.FLOOR, -1.5), Palette.BOAT_BLUE)
	GroundDetail.cooler(builder, Vector3(5.6, BoatBuilder.FLOOR, -1.65), Palette.BOAT_BLUE)
	GroundDetail.rope_coil(builder, Vector3(7.4, BoatBuilder.FLOOR + 0.02, 1.5))
	GroundDetail.sack(builder, Vector3(-6.4, BoatBuilder.FLOOR, -1.6), Color("c9b18a"))
	GroundDetail.life_ring(builder, Vector3(2.2, BoatBuilder.UPPER + 1.05, 2.28))
	GroundDetail.life_ring(builder, Vector3(-3.4, BoatBuilder.UPPER + 1.05, -2.28))
	var node: MeshInstance3D = builder.instance("BoatItems")
	node.visibility_range_end = DRAW_DISTANCE
	add_child(node)


func animate(delta: float, time: float) -> void:
	var camera: Camera3D = get_viewport().get_camera_3d()
	if camera == null or camera.global_position.distance_squared_to(global_position) > DRAW_DISTANCE * DRAW_DISTANCE:
		return
	for i: int in _hammocks.size():
		_hammocks[i].rotation.x = sin(time * 1.36 + i * 1.7) * 0.23
	for i: int in _walkers.size():
		var walker: Figure = _walkers[i]
		var phase: float = time * 0.56 + i * PI
		walker.position.x = -0.45 + sin(phase) * 2.35
		var pace: float = cos(phase)
		var heading: float = PI / 2.0 if pace >= 0.0 else -PI / 2.0
		walker.rotation.y = lerp_angle(walker.rotation.y, heading, minf(1.0, delta * 4.0))
		walker.animate(delta, absf(pace) * 1.1)


func _add_swing(center: Vector3, color: Color, skin: int) -> void:
	var pivot: Node3D = Node3D.new()
	pivot.name = "SwingingHammock%d" % _hammocks.size()
	pivot.position = center
	add_child(pivot)
	_hammocks.append(pivot)
	var cloth: MeshBuilder = MeshBuilder.new()
	BoatBuilder.hammock_fabric(cloth, Vector3.ZERO, color)
	pivot.add_child(cloth.instance("Fabric"))
	# Lying along the hammock: the idle clip reads as resting, and the
	# fabric hides the stiff legs. No floor shadow inside a hammock.
	var passenger: Figure = _figure(KenneyFigure.SKINS[8] if skin == 1 else KenneyFigure.SKINS[5], 0.95, 0.97, false)
	passenger.name = "RestingPassenger"
	passenger.transform = Transform3D(Basis(Vector3.BACK, Vector3.RIGHT, Vector3.UP), Vector3(-0.82, -0.42, 0))
	pivot.add_child(passenger)


## Lookouts wear a straw hat and keep a contact shadow on the bow deck.
func _figure(skin: String, width: float, stature: float, hat: bool = false) -> Figure:
	var passenger: KenneyFigure = KenneyFigure.new(skin, width, stature, hat)
	if hat:
		passenger.add_hat(Color("e3c98a"))
	passenger.set_draw_distance(DRAW_DISTANCE)
	return passenger
