class_name BandPicker
extends HBoxContainer

signal chosen(band: String)

var _buttons: Dictionary[String, Button] = {}


func _ready() -> void:
	add_theme_constant_override("separation", 12)
	var group: ButtonGroup = ButtonGroup.new()
	for band: String in GradeBands.ALL:
		var caption: String = "%s\n%s" % [GradeBands.LABELS[band], GradeBands.FOCUS[band]]
		var button: Button = UiKit.option(caption, group, chosen.emit.bind(band))
		button.name = "Band%d" % (GradeBands.ALL.find(band) + 1)
		button.add_theme_font_size_override("font_size", UiKit.SMALL)
		_buttons[band] = button
		add_child(button)


func select(band: String) -> void:
	_buttons[band].set_pressed_no_signal(true)
