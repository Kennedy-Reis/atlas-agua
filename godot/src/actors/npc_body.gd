class_name NpcBody
extends CharacterBody3D
## A street walker whose figure follows its collision body.

const CHARACTER_LAYER: int = 4
const STREET_MASK: int = 7
const RADIUS: float = 0.33
const HEIGHT: float = 1.6

var figure: Figure


func _init(look: FigureBuilder.Look, ready_made: int = -1) -> void:
	collision_layer = CHARACTER_LAYER
	collision_mask = STREET_MASK
	motion_mode = MOTION_MODE_FLOATING
	# Street routes are on the flat quay and inland ground.
	add_child(make_shape())
	var index: int = maxi(ready_made, 0)
	var figure_ready: KenneyFigure = KenneyFigure.new(
		KenneyFigure.SKINS[index % KenneyFigure.SKINS.size()], look.width, look.stature
	)
	if look.has_hat:
		figure_ready.add_hat(Color("e3c98a"))
	elif look.has_cap:
		figure_ready.add_hat(look.cap, true)
	figure = figure_ready
	add_child(figure)


static func make_shape() -> CollisionShape3D:
	var capsule: CapsuleShape3D = CapsuleShape3D.new()
	capsule.radius = RADIUS
	capsule.height = HEIGHT
	var collider: CollisionShape3D = CollisionShape3D.new()
	collider.shape = capsule
	collider.position.y = HEIGHT * 0.5 + 0.03
	return collider


func spot() -> Vector2:
	return Vector2(position.x, position.z)


func set_active(active: bool) -> void:
	visible = active
	collision_layer = CHARACTER_LAYER if active else 0


func move_on_street(motion: Vector2, delta: float) -> Vector2:
	velocity = Vector3(motion.x, 0.0, motion.y) / delta
	move_and_slide()
	return spot()
