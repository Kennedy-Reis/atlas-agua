class_name ExpeditionStrip
extends PanelContainer
## Clean-gameplay HUD: icons and numbers stay on screen; the full mission
## text lives behind the expand button and is collapsed by default.
## Formats the displayed values only when they change.

var _coins: Label = UiKit.label("", 21, UiKit.HUD_ACCENT)
var _seals: Label = UiKit.label("", 21, UiKit.HUD_TEXT)
var _lights: Label = UiKit.label("", 21, UiKit.HUD_TEXT)
var _objective: Label = UiKit.label("", UiKit.SMALL, UiKit.HUD_ACCENT)
var _detail: Label = UiKit.label("", UiKit.SMALL, UiKit.HUD_TEXT)
var _detail_panel: PanelContainer
var _toggle: TouchButton = TouchButton.new()
var _chevron: HudIcon = HudIcon.new(HudIcon.Kind.CHEVRON_DOWN, UiKit.HUD_TEXT)
var _expanded: bool = false
var _last_coins: float = -INF
var _last_respect: float = -INF
var _last_seals: int = -1
var _last_lit: int = -1
var _last_objective: String
var _last_detail: String


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_theme_stylebox_override("panel", UiKit.box(UiKit.HUD_PANEL, 12, 10))
	var body: VBoxContainer = UiKit.column(6)
	var metrics: HFlowContainer = HFlowContainer.new()
	metrics.add_theme_constant_override("h_separation", 6)
	metrics.add_theme_constant_override("v_separation", 5)
	metrics.add_child(_chip(HudIcon.Kind.COIN, _coins, "Moedas"))
	metrics.add_child(_chip(HudIcon.Kind.LIGHTHOUSE, _lights, "Faróis acesos"))
	metrics.add_child(_chip(HudIcon.Kind.SEAL, _seals, "Selos"))
	body.add_child(metrics)

	var objective_row: HBoxContainer = UiKit.row(6)
	objective_row.add_child(HudIcon.new(HudIcon.Kind.COMPASS, UiKit.HUD_ACCENT))
	_objective.max_lines_visible = 3
	_objective.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	_objective.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	objective_row.add_child(_objective)
	_toggle.name = "MissionToggle"
	_toggle.custom_minimum_size = Vector2(UiKit.TOUCH_HEIGHT, UiKit.TOUCH_HEIGHT)
	_toggle.size_flags_horizontal = Control.SIZE_SHRINK_END
	_toggle.tooltip_text = "Missões"
	_toggle.accessibility_name = "Missões"
	UiKit.hud_button(_toggle)
	_chevron.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_toggle.add_child(_chevron)
	_toggle.activated.connect(_on_toggle)
	objective_row.add_child(_toggle)
	body.add_child(objective_row)

	_detail_panel = UiKit.hud_card(_detail, 10.0)
	_detail_panel.hide()
	body.add_child(_detail_panel)
	add_child(body)


func is_expanded() -> bool:
	return _expanded


func set_expanded(expanded: bool) -> void:
	_expanded = expanded
	_detail_panel.visible = expanded
	_chevron.kind = HudIcon.Kind.CHEVRON_UP if expanded else HudIcon.Kind.CHEVRON_DOWN
	_toggle.accessibility_name = "Recolher missões" if expanded else "Expandir missões"


func _on_toggle() -> void:
	set_expanded(not _expanded)


func _chip(kind: HudIcon.Kind, value: Label, spoken_name: String) -> PanelContainer:
	value.autowrap_mode = TextServer.AUTOWRAP_OFF
	value.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	var row: HBoxContainer = UiKit.row(4)
	row.add_child(HudIcon.new(kind, UiKit.HUD_TEXT))
	row.add_child(value)
	var panel: PanelContainer = UiKit.hud_card(row, 5.0)
	panel.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	panel.tooltip_text = spoken_name
	panel.accessibility_name = spoken_name
	return panel


func refresh(expedition: ExpeditionState, chapter: ManausChapter = null) -> void:
	if expedition.coins != _last_coins:
		_last_coins = expedition.coins
		_coins.text = NumberFormat.plain(_last_coins)
		_coins.accessibility_name = "Moedas: R$ " + _coins.text
	var seals: int = (
		int(JsonRead.boolean(expedition.seals, "manaus", false))
		+ int(JsonRead.boolean(expedition.seals, "careiro", false))
		+ int(JsonRead.boolean(expedition.seals, "novo_airao", false))
		+ int(JsonRead.boolean(expedition.seals, "parintins", false))
	)
	if seals != _last_seals:
		_last_seals = seals
		_seals.text = "%d/4" % seals
		_seals.accessibility_name = "Selos: %d de 4" % seals
	var lit: int = expedition.story.lit_count()
	if lit != _last_lit:
		_last_lit = lit
		_lights.text = "%d/6" % lit
		_lights.accessibility_name = "Faróis acesos: %d de 6" % lit
	_last_respect = expedition.respect

	var short_objective: String
	var detail: String
	if chapter != null and not chapter.is_done():
		var full: String = chapter.objective_text()
		short_objective = full.trim_prefix("História · Manaus — ")
		detail = full
		if chapter.step == ManausChapter.STEP_LANDMARKS:
			detail += "\nMarcos conhecidos: %d de %d" % [
				chapter.visited_count(), ManausChapter.LANDMARKS.size()
			]
	else:
		var story_objective: Dictionary = Story.get_story_objective(expedition.story)
		short_objective = str(story_objective["title"])
		detail = "%s\n%s" % [story_objective["title"], story_objective["text"]]
	detail += "\n%s · Selos %d/4 · Faróis %d/6 · R$ %s" % [
		Mission.get_rank_title(_last_respect), seals, lit, NumberFormat.plain(_last_coins)
	]
	if short_objective != _last_objective:
		_last_objective = short_objective
		_objective.text = short_objective
		_objective.accessibility_name = "Objetivo: " + short_objective
	if detail != _last_detail:
		_last_detail = detail
		_detail.text = detail
