class_name Hud
extends Control
## What stays on screen during the walk: place, minimap and controls.
## Clean-gameplay principle: icons and short labels only; full text is
## transient (notices), on demand (mission panel) or content (dialogs).

signal pause_requested
signal action_requested
signal radio_requested

const EDGE: float = 12.0
const TOP_ROW: float = 100.0
const STRIP_TOP: float = 56.0
const ACTION_FONT: int = 22
const WIDE_NOTICE_WIDTH: float = 1136.0

var touch: TouchControls = TouchControls.new()
var minimap: Minimap = Minimap.new()
var expedition_strip: ExpeditionStrip = ExpeditionStrip.new()
var diagnostics: DiagnosticsOverlay = DiagnosticsOverlay.new()
var notice_panel: PanelContainer

var _place: Label
var _place_panel: PanelContainer
var _action: TouchButton
var _pause: TouchButton
var _radio: TouchButton
var _radio_icon: HudIcon
var _notice: Label
var _notice_left: float = 0.0
var _notice_low: bool = false


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(touch)

	_place = UiKit.label("", UiKit.HUD_SMALL, UiKit.HUD_TEXT)
	_place.autowrap_mode = TextServer.AUTOWRAP_OFF
	_place.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	_place_panel = UiKit.hud_card(_place, 6.0)
	add_child(_place_panel)
	_place_panel.position = Vector2(EDGE, EDGE)

	add_child(expedition_strip)
	expedition_strip.position = Vector2(EDGE, STRIP_TOP)
	expedition_strip.resized.connect(_fit)

	_notice = UiKit.label("", UiKit.HUD_SMALL, UiKit.HUD_HINT)
	_notice.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_notice.accessibility_live = AccessibilityServer.LIVE_POLITE
	notice_panel = UiKit.hud_card(_notice, 8.0)
	add_child(notice_panel)
	notice_panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	notice_panel.hide()
	add_child(diagnostics)
	diagnostics.resized.connect(_fit_diagnostics)
	notice_panel.resized.connect(_fit_diagnostics)
	notice_panel.visibility_changed.connect(_fit_diagnostics)

	_pause = _corner_button("", Vector2(UiKit.TOUCH_HEIGHT, UiKit.TOUCH_HEIGHT))
	_pause.tooltip_text = "Pausa"
	_pause.accessibility_name = "Pausa"
	var pause_icon: HudIcon = HudIcon.new(HudIcon.Kind.PAUSE, UiKit.HUD_TEXT)
	pause_icon.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_pause.add_child(pause_icon)
	UiKit.hud_button(_pause)
	_pause.set_anchors_and_offsets_preset(
		Control.PRESET_TOP_RIGHT, Control.PRESET_MODE_KEEP_SIZE, roundi(EDGE)
	)
	_pause.activated.connect(pause_requested.emit)

	_radio = _corner_button("", Vector2(UiKit.TOUCH_HEIGHT, UiKit.TOUCH_HEIGHT))
	_radio.name = "BoatRadio"
	_radio.focus_mode = Control.FOCUS_ALL
	UiKit.hud_button(_radio)
	_radio.set_anchors_and_offsets_preset(
		Control.PRESET_TOP_RIGHT, Control.PRESET_MODE_KEEP_SIZE, roundi(EDGE)
	)
	_radio.position.x -= UiKit.TOUCH_HEIGHT + 8.0
	_radio_icon = HudIcon.new(HudIcon.Kind.RADIO_OFF, UiKit.HUD_TEXT)
	_radio.add_child(_radio_icon)
	_radio_icon.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 21)
	_radio.activated.connect(radio_requested.emit)
	_radio.hide()

	minimap.size = Minimap.SIZE
	add_child(minimap)
	minimap.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT, Control.PRESET_MODE_KEEP_SIZE)
	minimap.position += Vector2(-EDGE, TOP_ROW)
	resized.connect(_fit)
	_fit()

	_action = _corner_button("", Vector2(300, UiKit.TOUCH_HEIGHT))
	UiKit.primary(_action)
	# The label wraps and the button grows; it never truncates.
	_action.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_action.clip_text = false
	_action.text_overrun_behavior = TextServer.OVERRUN_NO_TRIMMING
	_action.add_theme_font_size_override("font_size", ACTION_FONT)
	_action.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	_fit_action()
	_action.activated.connect(action_requested.emit)
	_action.hide()


