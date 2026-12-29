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
	for i: int in 2:
		var walker: Figure = _figure(Palette.AWNINGS[i + 1], i + 2)
		walker.name = "DeckWalker%d" % i
		walker.position = Vector3(-2.5 + 4.0 * i, BoatBuilder.UPPER + 0.07, (i * 2.0 - 1.0) * 0.76)
		add_child(walker)
		_walkers.append(walker)
		var lookout: Figure = _figure(Palette.AWNINGS[i], i + 1)
		lookout.name = "BowLookout%d" % i
		lookout.position = Vector3(8.2 + 0.4 * i, BoatBuilder.FLOOR, (1.0 - i * 2.0) * 0.62)
		lookout.rotation.y = PI / 2.0
		add_child(lookout)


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
	var passenger: Figure = _figure(Palette.WHITE if skin == 1 else Palette.MOSAIC_YELLOW, skin, false)
	passenger.name = "RestingPassenger"
	passenger.transform = Transform3D(Basis(Vector3.BACK, Vector3.RIGHT, Vector3.UP), Vector3(-0.8, -0.47, 0))
	pivot.add_child(passenger)


func _figure(shirt: Color, skin: int, floor_shadow: bool = true) -> Figure:
	var look: FigureBuilder.Look = FigureBuilder.Look.new()
	look.shirt = shirt
	look.trousers = Palette.BOAT_BLUE.darkened(0.3)
	look.skin = Palette.SKINS[skin]
	look.has_hat = floor_shadow and skin % 2 == 0
	var passenger: Figure = Figure.new(look, floor_shadow)
	passenger.set_draw_distance(DRAW_DISTANCE)
	return passenger
