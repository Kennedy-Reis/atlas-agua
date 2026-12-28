class_name Game
extends Node3D
## Connects the rules, the world and the interface.

enum Mode { TITLE, WALKING, PAUSED, DIALOG, CHALLENGE }

const AUTOSAVE_SECONDS: float = 4.0
const LANDSCAPE_BASE: Vector2i = Vector2i(1152, 648)
const PORTRAIT_BASE: Vector2i = Vector2i(648, 1152)
## The 3D picture never has more lines than this on its short side.
const MAX_SHORT_SIDE: float = 1080.0

## Replaced by the tests before the scene enters the tree.
var store: SaveStore = SaveStore.new()
var state: SaveState
var mode: Mode = Mode.TITLE
var policy: QualityPolicy = QualityPolicy.new()

var hud: Hud = Hud.new()
var dialog: DialogPanel = DialogPanel.new()
var challenge: ChallengePanel = ChallengePanel.new()
var menu: MenuPanel = MenuPanel.new()
var diagnostics: DiagnosticsOverlay = DiagnosticsOverlay.new()

var _since_save: float = 0.0
var _action: String = Interactions.NONE

@onready var player: Player = $Player
@onready var streamer: ChunkStreamer = $Chunks
@onready var crowd: NpcCrowd = $People
@onready var base: BaseWorld = $Base
@onready var _screen: Control = $Interface/Screen


func _ready() -> void:
	state = store.read()
	_build_interface()
	_connect_signals()
	get_viewport().size_changed.connect(_fit_screen)
	_fit_screen()
	streamer.setup(base)
	policy.choose(state.quality_choice)
	_apply_quality()
	diagnostics.visible = state.diagnostics
	_place_player()
	_set_mode(Mode.TITLE)


func _process(delta: float) -> void:
	streamer.update_for(player.position.z)
	var ready_here: bool = streamer.is_ready_at(player.position.z)
	menu.set_ready_to_play(ready_here)
	if mode != Mode.PAUSED and not streamer.is_building() and policy.add_frame(delta):
		_apply_quality()
	if mode == Mode.WALKING:
		player.touch_input = hud.touch.direction
		_update_action()
		_since_save += delta
		if _since_save >= AUTOSAVE_SECONDS:
			save()
	diagnostics.measure(delta, streamer, policy, crowd.active_count())


func _physics_process(delta: float) -> void:
	if mode != Mode.PAUSED:
		crowd.step(delta, player.spot())


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed(&"toggle_diagnostics"):
		_set_diagnostics(not state.diagnostics)
	elif event.is_action_pressed(&"pause"):
		_go_back()
	elif event.is_action_pressed(&"interact"):
		if mode == Mode.WALKING:
			run_action()
		elif mode == Mode.DIALOG:
			dialog.next()


func _notification(what: int) -> void:
	match what:
		NOTIFICATION_WM_GO_BACK_REQUEST:
			if mode == Mode.TITLE:
				save()
				get_tree().quit()
			else:
				_go_back()
		NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_CLOSE_REQUEST:
			save()
		NOTIFICATION_APPLICATION_FOCUS_OUT:
			# Browsers close tabs without warning: this is the last safe moment.
			save()


func save() -> void:
	_since_save = 0.0
	if state == null or not is_node_ready():
		return
	if player.is_on_floor():
		state.position = player.position
		state.yaw = player.facing_yaw()
	var error: Error = store.write(state)
	if error != OK:
		push_warning("Could not save: %s" % error_string(error))


func start_walking() -> void:
	if streamer.is_ready_at(player.position.z):
		_set_mode(Mode.WALKING)
		if not state.dialog_done:
			hud.notify_player("Fale com o feirante na frente do Mercado.", 7.0)


## Runs what the action button offers at this moment.
func run_action() -> void:
	_update_action()
	match _action:
		Interactions.TALK:
			dialog.open(DialogFlow.new(state.challenge_done))
			_set_mode(Mode.DIALOG)
		Interactions.EMBARK:
			_set_aboard(true)
		Interactions.DISEMBARK:
			_set_aboard(false)


func reset_progress() -> void:
	var kept_choice: int = state.quality_choice
	var kept_diagnostics: bool = state.diagnostics
	var error: Error = store.erase()
	if error != OK:
		push_warning("Could not erase the save: %s" % error_string(error))
	state = SaveState.new()
	# Settings of the device are not progress.
	state.quality_choice = kept_choice
	state.diagnostics = kept_diagnostics
	_place_player()
	_set_mode(Mode.TITLE)


func _build_interface() -> void:
	_screen.theme = UiKit.theme()
	_screen.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for panel: Control in [hud, diagnostics, dialog, challenge, menu]:
		_screen.add_child(panel)


func _connect_signals() -> void:
	streamer.open_chunks_changed.connect(_on_chunks_changed)
	hud.touch.camera_dragged.connect(player.camera.drag)
	hud.pause_requested.connect(_set_mode.bind(Mode.PAUSED))
	hud.action_requested.connect(run_action)
	dialog.accepted.connect(_on_dialog_accepted)
	dialog.closed.connect(_on_dialog_closed)
	challenge.attempted.connect(save)
	challenge.completed.connect(_on_challenge_completed)
	challenge.closed.connect(_set_mode.bind(Mode.WALKING))
	menu.play_requested.connect(start_walking)
	menu.band_chosen.connect(_on_band_chosen)
	menu.quality_chosen.connect(_on_quality_chosen)
	menu.diagnostics_toggled.connect(_set_diagnostics)
	menu.reset_requested.connect(reset_progress)