func _process(delta: float) -> void:
	# The strip hugs its objective; refit when the text changes length.
	var wanted: float = expedition_strip.preferred_width(
		minf(520.0, size.x - Minimap.SIZE.x - EDGE * 3.0)
	)
	if absf(expedition_strip.size.x - wanted) > 1.0:
		expedition_strip.size.x = wanted
	var wanted_height: float = expedition_strip.get_combined_minimum_size().y
	if absf(expedition_strip.size.y - wanted_height) > 1.0:
		expedition_strip.size.y = wanted_height
	if _notice_left > 0.0:
		_notice_left -= delta
		notice_panel.visible = _notice_left > 0.0


func set_active(active: bool) -> void:
	visible = active
	touch.set_enabled(active)


func set_place(text: String) -> void:
	if _place.text != text:
		_place.text = text
		_fit_place()


func set_radio(aboard: bool, station: String, enabled: bool, loading: bool) -> void:
	_radio.visible = aboard
	var caption: String = "Rádio do barco: %s. Trocar estação" % station
	if loading:
		caption = "Rádio do barco: carregando %s… Trocar estação" % station
	_radio.tooltip_text = caption
	_radio.accessibility_name = caption
	_radio_icon.kind = HudIcon.Kind.RADIO if enabled else HudIcon.Kind.RADIO_OFF
	_radio_icon.tint = UiKit.HUD_ACCENT if enabled else UiKit.HUD_TEXT


## An empty text hides the button.
func set_action(text: String) -> void:
	_action.visible = text != ""
	var with_key: String = text
	if text != "" and not DisplayServer.is_touchscreen_available():
		with_key = "%s (E)" % text
	if _action.text != with_key:
		_action.text = with_key
		_fit_action()


func action_text() -> String:
	return _action.text if _action.visible else ""


func notify_player(text: String, seconds: float = 4.0, low: bool = false) -> void:
	_notice.text = text
	_notice_left = seconds
	_notice_low = low
	_fit_notice()
	notice_panel.show()


func clear_notice() -> void:
	_notice_left = 0.0
	notice_panel.hide()


func _fit() -> void:
	expedition_strip.size.x = expedition_strip.preferred_width(
		minf(520.0, size.x - Minimap.SIZE.x - EDGE * 3.0)
	)
	_fit_action()
	_fit_place()
	_fit_notice()


func _fit_place() -> void:
	var font: Font = _place.get_theme_font("font")
	var text_width: float = font.get_string_size(
		_place.text, HORIZONTAL_ALIGNMENT_LEFT, -1, UiKit.HUD_SMALL
	).x
	_place_panel.size.x = minf(text_width + 12.0, expedition_strip.size.x)


func _fit_notice() -> void:
	var font: Font = _notice.get_theme_font("font")
	var text_width: float = font.get_string_size(_notice.text, HORIZONTAL_ALIGNMENT_LEFT, -1, UiKit.HUD_SMALL).x
	var width: float = minf(text_width + 26.0, minf(380.0, size.x - EDGE * 2.0))
	var top: float = _notice_top(width)
	if _notice_low and size.x >= WIDE_NOTICE_WIDTH:
		top = size.y - 160.0
	notice_panel.offset_left = -width * 0.5
	notice_panel.offset_right = width * 0.5
	notice_panel.offset_top = top
	notice_panel.offset_bottom = top
	_fit_diagnostics()


func _fit_diagnostics() -> void:
	var top: float = notice_panel.position.y
	if _notice_low and size.x >= WIDE_NOTICE_WIDTH:
		top = _notice_top(diagnostics.size.x)
	elif notice_panel.visible:
		top += notice_panel.size.y + 12.0
	diagnostics.position = Vector2((size.x - diagnostics.size.x) * 0.5, top)


func _notice_top(width: float) -> float:
	var top: float = STRIP_TOP + expedition_strip.size.y + EDGE
	if (size.x + width) * 0.5 + EDGE > size.x - EDGE - Minimap.SIZE.x:
		top = maxf(top, TOP_ROW + Minimap.SIZE.y + EDGE)
	return top


## Sizes the action button to its wrapped label, inside the screen.
func _fit_action() -> void:
	if _action == null or size.x <= 0.0:
		return
	var width: float = minf(340.0, size.x - EDGE * 2.0)
	var font: Font = _action.get_theme_font("font")
	var text_height: float = font.get_multiline_string_size(
		_action.text, HORIZONTAL_ALIGNMENT_CENTER, width - 28.0, ACTION_FONT
	).y
	var height: float = clampf(text_height + 28.0, UiKit.TOUCH_HEIGHT, 168.0)
	_action.offset_left = -width - 24.0
	_action.offset_right = -24.0
	_action.offset_top = -height - 24.0
	_action.offset_bottom = -24.0


func _corner_button(text: String, button_size: Vector2) -> TouchButton:
	var button: TouchButton = TouchButton.new()
	button.text = text
	button.custom_minimum_size = button_size
	button.size = button_size
	add_child(button)
	return button
