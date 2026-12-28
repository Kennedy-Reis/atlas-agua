class_name UiKit
extends RefCounted
## Look and size of the interface. Sizes are in the 1152 x 648 base, where a phone
## in landscape shows about 0.6 CSS pixel per unit: 80 units is a 48 px target.

const TOUCH_HEIGHT: float = 80.0
const TEXT: int = 27
const SMALL: int = 23
const HEADING: int = 34
const HUD_SMALL: int = 19
const HUD_TINY: int = 18

const TEXT_COLOR: Color = Color("09241c")
const PANEL: Color = Color("f8f0dc")
const CARD: Color = Color("efe3c8")
const SURFACE_BORDER: Color = Color("c2b292")
const BUTTON: Color = Color("e7dbc0")
const BUTTON_HOVER: Color = Color("d9c9a8")
const BUTTON_BORDER: Color = Color("74674e")
const BUTTON_PRESSED: Color = Color("b8c4af")
const BUTTON_HOVER_PRESSED: Color = Color("b0bda7")
const PRESSED_BORDER: Color = Color("395b4a")
const BUTTON_DISABLED: Color = Color("e9e1d2")
const TEXT_DISABLED: Color = Color("31473f")
const BUTTON_CORRECT: Color = Color("215437")
const TEXT_CORRECT: Color = Color("f6efe2")
const ACCENT: Color = Color("e8ad42")
const ACCENT_HOVER: Color = Color("f0bb59")
const HEADING_COLOR: Color = Color("6f4a00")
const HINT: Color = Color("5f4300")
const RIGHT: Color = Color("14532d")
const WRONG: Color = Color("7f2812")

const HUD_DARK: Color = Color("0d221c")
const HUD_PANEL: Color = Color("0e231d")
const HUD_CARD: Color = Color("19372e")
const HUD_BUTTON: Color = Color("1d4a3e")
const HUD_BUTTON_HOVER: Color = Color("27614f")
const HUD_TEXT: Color = Color("f6efe2")
const HUD_ACCENT: Color = Color("e5a93c")
const HUD_HINT: Color = Color("ffdf94")
const HUD_RIGHT: Color = Color("8fe0a4")

const BUTTON_TEXT_STATES: Array[StringName] = [
	&"font_color", &"font_hover_color", &"font_focus_color",
	&"font_pressed_color", &"font_hover_pressed_color",
]


static func theme() -> Theme:
	var built: Theme = Theme.new()
	built.default_font_size = TEXT
	built.set_color("font_color", "Label", TEXT_COLOR)
	built.set_stylebox("panel", "PanelContainer", panel_style(20))
	for state: StringName in BUTTON_TEXT_STATES:
		built.set_color(state, "Button", TEXT_COLOR)
	built.set_color("font_disabled_color", "Button", TEXT_DISABLED)
	built.set_stylebox("normal", "Button", box(BUTTON, 14, 14, BUTTON_BORDER, 1))
	built.set_stylebox("hover", "Button", box(BUTTON_HOVER, 14, 14, BUTTON_BORDER, 1))
	built.set_stylebox("pressed", "Button", box(BUTTON_PRESSED, 14, 14, PRESSED_BORDER, 3))
	built.set_stylebox(
		"hover_pressed", "Button", box(BUTTON_HOVER_PRESSED, 14, 14, PRESSED_BORDER, 3)
	)
	built.set_stylebox("disabled", "Button", box(BUTTON_DISABLED, 14, 14))
	built.set_stylebox("focus", "Button", _focus(TEXT_COLOR, -5.0))
	return built


static func box(
	color: Color, radius: int, padding: float, border: Color = Color.TRANSPARENT, width: int = 0
) -> StyleBoxFlat:
	var style: StyleBoxFlat = StyleBoxFlat.new()
	style.bg_color = color
	style.set_corner_radius_all(radius)
	style.set_content_margin_all(padding)
	style.set_border_width_all(width)
	style.border_color = border
	return style


static func _focus(color: Color, outset: float) -> StyleBoxFlat:
	var style: StyleBoxFlat = box(Color.TRANSPARENT, 14, 14, color, 3)
	style.set_expand_margin_all(outset)
	return style


