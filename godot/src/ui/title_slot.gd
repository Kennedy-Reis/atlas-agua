class_name TitleSlot
extends PanelContainer

signal play_requested(slot_id: int)
signal delete_requested(slot_id: int)
signal confirm_requested(slot_id: int)
signal cancel_requested

var slot_id: int
var primary_button: Button
var _story: BoxContainer = BoxContainer.new()
var _empty_summary: Label
var _delete: Button
var _prompt: SlotDeletePrompt = SlotDeletePrompt.new()


func _init(slot: Dictionary, suggested: bool, band: String) -> void:
	slot_id = JsonRead.integer(slot, "slotId", 0)
	name = "Slot%d" % slot_id
	var status: String = JsonRead.text(slot, "status", "")
	var details: VBoxContainer = UiKit.column(2)
	var heading: String = "História %d" % slot_id
	details.add_child(UiKit.section_heading(heading))
	match status:
		"ready":
			_add_ready_summary(details, JsonRead.dict(slot, "save"))
		"empty":
			_empty_summary = UiKit.label("", UiKit.SMALL)
			details.add_child(_empty_summary)
			set_band(band)
		"unreadable":
			details.add_child(UiKit.label(
				"Não foi possível ler esta história nesta versão do jogo.", UiKit.SMALL, UiKit.HINT
			))

	_story.add_theme_constant_override("separation", 8)
	_story.add_child(details)
	var actions: HBoxContainer = UiKit.row(8)
	actions.size_flags_horizontal = Control.SIZE_SHRINK_END
	actions.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	if status == "ready" or status == "empty":
		var caption: String = "Continuar" if status == "ready" else "Nova história"
		primary_button = _button(caption, heading, play_requested.emit.bind(slot_id))
		primary_button.name = "Play"
		if suggested:
			UiKit.primary(primary_button)
		actions.add_child(primary_button)
	if status != "empty":
		_delete = _button("Apagar", heading, confirm_requested.emit.bind(slot_id))
		_delete.name = "Delete"
		_delete.add_theme_color_override("font_color", UiKit.WRONG)
		actions.add_child(_delete)
		_prompt.confirmed.connect(delete_requested.emit.bind(slot_id))
		_prompt.cancelled.connect(cancel_requested.emit)
	_story.add_child(actions)
	if primary_button != null:
		primary_button.accessibility_described_by_nodes = [primary_button.get_path_to(details)]

	var body: VBoxContainer = UiKit.column(6)
	body.add_child(_story)
	body.add_child(_prompt)
	add_child(body)
	add_theme_stylebox_override("panel", UiKit.card_style(6.0, suggested))


func set_band(band: String) -> void:
	if _empty_summary != null:
		_empty_summary.text = "Espaço livre · %s" % GradeBands.LABELS[band]


func set_narrow(narrow: bool) -> void:
	_story.vertical = narrow


func show_confirmation(confirming: bool) -> void:
	if confirming:
		_story.hide()
		_prompt.open(slot_id)
	elif _prompt.visible:
		_prompt.hide()
		_story.show()
		_delete.grab_focus()


func _add_ready_summary(details: VBoxContainer, saved: Dictionary) -> void:
	var state: SaveState = saved.get("state") as SaveState
	var expedition: ExpeditionState = state.expedition
	details.add_child(UiKit.label("Faróis %d/6 · R$ %s · %s" % [
		expedition.story.lit_count(), NumberFormat.plain(expedition.coins),
		GradeBands.LABELS[expedition.age_profile],
	], 21))
	var phase: Dictionary = Mission.PHASES[expedition.mission_phase]
	var summary: String = "Rio Livre" if expedition.story.complete else JsonRead.text(
		phase, "chapterName", "Rio Livre"
	)
	var updated_at: float = JsonRead.number(saved, "updatedAt", 0)
	if updated_at > 0.0:
		# Build the display date in local time from the persisted UTC timestamp.
		var bias: int = JsonRead.integer(Time.get_time_zone_from_system(), "bias", 0)
		var date: Dictionary = Time.get_datetime_dict_from_unix_time(
			floori(updated_at / 1000.0) + bias * 60
		)
		summary += " · Salva em %02d/%02d/%04d %02d:%02d" % [
			date["day"], date["month"], date["year"], date["hour"], date["minute"],
		]
	details.add_child(UiKit.label(summary, 21))


func _button(caption: String, heading: String, action: Callable) -> Button:
	var button: Button = UiKit.button(caption, action)
	button.accessibility_name = "%s · %s" % [caption, heading]
	button.autowrap_mode = TextServer.AUTOWRAP_OFF
	return button
