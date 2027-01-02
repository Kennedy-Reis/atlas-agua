class_name KenneyFigure
extends Figure
## Ready-made adult-proportion character (Kenney Animated Characters
## Protagonists, CC0) with a locally painted fair skin: coloured shirt,
## bermuda and chinelo. The procedural figure stays hidden underneath so
## the crowd can treat both kinds the same way.

const MODEL: String = "res://assets/characters/walk.glb"
const SKINS: Array[String] = [
	"res://assets/characters/skins/feira-acai.png",
	"res://assets/characters/skins/feira-tucuma.png",
	"res://assets/characters/skins/feira-boi.png",
]
## Native height is about 3.77 units; 0.45 lands near 1.70 m.
const MODEL_SCALE: float = 0.45

var _player: AnimationPlayer
var _meshes: Array[MeshInstance3D] = []


func _init(variant: int) -> void:
	super(FigureBuilder.varied(variant), false)
	_model.visible = false
	var packed: PackedScene = load(MODEL)
	var inst: Node3D = packed.instantiate()
	inst.scale = Vector3.ONE * MODEL_SCALE
	add_child(inst)
	_apply_skin(inst, SKINS[variant % SKINS.size()])
	_player = _find_player(inst)
	if _player != null and _player.has_animation("Walk"):
		_player.get_animation("Walk").loop_mode = Animation.LOOP_LINEAR
		_player.play("Walk")
		_player.speed_scale = 0.0


func animate(_delta: float, speed: float) -> void:
	if _player == null:
		return
	# Walk clip matches the crowd pace; still figures hold the first pose.
	_player.speed_scale = clampf(speed * 1.1, 0.0, 1.6) if animated else 0.0


func set_animated(value: bool) -> void:
	animated = value
	if _player != null and not value:
		_player.speed_scale = 0.0


func set_draw_distance(distance: float) -> void:
	for mesh: MeshInstance3D in _meshes:
		mesh.visibility_range_end = distance


func _apply_skin(root: Node, skin_path: String) -> void:
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = load(skin_path)
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	var stack: Array[Node] = [root]
	while not stack.is_empty():
		var node: Node = stack.pop_back()
		if node is MeshInstance3D:
			var mesh := node as MeshInstance3D
			mesh.material_override = mat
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
