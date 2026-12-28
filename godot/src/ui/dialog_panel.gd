class_name DialogPanel
extends PanelContainer
## Shows a DialogFlow at the bottom of the screen.

signal accepted
signal closed

const MAX_WIDTH: float = 860.0

var flow: DialogFlow

var _speaker: Label = UiKit.section_heading("")
var _line: Label = UiKit.label()
var _leave: Button
var _next: Button


func _ready() -> void:
	set_anchors_and_offsets_preset(
		Control.PRESET_BOTTOM_WIDE, Control.PRESET_MODE_MINSIZE, 24
	)
	grow_vertical = Control.GROW_DIRECTION_BEGIN
	var column: VBoxContainer = UiKit.column()
	add_child(column)
	column.add_child(_speaker)
	_line.custom_minimum_size.y = 80
	_line.accessibility_live = AccessibilityServer.LIVE_POLITE
	column.add_child(_line)
	var buttons: HBoxContainer = UiKit.row()
	column.add_child(buttons)
	_leave = UiKit.button("", closed.emit)
	_next = UiKit.primary(UiKit.button("", next))
	_next.name = "Next"
	buttons.add_child(_leave)
	buttons.add_child(_next)
	get_parent_control().resized.connect(_fit)
	_fit()
	hide()


func open(new_flow: DialogFlow) -> void:
	flow = new_flow
	_speaker.text = flow.speaker
	accessibility_name = _speaker.text
	_refresh()
	show()
	_next.grab_focus()


## Next line, or accepts the offer on the last one.
func next() -> void:
	if flow.advance():
		_refresh()
	elif flow.is_offer():
		accepted.emit()
	else:
		closed.emit()


func _refresh() -> void:
	_line.text = flow.current_line()
	# One way out per state: the last line keeps a single "Fechar".
	_leave.visible = flow.is_offer() or not flow.is_last()
	_leave.text = "Agora não" if flow.is_offer() else "Fechar"
	_next.text = flow.accept_label if flow.is_offer() else ("Fechar" if flow.is_last() else "Continuar")


func _fit() -> void:
	UiKit.fit_panel(self, MAX_WIDTH, 24.0)
