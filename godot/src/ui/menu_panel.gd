class_name MenuPanel
extends PanelContainer
## Title screen and pause: the same choices, with a different first button.

signal play_requested
signal band_chosen(band: String)
signal quality_chosen(choice: int)
signal diagnostics_toggled(shown: bool)
signal reset_requested

const QUALITY_CHOICES: Array[int] = [
	QualityPolicy.AUTO, QualityPolicy.HIGH, QualityPolicy.MEDIUM, QualityPolicy.LOW
]
const RESET_TEXT: String = "Apagar progresso"
const CONFIRM_TEXT: String = "Toque de novo para apagar"
const MAX_WIDTH: float = 860.0

var _title: Label = UiKit.label("Atlas das Águas", 46, UiKit.ACCENT)
var _subtitle: Label = UiKit.label("", UiKit.SMALL)
var _play: Button
var _bands: Dictionary[String, Button] = {}
var _qualities: Dictionary[int, Button] = {}
var _diagnostics: Button
var _reset: Button
var _confirming: bool = false


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var body: VBoxContainer = UiKit.column(12)
	add_child(UiKit.scroll(body))
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	body.add_child(_title)
	body.add_child(_subtitle)
	_play = UiKit.primary(UiKit.button("", play_requested.emit))
	_play.add_theme_font_size_override("font_size", UiKit.HEADING)
	body.add_child(_play)

	body.add_child(UiKit.label("Faixa dos desafios", UiKit.SMALL))
	var band_row: HBoxContainer = UiKit.row()
	body.add_child(band_row)
	var band_group: ButtonGroup = ButtonGroup.new()
	for band: String in GradeBands.ALL:
		var text: String = "%s\n%s" % [GradeBands.LABELS[band], GradeBands.FOCUS[band]]
		var button: Button = UiKit.option(text, band_group, band_chosen.emit.bind(band))
		button.add_theme_font_size_override("font_size", UiKit.SMALL)
		_bands[band] = button
		band_row.add_child(button)

	body.add_child(UiKit.label("Qualidade da imagem", UiKit.SMALL))
	var quality_row: HBoxContainer = UiKit.row()
	body.add_child(quality_row)
	var quality_group: ButtonGroup = ButtonGroup.new()
	for choice: int in QUALITY_CHOICES:
		var text: String = "Auto" if choice == QualityPolicy.AUTO else QualityPolicy.LEVELS[choice].label
		var button: Button = UiKit.option(text, quality_group, quality_chosen.emit.bind(choice))
		_qualities[choice] = button
		quality_row.add_child(button)

	var last_row: HBoxContainer = UiKit.row()
	body.add_child(last_row)
	_diagnostics = UiKit.button("Mostrar diagnóstico", _on_diagnostics)
	_diagnostics.toggle_mode = true
	last_row.add_child(_diagnostics)
	_reset = UiKit.button(RESET_TEXT, _on_reset)
	last_row.add_child(_reset)
	body.add_child(UiKit.button("Baixar versão de teste", _on_download_test_version))
	get_viewport().size_changed.connect(_fit)
	_fit()


func open(is_title: bool, state: SaveState, has_progress: bool) -> void:
	_title.text = "Atlas das Águas" if is_title else "Pausa"
	_subtitle.text = "Centro de Manaus" if is_title else "O passeio espera por você."
	_play.text = "Começar" if is_title and not has_progress else "Continuar"
	_bands[state.band].set_pressed_no_signal(true)
	_qualities[state.quality_choice].set_pressed_no_signal(true)
	_diagnostics.set_pressed_no_signal(state.diagnostics)
	_set_confirming(false)
	show()


## Diagnostics can also change from the keyboard.
func set_diagnostics(shown: bool) -> void:
	_diagnostics.set_pressed_no_signal(shown)


func set_ready_to_play(value: bool) -> void:
	_play.disabled = not value


func _on_diagnostics() -> void:
	diagnostics_toggled.emit(_diagnostics.button_pressed)


func _on_download_test_version() -> void:
	# In-app updates wait for a stable signing key decision. CI debug keys can change
	# between runs, and Android rejects updates signed with a different key.
	OS.shell_open("https://github.com/Kennedy-Reis/atlas-agua/releases/tag/android-test")


## Erasing takes two taps.
func _on_reset() -> void:
	if _confirming:
		reset_requested.emit()
		return
	_set_confirming(true)


func _set_confirming(value: bool) -> void:
	_confirming = value
	_reset.text = CONFIRM_TEXT if value else RESET_TEXT


## Centred column on wide screens, whole width on narrow ones.
func _fit() -> void:
	var width: float = get_viewport_rect().size.x
	var side: float = maxf(16.0, (width - MAX_WIDTH) / 2.0)
	offset_left = side
	offset_right = -side
	offset_top = 16
	offset_bottom = -16
