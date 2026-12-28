class_name ExpeditionStrip
extends PanelContainer
## Formats the displayed values only when they change.

var _coins: Label = UiKit.label("", 21, UiKit.HUD_ACCENT)
var _rank: Label = UiKit.label("", 21, UiKit.HUD_TEXT)
var _lights: Label = UiKit.label("", 21, UiKit.HUD_TEXT)
var _objective: Label = UiKit.label("", UiKit.SMALL, UiKit.HUD_ACCENT)
var _last_coins: float = -INF
var _last_respect: float = -INF
var _last_seals: int = -1
var _last_lit: int = -1
var _last_objective: String


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_theme_stylebox_override("panel", UiKit.box(UiKit.HUD_PANEL, 12, 10))
	var body: VBoxContainer = UiKit.column(6)
	var metrics: HFlowContainer = HFlowContainer.new()
	metrics.add_theme_constant_override("h_separation", 6)
	metrics.add_theme_constant_override("v_separation", 5)
	metrics.add_child(UiKit.hud_chip(_coins))
	metrics.add_child(UiKit.hud_chip(_rank))
	metrics.add_child(UiKit.hud_chip(_lights))
	body.add_child(metrics)
	_objective.max_lines_visible = 4
	_objective.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	body.add_child(_objective)
	add_child(body)


func refresh(expedition: ExpeditionState, chapter: ManausChapter = null) -> void:
	if expedition.coins != _last_coins:
		_last_coins = expedition.coins
		_coins.text = "R$ " + NumberFormat.plain(_last_coins)
	var seals: int = (
		int(JsonRead.boolean(expedition.seals, "manaus", false))
		+ int(JsonRead.boolean(expedition.seals, "careiro", false))
		+ int(JsonRead.boolean(expedition.seals, "novo_airao", false))
		+ int(JsonRead.boolean(expedition.seals, "parintins", false))
	)
	if expedition.respect != _last_respect or seals != _last_seals:
		_last_respect = expedition.respect
		_last_seals = seals
		_rank.text = "%s · %d/4 Selos" % [Mission.get_rank_title(_last_respect), seals]
	var lit: int = expedition.story.lit_count()
	if lit != _last_lit:
		_last_lit = lit
		_lights.text = "Faróis %d/6" % lit
	var objective: String
	if chapter != null and not chapter.is_done():
		objective = chapter.objective_text()
	else:
		var story_objective: Dictionary = Story.get_story_objective(expedition.story)
		objective = "%s — %s" % [story_objective["title"], story_objective["text"]]
	if objective != _last_objective:
		_last_objective = objective
		_objective.text = objective
