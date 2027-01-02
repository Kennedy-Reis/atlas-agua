class_name KenneyFigure
extends Figure
## Ready-made adult-proportion character (Kenney Animated Characters
## Protagonists, CC0) wearing a locally painted Amazonian skin: coloured
## shirt, bermuda and chinelo, aprons and scarves for the named vendors.
## Walk and Idle clips come from the same pack; the idle clip is retargeted
## onto the walk model because both files share one skeleton.
##
## Animation is the expensive part on a phone, so a figure pauses its
## player when the camera is beyond its draw distance, and the low quality
## level freezes everybody in a neutral idle pose.

const SKINS: Array[String] = [
	"feira-acai", "feira-tucuma", "feira-boi", "feira-azul", "feira-verde",
	"feira-amarela", "feira-rio", "feira-rosa", "feira-branca", "feira-terra",
]
## Native height is about 3.77 units; 0.45 lands near 1.70 m.
const MODEL_SCALE: float = 0.45
const WALK_THRESHOLD: float = 0.22
const PAUSE_CHECK_SECONDS: float = 0.3

var _player: AnimationPlayer
var _skeleton: Skeleton3D
var _meshes: Array[MeshInstance3D] = []
var _clip: StringName = &"Idle"
var _draw_distance: float = 130.0
var _pause_timer: float = 0.0
var _far: bool = false
var _still: bool = true


## `skin` is a file name under assets/characters/skins, without extension.
## Width and stature vary the same body so a crowd is not ten clones.
func _init(skin: String, width: float = 1.0, stature: float = 1.0, floor_shadow: bool = true) -> void:
	super(FigureBuilder.varied(0), false, false)
	var inst: Node3D = _load_model()
	inst.scale = Vector3(MODEL_SCALE * width, MODEL_SCALE * stature, MODEL_SCALE * width)
	add_child(inst)
	_apply_skin(inst, "res://assets/characters/skins/%s.png" % skin)
	_skeleton = _find_skeleton(inst)
	_player = _find_player(inst)
	if _player != null:
		for clip: StringName in [&"Walk", &"Idle"]:
			if _player.has_animation(clip):
				_player.get_animation(clip).loop_mode = Animation.LOOP_LINEAR
		_player.play(&"Idle")
		# Stagger the idle phase so neighbours do not breathe in sync.
		_player.seek(fposmod(float(hash(skin)) * 0.137, 1.0), true)
	if floor_shadow:
		_shadow = _part(Figure._shadow_disc(), Vector3(0, 0.035, 0))
		_shadow.scale = Vector3(0.95, 1.0, 0.95)
	_pause_timer = fposmod(float(hash(skin)) * 0.031, PAUSE_CHECK_SECONDS)


## Straw hat or cap riding the head bone. The mesh is built in model
## units, so it scales with the figure.
func add_hat(color: Color, cap: bool = false) -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	if cap:
		builder.prism(Vector3(0, 0.78, 0), 0.46, 0.34, 0.34, 10, color)
		builder.box(Vector3(0, 0.74, 0.52), Vector3(0.62, 0.07, 0.5), color)
	else:
		builder.prism(Vector3(0, 0.80, 0), 0.72, 0.66, 0.07, 12, color)
		builder.prism(Vector3(0, 0.85, 0), 0.44, 0.36, 0.34, 12, color)
		builder.prism(Vector3(0, 0.86, 0), 0.46, 0.45, 0.13, 12, Palette.MOSAIC_RED)
	_attach(builder, &"Head")


## School backpack riding the chest bone, behind the torso.
func add_backpack(color: Color) -> void:
	var builder: MeshBuilder = MeshBuilder.new()
	builder.box(Vector3(0, -0.55, -0.62), Vector3(0.85, 1.05, 0.42), color, true)
	builder.box(Vector3(0, -0.30, -0.88), Vector3(0.6, 0.55, 0.14), color.darkened(0.18), true)
	builder.box(Vector3(0, 0.42, -0.62), Vector3(0.5, 0.12, 0.3), color.darkened(0.1), true)
	_attach(builder, &"Chest")


func animate(_delta: float, speed: float) -> void:
	_still = speed <= WALK_THRESHOLD
	if _player == null or _far:
		return
	if not animated:
		_freeze()
		return
	if _still:
		_play(&"Idle", 1.0)
	else:
		_play(&"Walk", clampf(speed * 1.05, 0.55, 2.3))


