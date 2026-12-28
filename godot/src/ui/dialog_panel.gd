class_name DialogPanel
extends PanelContainer
## Shows a DialogFlow at the bottom of the screen.

signal accepted
signal closed

var flow: DialogFlow

var _speaker: Label = UiKit.label("", UiKit.SMALL, UiKit.ACCENT)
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
	column.add_child(_line)
	var buttons: HBoxContainer = UiKit.row()
	column.add_child(buttons)
	_leave = UiKit.button("", closed.emit)
	_next = UiKit.primary(UiKit.button("", next))
	buttons.add_child(_leave)
	buttons.add_child(_next)
	hide()


func open(new_flow: DialogFlow) -> void:
	flow = new_flow
	_speaker.text = DialogFlow.SPEAKER
	_refresh()
	show()


## Next line, or accepts the offer on the last one.
func next() -> void:
	if flow.advance():
		_refresh()
	else:
		accepted.emit()


func _refresh() -> void:
	_line.text = flow.current_line()
	_leave.text = "Agora não" if flow.is_offer() else "Fechar"
	_next.text = "Aceitar o desafio" if flow.is_offer() else "Continuar"
