class_name Player
extends CharacterBody3D
## The explorer: walks relative to the camera with the keyboard or the joystick.

const SPEED: float = 5.2
const ACCELERATION: float = 26.0
const TURN_RATE: float = 11.0

## From the on-screen joystick; x to the right, y toward the camera.
var touch_input: Vector2 = Vector2.ZERO
var controls_enabled: bool = false
var boat: RiverBoat

var _figure: Figure

@onready var camera: FollowCamera = $FollowCamera


func _ready() -> void:
	var look: FigureBuilder.Look = FigureBuilder.Look.new()
	look.shirt = Color("e9a638")
	look.trousers = Color("2d6964")
	look.skin = Palette.SKINS[1]
	look.has_backpack = true
	look.has_hat = true
	look.tailored = true
	look.swing_arms = true
	look.has_uniform_stripes = true
	look.stripe = Color("eadbb6")
	look.sandal = Color("236aa5")
	_figure = Figure.new(look)
	add_child(_figure)


func _physics_process(delta: float) -> void:
	var wanted: Vector2 = _wanted_direction() if controls_enabled else Vector2.ZERO
	if boat != null:
		if controls_enabled:
			boat.steer(wanted, delta)
		position = boat.helm_position()
		_figure.rotation.y = boat.heading
		camera.follow_heading(boat.heading, delta * 3.0, true)
		_figure.animate(delta, 0.0)
		return
	var direction: Vector3 = Basis(Vector3.UP, camera.yaw) * Vector3(wanted.x, 0, wanted.y)
	var flat: Vector3 = Vector3(velocity.x, 0, velocity.z)
	flat = flat.move_toward(direction * SPEED, ACCELERATION * delta)
	var fall: float = 0.0 if is_on_floor() else velocity.y + get_gravity().y * delta
	velocity = Vector3(flat.x, fall, flat.z)
	move_and_slide()
	var speed: float = Vector2(velocity.x, velocity.z).length()
	if speed > 0.3 and wanted != Vector2.ZERO:
		var heading: float = atan2(direction.x, direction.z)
		_figure.rotation.y = lerp_angle(_figure.rotation.y, heading, minf(1.0, delta * TURN_RATE))
		camera.follow_heading(heading, delta * wanted.length())
	_figure.animate(delta, speed * 0.6)


func spot() -> Vector2:
	return Vector2(position.x, position.z)


func facing_yaw() -> float:
	return _figure.rotation.y


func teleport(to: Vector3, yaw: float) -> void:
	position = to
	velocity = Vector3.ZERO
	_figure.rotation.y = yaw
	camera.snap_behind(yaw)


func _wanted_direction() -> Vector2:
	var keys: Vector2 = Input.get_vector(&"move_left", &"move_right", &"move_forward", &"move_back")
	return (keys + touch_input).limit_length(1.0)