func set_animated(value: bool) -> void:
	animated = value
	if _player == null:
		return
	if value:
		if not _far:
			_player.active = true
			_play(&"Idle" if _still else &"Walk", 1.0)
	else:
		_freeze()


func set_draw_distance(distance: float) -> void:
	_draw_distance = distance
	for mesh: MeshInstance3D in _meshes:
		mesh.visibility_range_end = distance
	if _shadow != null:
		_shadow.visibility_range_end = distance


func _process(delta: float) -> void:
	_pause_timer -= delta
	if _pause_timer > 0.0 or _player == null:
		return
	_pause_timer = PAUSE_CHECK_SECONDS
	var camera: Camera3D = get_viewport().get_camera_3d()
	if camera == null:
		return
	var limit: float = _draw_distance + 12.0
	var far: bool = camera.global_position.distance_squared_to(global_position) > limit * limit
	if far == _far:
		return
	_far = far
	# A paused player costs nothing; visibility alone does not stop it.
	_player.active = not far and animated
	if not far and animated:
		_play(_clip, _player.speed_scale)


func _play(clip: StringName, speed_scale: float) -> void:
	if _clip != clip or not _player.is_playing():
		_clip = clip
		_player.play(clip, 0.18)
	_player.speed_scale = speed_scale


func _freeze() -> void:
	if _clip != &"Idle":
		_clip = &"Idle"
		_player.play(&"Idle")
	_player.seek(0.25, true)
	_player.active = false


func _attach(builder: MeshBuilder, bone: StringName) -> void:
	if _skeleton == null:
		return
	var attachment: BoneAttachment3D = BoneAttachment3D.new()
	attachment.bone_name = bone
	_skeleton.add_child(attachment)
	var node: MeshInstance3D = builder.instance("Accessory")
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	node.visibility_range_end = _draw_distance
	attachment.add_child(node)
	_meshes.append(node)


func _apply_skin(root: Node, skin_path: String) -> void:
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = _load_skin(skin_path)
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	mat.roughness = 0.9
	var stack: Array[Node] = [root]
	while not stack.is_empty():
		var node: Node = stack.pop_back()
		if node is MeshInstance3D:
			var mesh := node as MeshInstance3D
			mesh.material_override = mat
			# The contact disc grounds the figure; real shadows stay for
			# buildings, which keeps the high level affordable.
			mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			_meshes.append(mesh)
		for child: Node in node.get_children():
			stack.append(child)


func _find_player(node: Node) -> AnimationPlayer:
	if node is AnimationPlayer:
		return node as AnimationPlayer
	for child: Node in node.get_children():
		var found := _find_player(child)
		if found != null:
			return found
	return null


func _find_skeleton(node: Node) -> Skeleton3D:
	if node is Skeleton3D:
		return node as Skeleton3D
	for child: Node in node.get_children():
		var found := _find_skeleton(child)
		if found != null:
			return found
	return null


## Assets ship as base64 parts (the repository write path is text-only);
## they are decoded once here. See docs/visual-assets.md.
static var _model_cache: Node3D
static var _skin_cache: Dictionary = {}


func _read_parts(base_path: String) -> PackedByteArray:
	var text: String = ""
	for i: int in 16:
		var part: String = "res://%s.b64part%d" % [base_path, i]
		if not FileAccess.file_exists(part):
			break
		text += FileAccess.get_file_as_string(part)
	return Marshalls.base64_to_raw(text)


func _load_glb(base_path: String) -> Node3D:
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	doc.append_from_buffer(_read_parts(base_path), "", state)
	return doc.generate_scene(state) as Node3D


func _load_model() -> Node3D:
	if _model_cache == null:
		_model_cache = _load_glb("assets/characters/walk.glb")
		var player: AnimationPlayer = _find_player(_model_cache)
		var idle_scene: Node3D = _load_glb("assets/characters/idle.glb")
		var idle_player: AnimationPlayer = _find_player(idle_scene)
		if player != null and idle_player != null and idle_player.has_animation("Idle"):
			var library: AnimationLibrary = player.get_animation_library("")
			library.add_animation("Idle", idle_player.get_animation("Idle"))
		idle_scene.free()
	return _model_cache.duplicate() as Node3D


func _load_skin(skin_path: String) -> Texture2D:
	if _skin_cache.has(skin_path):
		return _skin_cache[skin_path]
	var image := Image.new()
	image.load_png_from_buffer(_read_parts(skin_path.trim_prefix("res://")))
	var texture := ImageTexture.create_from_image(image)
	_skin_cache[skin_path] = texture
	return texture
