class_name Vendor
extends Figure
## The market vendor who offers the challenge. Turns to whoever comes close.

const NOTICE_RANGE: float = 7.0


func _init() -> void:
	var look: FigureBuilder.Look = FigureBuilder.Look.new()
	look.shirt = Color("825370")
	look.trousers = Color("5b4636")
	look.skin = Palette.SKINS[4]
	look.has_apron = true
	look.has_headscarf = true
	look.tailored = true
	look.width = 1.23
	look.stature = 0.96
	look.sandal = Color("59382d")
	super(look)
	name = "Vendor"
	position = Vector3(WorldLayout.VENDOR.x, 0, WorldLayout.VENDOR.y)
	var body: StaticBody3D = StaticBody3D.new()
	body.collision_layer = NpcBody.CHARACTER_LAYER
	body.collision_mask = 0
	body.add_child(NpcBody.make_shape())
	add_child(body)


func _process(delta: float) -> void:
	var camera: Camera3D = get_viewport().get_camera_3d()
	if camera == null:
		return
	var player: Player = camera.owner as Player
	var heading: float = 0.0
	if player != null and player.position.distance_to(position) < NOTICE_RANGE:
		var toward: Vector3 = player.position - position
		heading = atan2(toward.x, toward.z)
	rotation.y = lerp_angle(rotation.y, heading, minf(1.0, delta * 5.0))
