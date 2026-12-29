class_name ChapterQuestionPanel
extends PanelContainer
## Shows world questions one at a time: options, explanation on a mistake,
## retry without punishment, then onward. A question whose correct index is
## -1 accepts any choice, such as registering a forecast.

signal completed(choices: Array[int])
signal closed

const NARROW_WIDTH: float = 800.0

var choices: Array[int] = []

var _questions: Array[Dictionary] = []
var _index: int = 0
var _solved: bool = false
var _title: Label = UiKit.section_heading("", UiKit.HEADING)
var _intro: Label = UiKit.label("", UiKit.SMALL)
var _step_title: Label = UiKit.section_heading("")
var _question: Label = UiKit.label()
var _options: GridContainer = GridContainer.new()
var _scroll: ScrollContainer
var _feedback: Label = UiKit.label("", UiKit.SMALL)
var _hint_text: Label = UiKit.label("", UiKit.SMALL, UiKit.HINT)
var _hint_button: Button
var _next_button: Button


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 18)
	var layout: VBoxContainer = UiKit.column(10)
	add_child(layout)
	var header: HBoxContainer = UiKit.row()
	layout.add_child(header)
	header.add_child(_title)
	var close: Button = UiKit.button("Fechar", closed.emit)
	close.size_flags_horizontal = Control.SIZE_SHRINK_END
	close.custom_minimum_size.x = 150
	close.autowrap_mode = TextServer.AUTOWRAP_OFF
	header.add_child(close)
	var body: VBoxContainer = UiKit.column(10)
	body.add_child(_intro)
	body.add_child(_step_title)
	body.add_child(_question)
	_options.add_theme_constant_override("h_separation", 12)
	_options.add_theme_constant_override("v_separation", 12)
	body.add_child(_options)
	_feedback.accessibility_live = AccessibilityServer.LIVE_POLITE
	body.add_child(_feedback)
	body.add_child(_hint_text)
	_scroll = UiKit.scroll(body)
	layout.add_child(_scroll)
	var footer: HBoxContainer = UiKit.row()
	layout.add_child(footer)
	_hint_button = UiKit.button("Dica", _show_hint)
	_next_button = UiKit.primary(UiKit.button("Continuar", next))
	_next_button.name = "Next"
	footer.add_child(_hint_button)
	footer.add_child(_next_button)
	resized.connect(_fit)
	hide()


func open(panel_title: String, intro: String, questions: Array[Dictionary]) -> void:
	_title.text = panel_title
	accessibility_name = panel_title
	_intro.text = intro
	_intro.visible = not intro.is_empty()
	_questions = questions
	_index = 0
	choices = []
	_show_question()
	_fit()
	show()
	_focus_step()


func choose(option_index: int) -> void:
	if _solved or _index >= _questions.size():
		return
	var question: Dictionary = _questions[_index]
	var correct: int = JsonRead.integer(question, "correct", -1)
	if correct >= 0 and option_index != correct:
		var wrongs: Array = question.get("wrong_by_option", [])
		var text: String = str(wrongs[option_index]) if option_index < wrongs.size() else str(question.get("wrong", ""))
		_say(text, UiKit.WRONG)
		var button: Button = _options.get_child(option_index) as Button
		button.disabled = true
		_focus_step()
		return
	_solved = true
	choices.append(option_index)
	_say(str(question.get("right", "")), UiKit.RIGHT)
	for child: Node in _options.get_children():
		(child as Button).disabled = true
	_next_button.disabled = false
	_next_button.text = "Continuar" if _index + 1 < _questions.size() else "Terminar"
	_next_button.grab_focus()


func next() -> void:
	if not _solved:
		return
	_index += 1
	if _index >= _questions.size():
		completed.emit(choices)
		return
	_show_question()
	_focus_step()


func option_buttons() -> Array[Node]:
	return _options.get_children()


func feedback_text() -> String:
	return _feedback.text


func _show_question() -> void:
	_solved = false
	var question: Dictionary = _questions[_index]
	_step_title.text = str(question.get("title", ""))
	_step_title.visible = not _step_title.text.is_empty()
	_question.text = str(question.get("question", ""))
	_feedback.text = ""
	_hint_text.text = ""
	_hint_button.visible = not str(question.get("hint", "")).is_empty()
	_next_button.disabled = true
	_next_button.text = "Continuar"
	for child: Node in _options.get_children():
		_options.remove_child(child)
		child.queue_free()
	var options: Array = question.get("options", [])
	for i: int in options.size():
		var button: Button = UiKit.button(str(options[i]), choose.bind(i))
		button.name = "Option%d" % i
		_options.add_child(button)
	_fit()


func _show_hint() -> void:
	_hint_text.text = str(_questions[_index].get("hint", ""))
	_focus_step()


func _say(text: String, color: Color) -> void:
	_feedback.text = text
	_feedback.add_theme_color_override("font_color", color)
	_scroll.ensure_control_visible.call_deferred(_feedback)


func _fit() -> void:
	_options.columns = 1 if size.x < NARROW_WIDTH else 2


func _focus_step() -> void:
	if _solved:
		_next_button.grab_focus()
		return
	for child: Node in _options.get_children():
		var button: Button = child as Button
		if not button.disabled:
			button.grab_focus()
			return