static func panel_style(padding: float) -> StyleBoxFlat:
	return box(PANEL, 18, padding, SURFACE_BORDER, 1)


static func card(content: Control, padding: float = 10.0) -> PanelContainer:
	return _card(content, card_style(padding))


static func _card(content: Control, style: StyleBoxFlat) -> PanelContainer:
	var panel: PanelContainer = PanelContainer.new()
	panel.add_theme_stylebox_override("panel", style)
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_child(content)
	return panel


static func card_style(padding: float, highlighted: bool = false) -> StyleBoxFlat:
	if highlighted:
		return box(CARD, 12, padding, ACCENT, 2)
	return box(CARD, 12, padding, SURFACE_BORDER, 1)


static func hud_card(content: Control, padding: float) -> PanelContainer:
	return _card(content, box(HUD_CARD, 12, padding))


static func hud_chip(content: Label) -> PanelContainer:
	content.autowrap_mode = TextServer.AUTOWRAP_OFF
	var panel: PanelContainer = hud_card(content, 5.0)
	panel.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	return panel


static func section_heading(text: String, font_size: int = SMALL) -> Label:
	return label(text, font_size, HEADING_COLOR)


static func fit_panel(panel: Control, max_width: float, edge: float) -> void:
	var parent: Control = panel.get_parent_control()
	var side: float = maxf(edge, (parent.size.x - max_width) * 0.5)
	panel.offset_left = side
	panel.offset_right = -side


static func label(text: String = "", font_size: int = TEXT, color: Color = TEXT_COLOR) -> Label:
	var node: Label = Label.new()
	node.text = text
	node.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	node.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	node.add_theme_font_size_override("font_size", font_size)
	node.add_theme_color_override("font_color", color)
	return node


static func button(text: String, action: Callable) -> Button:
	var node: Button = Button.new()
	node.text = text
	node.custom_minimum_size = Vector2(TOUCH_HEIGHT, TOUCH_HEIGHT)
	node.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	node.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	node.pressed.connect(action)
	return node


## The button that moves the game forward.
static func primary(node: Button) -> Button:
	node.add_theme_stylebox_override("normal", box(ACCENT, 14, 14))
	node.add_theme_stylebox_override("hover", box(ACCENT_HOVER, 14, 14))
	node.add_theme_stylebox_override("pressed", box(ACCENT, 14, 14, TEXT_COLOR, 2))
	node.add_theme_stylebox_override("hover_pressed", box(ACCENT_HOVER, 14, 14, TEXT_COLOR, 2))
	node.add_theme_stylebox_override("focus", _focus(TEXT_COLOR, -3.0))
	return node


static func button_text(node: Button, color: Color) -> void:
	for state: StringName in BUTTON_TEXT_STATES:
		node.add_theme_color_override(state, color)


static func hud_button(node: Button) -> void:
	button_text(node, HUD_TEXT)
	node.add_theme_stylebox_override("normal", box(HUD_BUTTON, 14, 14))
	node.add_theme_stylebox_override("hover", box(HUD_BUTTON_HOVER, 14, 14))
	var pressed: StyleBoxFlat = box(HUD_CARD, 14, 14, HUD_TEXT, 2)
	node.add_theme_stylebox_override("pressed", pressed)
	node.add_theme_stylebox_override("hover_pressed", pressed)


## One choice of a group; `choose` runs when the player picks it.
static func option(text: String, group: ButtonGroup, choose: Callable) -> Button:
	var node: Button = button(text, choose)
	node.toggle_mode = true
	node.button_group = group
	return node


static func row(gap: int = 12) -> HBoxContainer:
	var node: HBoxContainer = HBoxContainer.new()
	node.add_theme_constant_override("separation", gap)
	return node


static func column(gap: int = 12) -> VBoxContainer:
	var node: VBoxContainer = VBoxContainer.new()
	node.add_theme_constant_override("separation", gap)
	node.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return node


## Vertical scroll for a body that may not fit on a small screen.
static func scroll(content: Control) -> ScrollContainer:
	var node: ScrollContainer = ScrollContainer.new()
	node.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	node.follow_focus = true
	node.size_flags_vertical = Control.SIZE_EXPAND_FILL
	node.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	content.size_flags_vertical = Control.SIZE_EXPAND_FILL
	node.add_child(content)
	return node
