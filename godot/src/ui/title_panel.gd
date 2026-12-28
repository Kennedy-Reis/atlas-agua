class_name TitlePanel
extends PanelContainer
## Selects and manages the three stories on this device.

signal play_requested(slot_id: int)
signal delete_requested(slot_id: int)
signal band_chosen(band: String)

const MAX_WIDTH: float = 900.0
const NARROW_WIDTH: float = 760.0

var _slots: VBoxContainer = UiKit.column(6)
var _bands: BandPicker = BandPicker.new()
var _band: String = GradeBands.DEFAULT_BAND
var _confirming_slot: int = 0


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 16)
	add_theme_stylebox_override("panel", UiKit.panel_style(14))
	var body: VBoxContainer = UiKit.column(5)
	var heading: Label = UiKit.section_heading("Atlas das Águas", 32)
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var subtitle: Label = UiKit.label("Centro de Manaus", UiKit.HUD_SMALL)
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	body.add_child(heading)
	body.add_child(subtitle)
	body.add_child(UiKit.section_heading("Histórias salvas neste aparelho", 20))
	_slots.name = "Slots"
	body.add_child(_slots)
	body.add_child(UiKit.section_heading(
		"Ano escolar para novas histórias (nas histórias salvas, a troca fica na pausa)", 20
	))
	_bands.name = "Bands"
	_bands.chosen.connect(_choose_band)
	body.add_child(_bands)
	add_child(UiKit.scroll(body))
	get_parent_control().resized.connect(_fit)
	_fit()
	hide()


func open(slots: Array[Dictionary], active_slot: int) -> void:
	_confirming_slot = 0
	for child: Node in _slots.get_children():
		_slots.remove_child(child)
		child.queue_free()
	var suggested: Variant = SaveStore.suggest_slot_id(slots, active_slot)
	var focus: Button
	for slot: Dictionary in slots:
		var is_suggested: bool = slot["slotId"] == suggested
		var card: TitleSlot = TitleSlot.new(slot, is_suggested, _band)
		card.play_requested.connect(play_requested.emit)
		card.delete_requested.connect(delete_requested.emit)
		card.confirm_requested.connect(_confirm)
		card.cancel_requested.connect(cancel_delete)
		_slots.add_child(card)
		if is_suggested:
			focus = card.primary_button
	_bands.select(_band)
	_fit()
	show()
	if focus == null:
		focus = find_child("Delete", true, false) as Button
	if focus != null:
		focus.grab_focus()


func cancel_delete() -> bool:
	if _confirming_slot == 0:
		return false
	_confirm(0)
	return true


func _confirm(slot_id: int) -> void:
	if _confirming_slot != 0:
		var previous: TitleSlot = _slots.get_node("Slot%d" % _confirming_slot) as TitleSlot
		previous.show_confirmation(false)
	_confirming_slot = slot_id
	if slot_id != 0:
		var current: TitleSlot = _slots.get_node("Slot%d" % slot_id) as TitleSlot
		current.show_confirmation(true)


func _choose_band(band: String) -> void:
	_band = band
	for card: TitleSlot in _slots.get_children():
		card.set_band(band)
	band_chosen.emit(band)


func _fit() -> void:
	UiKit.fit_panel(self, MAX_WIDTH, 16.0)
	var narrow: bool = get_parent_control().size.x < NARROW_WIDTH
	for slot: TitleSlot in _slots.get_children():
		slot.set_narrow(narrow)