func _set_mode(new_mode: Mode) -> void:
	mode = new_mode
	var walking: bool = mode == Mode.WALKING
	player.controls_enabled = walking
	player.touch_input = Vector2.ZERO
	hud.set_active(walking)
	dialog.visible = mode == Mode.DIALOG
	challenge.visible = mode == Mode.CHALLENGE
	menu.hide()
	if mode == Mode.TITLE or mode == Mode.PAUSED:
		menu.open(mode == Mode.TITLE, state, FileAccess.file_exists(store.path))
	if mode == Mode.PAUSED:
		save()


func _go_back() -> void:
	match mode:
		Mode.WALKING:
			_set_mode(Mode.PAUSED)
		Mode.PAUSED, Mode.CHALLENGE:
			_set_mode(Mode.WALKING)
		Mode.DIALOG:
			_on_dialog_closed()


func _update_action() -> void:
	_action = Interactions.available(player.spot(), state.aboard)
	hud.set_action(Interactions.prompt(_action))
	hud.set_place(WorldLayout.place_name(player.spot(), state.aboard))
	hud.minimap.track(player.spot(), player.facing_yaw())


func _on_dialog_accepted() -> void:
	state.dialog_done = true
	challenge.open(ChallengeSession.new(state.band, state.adaptive))
	_set_mode(Mode.CHALLENGE)
	save()


func _on_dialog_closed() -> void:
	# Reaching the offer counts as having heard the whole dialog.
	state.dialog_done = state.dialog_done or dialog.flow.is_offer()
	_set_mode(Mode.WALKING)
	save()


func _on_challenge_completed() -> void:
	state.challenge_done = true
	save()


func _on_band_chosen(band: String) -> void:
	state.band = GradeBands.normalize(band)
	save()


func _on_quality_chosen(choice: int) -> void:
	state.quality_choice = choice
	policy.choose(choice)
	_apply_quality()
	save()


func _set_diagnostics(shown: bool) -> void:
	state.diagnostics = shown
	diagnostics.visible = shown
	menu.set_diagnostics(shown)


func _on_chunks_changed(open_chunks: Array[int]) -> void:
	crowd.set_open_chunks(open_chunks, player.spot())
	_apply_detail_distance()
	_show_boat_deck()


func _place_player() -> void:
	player.teleport(state.position, state.yaw)
	crowd.set_open_chunks(streamer.ready_chunks(), player.spot(), true)
	player.camera.set_aboard(state.aboard)
	_show_boat_deck()


func _set_aboard(aboard: bool) -> void:
	state.aboard = aboard
	if aboard:
		player.teleport(WorldLayout.DECK_SPOT, PI / 2.0)
	else:
		player.teleport(WorldLayout.PIER_SPOT, PI)
	player.camera.set_aboard(aboard)
	_show_boat_deck()
	hud.notify_player("Bem-vindo a bordo!" if aboard else "De volta ao porto.", 2.5)
	state.position = player.position
	save()


func _show_boat_deck() -> void:
	var waterfront: MapChunk = streamer.get_chunk(WorldLayout.CHUNK_WATERFRONT)
	if waterfront != null:
		waterfront.set_boat_open(state.aboard)


func _apply_quality() -> void:
	var level: QualityPolicy.Level = policy.settings()
	_apply_resolution()
	base.set_view_distance(level.view_distance)
	player.camera.set_view_distance(level.view_distance)
	crowd.set_quality(level, player.spot())
	_apply_detail_distance()


func _apply_resolution() -> void:
	var window_size: Vector2i = get_window().size
	var short_side: float = maxf(1.0, minf(window_size.x, window_size.y))
	var cap: float = minf(1.0, MAX_SHORT_SIDE / short_side)
	get_viewport().scaling_3d_scale = policy.settings().resolution_scale * cap


func _apply_detail_distance() -> void:
	var distance: float = policy.settings().detail_distance
	for node: Node in get_tree().get_nodes_in_group(SignLabel.GROUP):
		var sign_label: SignLabel = node
		sign_label.visibility_range_end = distance


## Keeps text readable in portrait and clear of the camera notch.
func _fit_screen() -> void:
	var window: Window = get_window()
	var is_portrait: bool = window.size.y > window.size.x
	var wanted: Vector2i = PORTRAIT_BASE if is_portrait else LANDSCAPE_BASE
	if window.content_scale_size != wanted:
		window.content_scale_size = wanted
	_apply_resolution()
	if not OS.has_feature("mobile"):
		return
	var safe: Rect2i = DisplayServer.get_display_safe_area()
	var scale_factor: float = _screen.get_viewport_rect().size.x / maxf(1.0, window.size.x)
	_screen.offset_left = maxf(0.0, safe.position.x) * scale_factor
	_screen.offset_top = maxf(0.0, safe.position.y) * scale_factor
	_screen.offset_right = -maxf(0.0, window.size.x - safe.end.x) * scale_factor
	_screen.offset_bottom = -maxf(0.0, window.size.y - safe.end.y) * scale_factor
