class_name UiKit
extends RefCounted
## Look and size of the interface. Sizes are in the 1152 x 648 base, where a phone
## in landscape shows about 0.6 CSS pixel per unit: 80 units is a 48 px target.

const TOUCH_HEIGHT: float = 80.0
const TEXT: int = 27
const SMALL: int = 23
const HEADING: int = 34

const DARK: Color = Color("0d221c")
const PANEL: Color = Color("0e231d")
const CARD: Color = Color("19372e")
const BUTTON: Color = Color("1d4a3e")
const BUTTON_HOVER: Color = Color("27614f")
const BUTTON_DISABLED: Color = Color("243d35")
const TEXT_DISABLED: Color = Color("c3cfc7")
const BUTTON_CORRECT: Color = Color("225c39")
const ACCENT: Color = Color("e5a93c")
const LIGHT: Color = Color("f6efe2")
const RIGHT: Color = Color("8fe0a4")
const WRONG: Color = Color("ffb59e")
const HINT: Color = Color("ffdf94")


static func theme() -> Theme:
	var built: Theme = Theme.new()
	built.default_font_size = TEXT
	built.set_color("font_color", "Label", LIGHT)
	built.set_stylebox("panel", "PanelContainer", box(PANEL, 18, 20))
	for state: String in ["font_color", "font_hover_color", "font_focus_color"]:
		built.set_color(state, "Button", LIGHT)
	built.set_color("font_pressed_color", "Button", DARK)
	built.set_color("font_hover_pressed_color", "Button", DARK)
	built.set_color("font_disabled_color", "Button", TEXT_DISABLED)
	built.set_stylebox("normal", "Button", box(BUTTON, 14, 14))
	built.set_stylebox("hover", "Button", box(BUTTON_HOVER, 14, 14))
	built.set_stylebox("pressed", "Button", box(ACCENT, 14, 14))
	built.set_stylebox("hover_pressed", "Button", box(ACCENT, 14, 14))
	built.set_stylebox("disabled", "Button", box(BUTTON_DISABLED, 14, 14))
	built.set_stylebox("focus", "Button", _focus(LIGHT, 2.0))
	return built


static func box(color: Color, radius: int, padding: float) -> StyleBoxFlat:
	var style: StyleBoxFlat = StyleBoxFlat.new()
	style.bg_color = color
	style.set_corner_radius_all(radius)
	style.set_content_margin_all(padding)
	return style


static func _focus(color: Color, outset: float) -> StyleBoxFlat:
	var style: StyleBoxFlat = box(Color.TRANSPARENT, 14, 14)
	style.set_border_width_all(3)
	style.border_color = color
	style.set_expand_margin_all(outset)
	return style


static func card(content: Control, padding: float = 10.0, highlighted: bool = false) -> PanelContainer:
	var panel: PanelContainer = PanelContainer.new()
	panel.add_theme_stylebox_override("panel", card_style(padding, highlighted))
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_child(content)
	return panel


static func card_style(padding: float, highlighted: bool = false) -> StyleBoxFlat:
	var style: StyleBoxFlat = box(CARD, 12, padding)
	if highlighted:
		style.set_border_width_all(2)
		style.border_color = ACCENT
	return style


static func chip(content: Label) -> PanelContainer:
	content.autowrap_mode = TextServer.AUTOWRAP_OFF
	var panel: PanelContainer = card(content, 5.0)
	panel.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	return panel


static func section_heading(text: String, font_size: int = SMALL) -> Label:
	return label(text, font_size, ACCENT)


static func fit_panel(panel: Control, max_width: float, edge: float) -> void:
	var parent: Control = panel.get_parent_control()
	var side: float = maxf(edge, (parent.size.x - max_width) * 0.5)
	panel.offset_left = side
	panel.offset_right = -side


static func label(text: String = "", font_size: int = TEXT, color: Color = LIGHT) -> Label:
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
	for state: String in ["font_color", "font_hover_color", "font_focus_color"]:
		node.add_theme_color_override(state, DARK)
	node.add_theme_stylebox_override("normal", box(ACCENT, 14, 14))
	node.add_theme_stylebox_override("hover", box(ACCENT.lightened(0.15), 14, 14))
	node.add_theme_stylebox_override("focus", _focus(DARK, -3.0))
	return node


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
