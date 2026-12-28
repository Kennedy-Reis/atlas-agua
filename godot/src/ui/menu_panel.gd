class_name MenuPanel
extends PanelContainer
## Pause controls for the current story and the device.

signal play_requested
signal band_chosen(band: String)
signal quality_chosen(choice: int)
signal diagnostics_toggled(shown: bool)
signal delete_requested(slot_id: int)

const QUALITY_CHOICES: Array[int] = [
	QualityPolicy.AUTO, QualityPolicy.HIGH, QualityPolicy.MEDIUM, QualityPolicy.LOW
]
const MAX_WIDTH: float = 860.0

var _play: Button
var _summary: Label = UiKit.label("", UiKit.HUD_SMALL)
var _bands: BandPicker = BandPicker.new()
var _qualities: Dictionary[int, Button] = {}
var _diagnostics: Button
var _delete: Button
var _prompt: SlotDeletePrompt = SlotDeletePrompt.new()
var _slot_id: int


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 16)
	var body: VBoxContainer = UiKit.column(8)
	add_child(UiKit.scroll(body))
	var title: Label = UiKit.section_heading("Pausa", 32)
	var subtitle: Label = UiKit.label("O passeio espera por você.", UiKit.SMALL)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	body.add_child(title)
	body.add_child(subtitle)
	_summary.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	body.add_child(_summary)
	_play = UiKit.primary(UiKit.button("Continuar", play_requested.emit))
	_play.name = "Resume"
	body.add_child(_play)

	body.add_child(UiKit.section_heading("Faixa dos desafios"))
	_bands.name = "Bands"
	_bands.chosen.connect(band_chosen.emit)
	body.add_child(_bands)

	body.add_child(UiKit.section_heading("Qualidade da imagem"))
	var quality_row: HBoxContainer = UiKit.row(8)
	body.add_child(quality_row)
	var quality_group: ButtonGroup = ButtonGroup.new()
	for choice: int in QUALITY_CHOICES:
		var caption: String = "Auto" if choice == QualityPolicy.AUTO else QualityPolicy.LEVELS[choice].label
		var button: Button = UiKit.option(caption, quality_group, quality_chosen.emit.bind(choice))
		button.add_theme_font_size_override("font_size", UiKit.SMALL)
		_qualities[choice] = button
		quality_row.add_child(button)

	var last_row: HBoxContainer = UiKit.row()
	body.add_child(last_row)
	_diagnostics = _setting_button("Mostrar diagnóstico", _on_diagnostics)
	_diagnostics.toggle_mode = true
	last_row.add_child(_diagnostics)
	last_row.add_child(_setting_button("Baixar versão de teste", _on_download_test_version))
	_delete = _setting_button("Apagar", _ask_delete)
	_delete.name = "Delete"
	UiKit.button_text(_delete, UiKit.WRONG)
	last_row.add_child(_delete)
	_prompt.confirmed.connect(_delete_story)
	_prompt.cancelled.connect(cancel_delete)
	body.add_child(_prompt)
	get_parent_control().resized.connect(_fit)
	_fit()
	hide()


func open(state: SaveState, slot_id: int) -> void:
	_slot_id = slot_id
	var expedition: ExpeditionState = state.expedition
	var seals: int = (
		int(JsonRead.boolean(expedition.seals, "manaus", false))
		+ int(JsonRead.boolean(expedition.seals, "careiro", false))
		+ int(JsonRead.boolean(expedition.seals, "novo_airao", false))
		+ int(JsonRead.boolean(expedition.seals, "parintins", false))
	)
	# The metric chips live here while pause is open.
	_summary.text = "%s · R$ %s · Faróis %d/6 · Selos %d/4" % [
		Mission.get_rank_title(expedition.respect),
		NumberFormat.plain(expedition.coins),
		expedition.story.lit_count(),
		seals,
	]
	_bands.select(state.band)
	_qualities[state.quality_choice].set_pressed_no_signal(true)
	set_diagnostics(state.diagnostics)
	_prompt.hide()
	_delete.visible = slot_id != 0
	show()
	_play.grab_focus()


## Diagnostics can also change from the keyboard.
func set_diagnostics(shown: bool) -> void:
	_diagnostics.set_pressed_no_signal(shown)


func cancel_delete() -> bool:
	if not _prompt.visible:
		return false
	_prompt.hide()
	_delete.show()
	_delete.grab_focus()
	return true


func _ask_delete() -> void:
	_delete.hide()
	_prompt.open(_slot_id)


func _delete_story() -> void:
	delete_requested.emit(_slot_id)


func _on_diagnostics() -> void:
	diagnostics_toggled.emit(_diagnostics.button_pressed)


func _on_download_test_version() -> void:
	OS.shell_open("https://github.com/Kennedy-Reis/atlas-agua/releases/tag/android-test")


func _fit() -> void:
	UiKit.fit_panel(self, MAX_WIDTH, 16.0)


func _setting_button(caption: String, action: Callable) -> Button:
	var button: Button = UiKit.button(caption, action)
	button.add_theme_font_size_override("font_size", UiKit.SMALL)
	return button
