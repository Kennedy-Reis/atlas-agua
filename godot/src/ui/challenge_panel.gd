class_name ChallengePanel
extends PanelContainer
## Shows a ChallengeSession: data, question, three options, hints and feedback.

signal attempted
signal completed
signal closed

const NARROW_WIDTH: float = 800.0

var session: ChallengeSession

var _title: Label = UiKit.label("", UiKit.HEADING, UiKit.ACCENT)
var _band: Label = UiKit.label("", UiKit.SMALL)
var _prompt: Label = UiKit.label("", UiKit.SMALL)
var _data: HBoxContainer = UiKit.row()
var _question: Label = UiKit.label()
var _options: GridContainer = GridContainer.new()
var _feedback: Label = UiKit.label("", UiKit.SMALL)
var _hints: Label = UiKit.label("", UiKit.SMALL, UiKit.HINT)
var _hint_button: Button
var _next_button: Button
var _tried: Array[int] = []


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 18)
	var layout: VBoxContainer = UiKit.column(10)
	add_child(layout)

	var header: HBoxContainer = UiKit.row()
	layout.add_child(header)
	var titles: VBoxContainer = UiKit.column(0)
	titles.add_child(_title)
	titles.add_child(_band)
	header.add_child(titles)
	var close: Button = UiKit.button("Fechar", closed.emit)
	close.size_flags_horizontal = Control.SIZE_SHRINK_END
	close.custom_minimum_size.x = 150
	close.autowrap_mode = TextServer.AUTOWRAP_OFF
	header.add_child(close)

	var body: VBoxContainer = UiKit.column(10)
	body.add_child(_prompt)
	body.add_child(_data)
	body.add_child(_question)
	_options.add_theme_constant_override("h_separation", 12)
	_options.add_theme_constant_override("v_separation", 12)
	body.add_child(_options)
	body.add_child(_feedback)
	body.add_child(_hints)
	layout.add_child(UiKit.scroll(body))

	var footer: HBoxContainer = UiKit.row()
	layout.add_child(footer)
	_hint_button = UiKit.button("", _open_hint)
	_next_button = UiKit.primary(UiKit.button("", next))
	footer.add_child(_hint_button)
	footer.add_child(_next_button)
	resized.connect(_fit)
	hide()


func open(new_session: ChallengeSession) -> void:
	session = new_session
	_show_question()
	_fit()
	show()


func choose(option_index: int) -> void:
	var question: MathQuestion = session.current()
	match session.answer(option_index):
		ChallengeSession.Result.RIGHT:
			_say("Muito bem! " + question.success_note, UiKit.RIGHT)
		ChallengeSession.Result.WRONG:
			_tried.append(option_index)
			_say("Ainda não. Veja a dica e tente outra vez.", UiKit.WRONG)
		ChallengeSession.Result.IGNORED:
			return
	_refresh()
	attempted.emit()


## Goes on after a right answer; does nothing before it.
func next() -> void:
	if session.is_complete():
		closed.emit()
		return
	if not session.advance():
		return
	if session.is_complete():
		_show_finish()
		completed.emit()
	else:
		_show_question()


func option_buttons() -> Array[Node]:
	return _options.get_children()


func feedback_text() -> String:
	return _feedback.text


func _open_hint() -> void:
	session.open_hint()
	_refresh()


func _show_question() -> void:
	var question: MathQuestion = session.current()
	_tried.clear()
	_title.text = question.stage_title
	_band.text = "%s · pergunta %d de %d" % [
		GradeBands.LABELS[session.band], session.index + 1, session.questions.size()
	]
	_prompt.text = question.folklore_prompt
	_question.text = question.question
	_clear(_data)
	for entry: PackedStringArray in question.data_card:
		var card: PanelContainer = PanelContainer.new()
		card.add_theme_stylebox_override("panel", UiKit.box(Color(UiKit.LIGHT, 0.1), 12, 10))
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var lines: VBoxContainer = UiKit.column(0)
		lines.add_child(UiKit.label(entry[0], UiKit.SMALL, Color(UiKit.LIGHT, 0.8)))
		lines.add_child(UiKit.label(entry[1], UiKit.TEXT, UiKit.HINT))
		card.add_child(lines)
		_data.add_child(card)
	_clear(_options)
	for i: int in question.options.size():
		_options.add_child(UiKit.button(question.options[i], choose.bind(i)))
	_say("", UiKit.LIGHT)
	_refresh()


func _show_finish() -> void:
	_title.text = "Os três anéis brilham!"
	_band.text = GradeBands.LABELS[session.band]
	_prompt.text = "A Boiúna acendeu a água do Rio Negro. Desafio completo."
	_question.text = ""
	_clear(_data)
	_clear(_options)
	_say("Volte ao mercado quando quiser: os números mudam a cada vez.", UiKit.RIGHT)
	_refresh()


func _refresh() -> void:
	var hints: PackedStringArray = session.visible_hints()
	var lines: PackedStringArray = []
	for i: int in hints.size():
		lines.append("Dica %d: %s" % [i + 1, hints[i]])
	_hints.text = "\n".join(lines)
	_hints.visible = not lines.is_empty()
	_hint_button.visible = not session.solved and not session.is_complete()
	_hint_button.disabled = not session.can_open_hint()
	_hint_button.text = "Pedir dica (%d de %d)" % [session.hint_tier, ChallengeSession.MAX_HINTS]
	_next_button.visible = session.solved or session.is_complete()
	var is_last: bool = session.index == session.questions.size() - 1
	_next_button.text = "Voltar ao mercado"
	if not session.is_complete():
		_next_button.text = "Acender os anéis" if is_last else "Próxima pergunta"
	for i: int in _options.get_child_count():
		var button: Button = _options.get_child(i)
		button.disabled = session.solved or _tried.has(i)
		if session.solved and i == session.current().correct_index:
			button.add_theme_stylebox_override("disabled", UiKit.box(Color("2c7a4b"), 14, 14))
			button.add_theme_color_override("font_disabled_color", UiKit.LIGHT)


func _say(text: String, color: Color) -> void:
	_feedback.text = text
	_feedback.visible = text != ""
	_feedback.add_theme_color_override("font_color", color)


func _fit() -> void:
	_options.columns = 1 if size.x < NARROW_WIDTH else 3


func _clear(container: Container) -> void:
	for child: Node in container.get_children():
		container.remove_child(child)
		child.queue_free()
