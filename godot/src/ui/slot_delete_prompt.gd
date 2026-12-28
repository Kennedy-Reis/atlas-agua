class_name SlotDeletePrompt
extends VBoxContainer

signal confirmed
signal cancelled

var _question: Label = UiKit.label("", UiKit.SMALL, UiKit.WRONG)
var _back: Button


func _ready() -> void:
	add_theme_constant_override("separation", 6)
	add_child(_question)
	var buttons: HBoxContainer = UiKit.row()
	var confirm: Button = UiKit.button("Sim, apagar", confirmed.emit)
	confirm.name = "ConfirmDelete"
	UiKit.button_text(confirm, UiKit.WRONG)
	buttons.add_child(confirm)
	_back = UiKit.button("Voltar", cancelled.emit)
	_back.name = "CancelDelete"
	buttons.add_child(_back)
	add_child(buttons)
	confirm.accessibility_described_by_nodes = [confirm.get_path_to(_question)]
	_back.accessibility_described_by_nodes = [_back.get_path_to(_question)]
	hide()


func open(slot_id: int) -> void:
	_question.text = "Apagar a História %d para sempre?" % slot_id
	show()
	_back.grab_focus()
