class_name Hud
extends Control
## What stays on screen during the walk: place, minimap and controls.

signal pause_requested
signal action_requested

const EDGE: float = 18.0
const TOP_ROW: float = 112.0

var touch: TouchControls = TouchControls.new()
var minimap: Minimap = Minimap.new()

var _place: Label
var _place_panel: PanelContainer
var _action: TouchButton
var _pause: TouchButton
var _notice: Label
var _notice_panel: PanelContainer
var _notice_left: float = 0.0


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(touch)

	_place = UiKit.label("", UiKit.SMALL)
	_place.autowrap_mode = TextServer.AUTOWRAP_OFF
	_place_panel = _panel(_place)
	_place_panel.position = Vector2(EDGE, EDGE)

	_notice = UiKit.label("", UiKit.SMALL, UiKit.HINT)
	_notice.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_notice.custom_minimum_size.x = 460
	_notice_panel = _panel(_notice)
	_notice_panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	_notice_panel.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_notice_panel.hide()

	_pause = _corner_button("Pausa", Vector2(150, UiKit.TOUCH_HEIGHT))
	_pause.set_anchors_and_offsets_preset(
		Control.PRESET_TOP_RIGHT, Control.PRESET_MODE_KEEP_SIZE, roundi(EDGE)
	)
	_pause.activated.connect(pause_requested.emit)

	minimap.size = Minimap.SIZE
	add_child(minimap)
	minimap.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT, Control.PRESET_MODE_KEEP_SIZE)
	minimap.position += Vector2(-EDGE, TOP_ROW)
	resized.connect(_fit_notice)
	_fit_notice()

	_action = _corner_button("", Vector2(270, 104))
	UiKit.primary(_action)
	_action.set_anchors_and_offsets_preset(
		Control.PRESET_BOTTOM_RIGHT, Control.PRESET_MODE_KEEP_SIZE, 44
	)
	_action.activated.connect(action_requested.emit)
	_action.hide()


func _process(delta: float) -> void:
	if _notice_left > 0.0:
		_notice_left -= delta
		_notice_panel.visible = _notice_left > 0.0


func set_active(active: bool) -> void:
	visible = active
	touch.set_enabled(active)


func set_place(text: String) -> void:
	if _place.text != text:
		_place.text = text
		_place_panel.reset_size()


## An empty text hides the button.
func set_action(text: String) -> void:
	_action.visible = text != ""
	var with_key: String = text
	if text != "" and not DisplayServer.is_touchscreen_available():
		with_key = "%s (E)" % text
	if _action.text != with_key:
		_action.text = with_key


func action_text() -> String:
	return _action.text if _action.visible else ""


func notify_player(text: String, seconds: float = 4.0) -> void:
	_notice.text = text
	_notice_left = seconds
	_notice_panel.show()


func _fit_notice() -> void:
	var notice_width: float = _notice_panel.get_combined_minimum_size().x
	var map_left: float = size.x - EDGE - Minimap.SIZE.x
	var fits: bool = (size.x + notice_width) * 0.5 + EDGE <= map_left
	_notice_panel.offset_top = TOP_ROW if fits else TOP_ROW + Minimap.SIZE.y + EDGE


func _panel(content: Control) -> PanelContainer:
	var panel: PanelContainer = PanelContainer.new()
	panel.add_theme_stylebox_override("panel", UiKit.box(Color(UiKit.DARK, 0.72), 12, 12))
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_child(content)
	add_child(panel)
	return panel


func _corner_button(text: String, button_size: Vector2) -> TouchButton:
	var button: TouchButton = TouchButton.new()
	button.text = text
	button.custom_minimum_size = button_size
	button.size = button_size
	add_child(button)
	return button
