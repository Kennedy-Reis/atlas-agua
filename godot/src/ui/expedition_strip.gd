class_name ExpeditionStrip
extends PanelContainer
## Clean-gameplay HUD: the short objective stays on screen; the metric
## chips fade out while nothing changes and return on change, in the
## expanded mission panel and in pause. The full mission text lives
## behind the expand button and is collapsed by default.
## Formats the displayed values only when they change.

const CHIP_HOLD_SECONDS: float = 4.0
const CHIP_FADE_SECONDS: float = 0.6

var _coins: Label = UiKit.label("", UiKit.HUD_TINY, UiKit.HUD_ACCENT)
var _seals: Label = UiKit.label("", UiKit.HUD_TINY, UiKit.HUD_TEXT)
var _lights: Label = UiKit.label("", UiKit.HUD_TINY, UiKit.HUD_TEXT)
var _objective: Label = UiKit.label("", UiKit.HUD_SMALL, UiKit.HUD_ACCENT)
var _detail: Label = UiKit.label("", UiKit.HUD_SMALL, UiKit.HUD_TEXT)
var _detail_panel: PanelContainer
var _toggle: TouchButton = TouchButton.new()
var _chevron: HudIcon = HudIcon.new(HudIcon.Kind.CHEVRON_DOWN, UiKit.HUD_TEXT)
var _expanded: bool = false
var _metrics: HFlowContainer
var _chip_idle: float = 0.0
var _last_coins: float = -INF
var _last_respect: float = -INF
var _last_seals: int = -1
var _last_lit: int = -1
var _last_objective: String
var _last_detail: String


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_theme_stylebox_override("panel", UiKit.box(UiKit.HUD_PANEL, 10, 8))
	var body: VBoxContainer = UiKit.column(4)
	_metrics = HFlowContainer.new()
	var metrics: HFlowContainer = _metrics
	metrics.add_theme_constant_override("h_separation", 4)
	metrics.add_theme_constant_override("v_separation", 4)
	metrics.add_child(_chip(HudIcon.Kind.COIN, _coins, "Moedas"))
	metrics.add_child(_chip(HudIcon.Kind.LIGHTHOUSE, _lights, "Faróis acesos"))
	metrics.add_child(_chip(HudIcon.Kind.SEAL, _seals, "Selos"))
	body.add_child(metrics)

	var objective_row: HBoxContainer = UiKit.row(4)
	objective_row.add_child(HudIcon.new(HudIcon.Kind.COMPASS, UiKit.HUD_ACCENT, 22.0))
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

	_detail_panel = UiKit.hud_card(_detail, 8.0)
	_detail_panel.hide()
	body.add_child(_detail_panel)
	add_child(body)


func _process(delta: float) -> void:
	advance_idle(delta)


## Fades the metric chips out after a quiet spell; no movement, alpha
## only, then the row leaves the layout and returns the screen space.
func advance_idle(delta: float) -> void:
	if _expanded or not _metrics.visible:
		return
	_chip_idle += delta
	var alpha: float = clampf(
		1.0 - (_chip_idle - CHIP_HOLD_SECONDS) / CHIP_FADE_SECONDS, 0.0, 1.0
	)
	_metrics.modulate.a = alpha
	if alpha <= 0.0:
		_metrics.hide()


func show_chips() -> void:
	_chip_idle = 0.0
	_metrics.modulate.a = 1.0
	_metrics.show()


func chips_visible() -> bool:
	return _metrics.visible and _metrics.modulate.a > 0.0


## Width the strip wants: the objective row, capped, so short objectives
## do not hold a wide empty panel over the world.
func preferred_width(cap: float) -> float:
	var font: Font = _objective.get_theme_font("font")
	var objective_width: float = font.get_string_size(
		_objective.text, HORIZONTAL_ALIGNMENT_LEFT, -1, UiKit.HUD_SMALL
	).x
	var wanted: float = objective_width + 22.0 + UiKit.TOUCH_HEIGHT + 28.0
	if _metrics.visible:
		wanted = maxf(wanted, 320.0)
	if _expanded:
		wanted = maxf(wanted, 400.0)
	return minf(wanted, cap)


func is_expanded() -> bool:
	return _expanded


func set_expanded(expanded: bool) -> void:
	_expanded = expanded
	show_chips()
	_detail_panel.visible = expanded
	_chevron.kind = HudIcon.Kind.CHEVRON_UP if expanded else HudIcon.Kind.CHEVRON_DOWN
	_toggle.accessibility_name = "Recolher missões" if expanded else "Expandir missões"


func _on_toggle() -> void:
	set_expanded(not _expanded)


func _chip(kind: HudIcon.Kind, value: Label, spoken_name: String) -> PanelContainer:
	value.autowrap_mode = TextServer.AUTOWRAP_OFF
	value.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	var row: HBoxContainer = UiKit.row(4)
	row.add_child(HudIcon.new(kind, UiKit.HUD_TEXT, 22.0))
	row.add_child(value)
	var panel: PanelContainer = UiKit.hud_card(row, 4.0)
	panel.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	panel.tooltip_text = spoken_name
	panel.accessibility_name = spoken_name
	return panel


func refresh(
	expedition: ExpeditionState, chapter: ManausChapter = null, river_objective: String = ""
) -> void:
	var changed: bool = false
	if expedition.coins != _last_coins:
		changed = true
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
		changed = true
		_last_seals = seals
		_seals.text = "%d/4" % seals
		_seals.accessibility_name = "Selos: %d de 4" % seals
	var lit: int = expedition.story.lit_count()
	if lit != _last_lit:
		changed = true
		_last_lit = lit
		_lights.text = "%d/6" % lit
		_lights.accessibility_name = "Faróis acesos: %d de 6" % lit
	_last_respect = expedition.respect

	var short_objective: String
	var detail: String
	if not river_objective.is_empty():
		short_objective = river_objective
		var chapter_name: String = "Careiro da Várzea" if expedition.story.encontro_lit else "Encontro das Águas"
		detail = "História · %s — %s" % [chapter_name, river_objective]
	elif chapter != null and not chapter.is_done():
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
	if changed:
		show_chips()
