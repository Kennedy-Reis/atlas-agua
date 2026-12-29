class_name RiverBoat
extends Node3D
## The same regional boat at the pier and on the river. The superstructure
## stays visible in every state; only the roof and upper slab fade while the
## player explores the main deck, so the character is never hidden by them.

const SPEED: float = 6.4
const REVERSE_SPEED: float = 3.2
const ACCELERATION: float = 2.8
const TURN_RATE: float = 1.10
const HELM: Vector3 = Vector3(1.8, PortBuilder.FLOOR, 0.7)
## How far the roof and upper slab fade while exploring aboard.
const EXPLORE_FADE: float = 0.72

var heading: float = WorldLayout.BOAT_DOCK_YAW
var careiro_open: bool = false
var novo_open: bool = false
var ita_open: bool = false
var passengers: BoatPassengers = BoatPassengers.new()
var _stripe: MeshInstance3D
var _flag: MeshInstance3D
var _name_labels: Array[SignLabel] = []
var _speed: float = 0.0
var _visual: Node3D
var _parts: Dictionary[String, MeshInstance3D] = {}
var _wake: MeshInstance3D
var _fade_target: float = 0.0
var _time: float = 0.0


func _ready() -> void:
	_visual = Node3D.new()
	_visual.name = "Visual"
	add_child(_visual)
	_parts = BoatBuilder.build(_visual)
	passengers.name = "Passengers"
	_visual.add_child(passengers)
	for part_name: String in ["Roof", "UpperDeck"]:
		var material: StandardMaterial3D = MeshBuilder.paint().duplicate()
		material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		_parts[part_name].material_override = material
	for turn: int in [0, 2]:
		var out: float = 2.42 if turn == 0 else -2.42
		var label: SignLabel = SignLabel.create(MeshBuilder.facing(Vector3(1.3, 1.54, out), turn), PirateRace.NAMES[0], 0.33, Palette.BOAT_BLUE)
		_visual.add_child(label)
		_name_labels.append(label)
	apply_style(0)
	var wake_builder: MeshBuilder = MeshBuilder.new()
	BoatBuilder.wake(wake_builder)
	_wake = wake_builder.instance("Wake")
	var wake_material: StandardMaterial3D = MeshBuilder.paint().duplicate()
	wake_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_wake.material_override = wake_material
	_wake.visible = false
	add_child(_wake)
	restore(WorldLayout.BOAT_DOCK, WorldLayout.BOAT_DOCK_YAW)


func apply_style(style: int) -> void:
	if _visual == null:
		return
	if _stripe != null:
		_stripe.queue_free()
	if _flag != null:
		_flag.queue_free()
	var color: Color = PirateRace.COLOR_VALUES[clampi(style, 0, PirateRace.COLOR_VALUES.size() - 1)]
	var builder: MeshBuilder = MeshBuilder.new()
	for out: float in [2.38, -2.38]:
		builder.box(Vector3(1.3, 1.05, out), Vector3(13.5, 0.32, 0.08), color)
	_stripe = builder.instance("CustomStripe")
	_visual.add_child(_stripe)
	var flag_builder: MeshBuilder = MeshBuilder.new()
	flag_builder.box(Vector3(-8.6, 4.6, 0), Vector3(0.12, 2.4, 0.12), Palette.DARK_WOOD)
	flag_builder.box(Vector3(-7.9, 6.35, 0), Vector3(1.35, 0.65, 0.06), color)
	_flag = flag_builder.instance("CustomFlag")
	_visual.add_child(_flag)
	for label: SignLabel in _name_labels:
		label.text = PirateRace.NAMES[clampi(style, 0, PirateRace.NAMES.size() - 1)]
		label.modulate = color


func _process(delta: float) -> void:
	_time += delta
	# Gentle rocking and bobbing; a slight lean while turning under way.
	var lean: float = clampf(_speed / SPEED, -1.0, 1.0) * 0.02
	_visual.rotation.x = sin(_time * 0.7) * 0.012 + lean
	_visual.rotation.z = sin(_time * 0.53 + 1.3) * 0.006
	_visual.position.y = sin(_time * 0.9) * 0.035
	passengers.animate(delta, _time)
	for part_name: String in ["Roof", "UpperDeck"]:
		var material: StandardMaterial3D = _parts[part_name].material_override
		var alpha: float = move_toward(material.albedo_color.a, 1.0 - _fade_target, delta * 2.2)
		material.albedo_color.a = alpha
		material.transparency = (
			BaseMaterial3D.TRANSPARENCY_DISABLED if alpha > 0.99
			else BaseMaterial3D.TRANSPARENCY_ALPHA
		)
	var wake_strength: float = clampf(absf(_speed) / SPEED, 0.0, 1.0)
	_wake.visible = wake_strength > 0.06
	if _wake.visible:
		var wake_material: StandardMaterial3D = _wake.material_override
		wake_material.albedo_color.a = 0.18 + wake_strength * 0.55


## Aboard at the pier the roof fades for exploration; under way and from the
## pier the whole boat is solid. Mooring ropes only show while docked.
func set_aboard(aboard: bool, sailing: bool = false) -> void:
	_fade_target = EXPLORE_FADE if aboard and not sailing else 0.0
	_parts["MooringRopes"].visible = not sailing


## Fraction of full speed, for the water shader's hull wash.
func speed_fraction() -> float:
	return clampf(absf(_speed) / SPEED, 0.0, 1.0)


func spot() -> Vector2:
	return Vector2(position.x, position.z)


func helm_position() -> Vector3:
	return to_global(HELM)


func restore(at: Vector2, yaw: float) -> void:
	_speed = 0.0
	_set_pose(at, yaw)


func steer(input: Vector2, delta: float) -> void:
	var before: Vector2 = spot()
	var turn: float = wrapf(heading - input.x * TURN_RATE * delta, -PI, PI)
	# A turning hull can slide away from a bank to make room for its bow.
	before = WorldLayout.keep_boat_in_channel(before, turn, careiro_open, novo_open, ita_open)
	var forward: Vector2 = Vector2(sin(turn), cos(turn))
	var throttle: float = -input.y
	var limit: float = SPEED if throttle >= 0.0 else REVERSE_SPEED
	_speed = move_toward(_speed, throttle * limit, ACCELERATION * delta)
	var moved: Vector2 = WorldLayout.keep_boat_in_channel(before + forward * _speed * delta, turn, careiro_open, novo_open, ita_open)
	_speed = (moved - before).dot(forward) / delta
	_set_pose(moved, turn)


func _set_pose(at: Vector2, yaw: float) -> void:
	heading = yaw
	position = Vector3(at.x, WorldLayout.WATER_Y, at.y)
	# The hull was modelled pointing east (+x).
	rotation.y = yaw - WorldLayout.BOAT_DOCK_YAW
