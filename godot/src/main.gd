class_name Game
extends Node3D
## Connects the rules, the world and the interface.

enum Mode { TITLE, WALKING, PAUSED, DIALOG, CHALLENGE, QUESTION }

const AUTOSAVE_SECONDS: float = 4.0
const LANDSCAPE_BASE: Vector2i = Vector2i(1152, 648)
const PORTRAIT_BASE: Vector2i = Vector2i(648, 1152)
## The 3D picture never has more lines than this on its short side.
const MAX_SHORT_SIDE: float = 1080.0

## Replaced by the tests before the scene enters the tree.
var store: SaveStore = SaveStore.new()
var state: SaveState
var mode: Mode = Mode.TITLE
var policy: QualityPolicy = QualityPolicy.new()

var hud: Hud = Hud.new()
var dialog: DialogPanel = DialogPanel.new()
var challenge: ChallengePanel = ChallengePanel.new()
var question: ChapterQuestionPanel = ChapterQuestionPanel.new()
var title: TitlePanel = TitlePanel.new()
var menu: MenuPanel = MenuPanel.new()
var diagnostics: DiagnosticsOverlay = hud.diagnostics
var radio: BoatRadio = BoatRadio.new()
var jimin: Jimin = Jimin.new()

var _stories: StorySlots
var _entering_story: bool = false
var _since_save: float = 0.0
var _action: String = Interactions.NONE
var _dialog_kind: String = ""
var _question_kind: String = ""
var _landmark_id: String = ""
var _landmark_new: bool = false

@onready var player: Player = $Player
@onready var streamer: ChunkStreamer = $Chunks
@onready var crowd: NpcCrowd = $People
@onready var base: BaseWorld = $Base
@onready var _screen: Control = $Interface/Screen

func _ready() -> void:
	_stories = StorySlots.new(store)
	state = _stories.load_initial()
	add_child(radio); add_child(jimin)
	_build_interface()
	_connect_signals()
	get_viewport().size_changed.connect(_fit_screen)
	_fit_screen()
	streamer.setup(base)
	_apply_story()
	_set_mode(Mode.TITLE)

func _process(delta: float) -> void:
	streamer.update_for(player.position.z)
	if _entering_story and streamer.is_ready_at(state.position.z):
		_place_player()
		_start_walking()
	if mode != Mode.PAUSED and not streamer.is_building() and policy.add_frame(delta):
		_apply_quality()
	if mode == Mode.WALKING:
		player.touch_input = hud.touch.direction
		_check_river_arrival()
		_update_action()
		_since_save += delta
		if _since_save >= AUTOSAVE_SECONDS:
			save()
	diagnostics.measure(delta, streamer, policy, crowd.active_count())

func _physics_process(delta: float) -> void:
	if mode != Mode.PAUSED:
		crowd.step(delta, player.spot())
	if mode == Mode.WALKING:
		jimin.step(delta, Vector2.INF if state.aboard else player.spot())
	jimin.visible = streamer.is_ready_at(jimin.position.z)

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed(&"toggle_diagnostics"):
		_set_diagnostics(not state.diagnostics)
	elif event.is_action_pressed(&"pause"):
		_go_back()
	elif event.is_action_pressed(&"interact"):
		if mode == Mode.WALKING:
			run_action()
		elif mode == Mode.DIALOG:
			dialog.next()

func _notification(what: int) -> void:
	match what:
		NOTIFICATION_WM_GO_BACK_REQUEST:
			if mode == Mode.TITLE:
				if title.cancel_delete():
					return
				save()
				get_tree().quit()
			else:
				_go_back()
		NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_CLOSE_REQUEST:
			save()
		NOTIFICATION_APPLICATION_FOCUS_OUT:
			# Browsers close tabs without warning: this is the last safe moment.
			save()

func save() -> void:
	_since_save = 0.0
	if state == null or not is_node_ready() or _stories.active_id == StorySlots.NO_SLOT:
		return
	if mode != Mode.TITLE:
		if state.is_sailing():
			state.position = base.boat.position
			state.yaw = base.boat.heading
		elif player.is_on_floor():
			state.position = player.position
			state.yaw = player.facing_yaw()
	_stories.save(state)

func _open_story(slot_id: int) -> void:
	if _entering_story:
		return
	var loaded: SaveState = _stories.open(slot_id, state)
	if loaded == null:
		title.open(store.list_slots(), _stories.active_id)
		return
	state = loaded
	jimin.reset()
	_apply_story()
	if streamer.is_ready_at(state.position.z):
		_start_walking()
	else:
		_entering_story = true

func _start_walking() -> void:
	_entering_story = false
	hud.clear_notice()
	_update_action()
	_set_mode(Mode.WALKING)
	if not state.expedition.story.manaus_lit and state.chapter.step == ManausChapter.STEP_ATLAS:
		hud.notify_player(state.chapter.objective(player.spot()).guidance, 8.0)

## Runs what the action button offers at this moment.
func run_action() -> void:
	_update_action()
	match _action:
		Interactions.TALK:
			_talk()
		Interactions.PET_JIMIN:
			jimin.pet(player.spot())
		Interactions.GAUGE:
			_ask("gauge", "Guarda do Porto", ManauaraCulture.GUARD_LINE + " A régua mede a altura do rio todo dia, no mesmo lugar.", ManausChapter.gauge_questions())
		Interactions.FORECAST:
			_ask("forecast", "Guarda do Porto", "Anoto a chuva da tarde há dez dias. Vamos olhar a conta e registrar sua previsão.", ManausChapter.forecast_questions())
		Interactions.HOLD:
			_ask("hold", "Carregar o porão", ManausChapter.hold_intro(), ManausChapter.hold_questions(func() -> float: return randf()))
		Interactions.SCALE:
			_ask(Interactions.SCALE, "Atlas das Águas", "", RiverTravel.scale_questions())
		Interactions.MEASURE:
			_ask(Interactions.MEASURE, "Medição no Encontro", "Aqui, a Cobra Grande é lembrada como guardiã das águas.", RiverTravel.temperature_questions())
		Interactions.GUARDIAN:
			_dialog_kind = Interactions.GUARDIAN
			dialog.open(DialogFlow.make("Cobra Grande", EncontroChapter.guardian_dialog(), true, "Medir com o Atlas"))
			_set_mode(Mode.DIALOG)
		Interactions.SURVEY:
			_ask_encontro_survey()
		Interactions.LIGHT_ENCONTRO:
			_light_encontro()
		Interactions.CAREIRO_FAIR:
			_ask(Interactions.CAREIRO_FAIR, "Feira de Careiro", "", CareiroChapter.fair_questions())
		Interactions.LIGHT_CAREIRO:
			_light_careiro()
		Interactions.NOVO_FISH:
			_ask(Interactions.NOVO_FISH, "Iara pescadora", ManauaraCulture.IARA_LINE, NovoAiraoChapter.fish_questions())
		Interactions.LIGHT_NOVO:
			_light_novo()
		Interactions.CUSTOMIZE:
			var style_text: String = state.pirate.cycle_style()
			base.boat.apply_style(state.pirate.style)
			hud.notify_player(ManauaraCulture.CUSTOM_LINE + " " + style_text + ". Toca de novo para trocar.", 8.0)
			save()
		Interactions.PIRATE_RACE:
			_ask(Interactions.PIRATE_RACE, "Piratas do Rio", ManauaraCulture.PIRATE_LINE, PirateRace.race_questions())
		Interactions.PIRATE_ESCAPE:
			_ask(Interactions.PIRATE_ESCAPE, "Fuga dos piratas", "Revanche sem violência: escolhe o canal mais rápido entre as ilhas e deixa a lancha pirata para trás.", PirateRace.escape_questions())
		Interactions.ITA_FREIGHT:
			_ask(Interactions.ITA_FREIGHT, "Frete de Itacoatiara", "Égua, mano: frete fechado na conta certa paga a parcela da dívida do pai, da aposta de dominó com o Seu Acelino.", ItacoatiaraChapter.freight_questions())
		Interactions.LIGHT_ITA:
			_light_ita()
		Interactions.EMBARK:
			_set_aboard(true)
		Interactions.DISEMBARK:
			_set_aboard(false)
		_:
			if _action.begins_with(Interactions.LANDMARK_PREFIX):
				_visit_landmark(_action.trim_prefix(Interactions.LANDMARK_PREFIX))

func _talk() -> void:
	if state.chapter.step == ManausChapter.STEP_ATLAS:
		_dialog_kind = "atlas"
		dialog.open(DialogFlow.make(DialogFlow.SPEAKER, ManausChapter.atlas_dialog()))
	elif not state.chapter.is_done():
		_dialog_kind = "reminder"
		dialog.open(DialogFlow.make(DialogFlow.SPEAKER, state.chapter.reminder_dialog()))
	else:
		_dialog_kind = "challenge"
		dialog.open(DialogFlow.new(state.challenge_done))
	_set_mode(Mode.DIALOG)

func _ask(kind: String, panel_title: String, intro: String, questions: Array[Dictionary]) -> void:
	_question_kind = kind
	question.open(panel_title, intro, questions)
	_set_mode(Mode.QUESTION)

func _ask_encontro_survey() -> void:
	_ask(Interactions.SURVEY, "Medição com a Cobra Grande", "", EncontroChapter.survey_questions())

func _visit_landmark(landmark_id: String) -> void:
	var entry: Dictionary = ManausChapter.landmark(landmark_id)
	if entry.is_empty():
		return
	_dialog_kind = "landmark"
	_landmark_id = landmark_id
	_landmark_new = state.chapter.visit_landmark(landmark_id)
	dialog.open(DialogFlow.make(str(entry["name"]), [str(entry["info"])]))
	_set_mode(Mode.DIALOG)
	save()

func _delete_story(slot_id: int) -> void:
	var deleting_active: bool = slot_id == _stories.active_id
	if _entering_story or not _stories.delete(slot_id):
		return
	if deleting_active:
		state = StorySlots.fresh_state(state)
		jimin.reset()
		_apply_story()
	_set_mode(Mode.TITLE)

func _build_interface() -> void:
	_screen.theme = UiKit.theme(); _screen.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for panel: Control in [hud, dialog, challenge, question, title, menu]: _screen.add_child(panel)

func _connect_signals() -> void:
	streamer.open_chunks_changed.connect(_on_chunks_changed)
	hud.touch.camera_dragged.connect(player.camera.drag)
	hud.pause_requested.connect(_set_mode.bind(Mode.PAUSED))
	hud.action_requested.connect(run_action)
	hud.radio_requested.connect(_cycle_radio)
	dialog.accepted.connect(_on_dialog_accepted)
	dialog.closed.connect(_on_dialog_closed)
	challenge.attempted.connect(save)
	challenge.completed.connect(_on_challenge_completed)
	challenge.closed.connect(_set_mode.bind(Mode.WALKING))
	question.completed.connect(_on_question_completed)
	question.closed.connect(_set_mode.bind(Mode.WALKING))
	title.play_requested.connect(_open_story)
	title.delete_requested.connect(_delete_story)
	menu.play_requested.connect(_set_mode.bind(Mode.WALKING))
	menu.quality_chosen.connect(_on_quality_chosen)
	menu.diagnostics_toggled.connect(_set_diagnostics)
	menu.delete_requested.connect(_delete_story)

func _set_mode(new_mode: Mode) -> void:
	mode = new_mode
	var walking: bool = mode == Mode.WALKING
	player.controls_enabled = walking
	player.touch_input = Vector2.ZERO
	hud.set_active(walking)
	_sync_radio()
	dialog.visible = mode == Mode.DIALOG
	challenge.visible = mode == Mode.CHALLENGE
	question.visible = mode == Mode.QUESTION
	title.hide()
	menu.hide()
	if mode == Mode.TITLE:
		title.open(store.list_slots(), _stories.active_id)
	if mode == Mode.PAUSED:
		menu.open(state, _stories.active_id)
		save()

func _go_back() -> void:
	match mode:
		Mode.TITLE:
			title.cancel_delete()
		Mode.WALKING:
			_set_mode(Mode.PAUSED)
		Mode.PAUSED:
			if not menu.cancel_delete():
				_set_mode(Mode.WALKING)
		Mode.CHALLENGE, Mode.QUESTION:
			_set_mode(Mode.WALKING)
		Mode.DIALOG:
			_on_dialog_closed()

func _update_action() -> void:
	var story: ExpeditionState.StoryState = state.expedition.story
	var travel: RiverTravel = state.river_travel if story.manaus_lit else null
	var sailing: bool = state.is_sailing()
	var spot: Vector2 = base.boat.spot() if sailing else player.spot()
	_action = Interactions.available(
		spot, state.aboard, state.chapter, travel, state.encontro, story.encontro_lit, state.careiro,
		story.careiro_lit, state.novo, story.novo_airao_lit, state.pirate, state.ita, story.itacoatiara_lit
	)
	if _action == Interactions.NONE and not state.aboard and jimin.visible and jimin.walk.can_pet(spot):
		_action = Interactions.PET_JIMIN
	hud.set_action(Interactions.prompt(_action))
	hud.set_place(WorldLayout.place_name(spot, state.aboard))
	hud.minimap.track(spot, player.facing_yaw(), sailing)
	var objective: ObjectiveGuidance
	if story.novo_airao_lit and not state.pirate.escape_done:
		objective = state.pirate.objective()
	elif story.novo_airao_lit:
		objective = state.ita.objective(spot, sailing, story.itacoatiara_lit)
	elif story.careiro_lit:
		objective = state.novo.objective(spot, sailing, story.novo_airao_lit)
	elif story.encontro_lit:
		objective = state.careiro.objective(spot, sailing, story.careiro_lit)
	elif travel != null:
		objective = travel.objective(spot, sailing, state.encontro)
	else:
		objective = state.chapter.objective(spot)
	jimin.hint_target = objective.target_position
	hud.minimap.set_objective(objective)
	hud.expedition_strip.refresh(state.expedition, objective, spot)

func _check_river_arrival() -> void:
	if not state.is_sailing():
		return
	var spot: Vector2 = base.boat.spot()
	if state.expedition.story.novo_airao_lit:
		if not state.ita.arrived and WorldLayout.at_ita_dock(spot):
			state.ita.arrived = true
			hud.notify_player(ItacoatiaraChapter.ARRIVAL_TEXT, 10.0, true)
			save()
	elif state.expedition.story.careiro_lit:
		if not state.novo.arrived and WorldLayout.at_novo_dock(spot):
			state.novo.arrived = true
			hud.notify_player(NovoAiraoChapter.ARRIVAL_TEXT, 10.0, true)
			save()
	elif state.expedition.story.encontro_lit:
		if not state.careiro.arrived and WorldLayout.at_careiro_dock(spot):
			state.careiro.arrived = true
			hud.notify_player(CareiroChapter.ARRIVAL_TEXT, 10.0, true)
			save()
	elif not state.river_travel.arrived and WorldLayout.at_confluence(spot):
		state.river_travel.arrived = true
		hud.notify_player("Você chegou ao Encontro das Águas!", 5.0)
		save()

func _on_dialog_accepted() -> void:
	if _dialog_kind == Interactions.GUARDIAN:
		state.encontro.hear_guardian(state.river_travel, state.expedition)
		_dialog_kind = ""
		_update_action()
		save()
		_ask_encontro_survey()
		return
	state.dialog_done = true
	challenge.open(ChallengeSession.new(GradeBands.DEFAULT_BAND, state.adaptive))
	_set_mode(Mode.CHALLENGE)
	save()

func _on_dialog_closed() -> void:
	# Reaching the offer counts as having heard the whole dialog.
	if _dialog_kind == "challenge":
		state.dialog_done = state.dialog_done or dialog.flow.is_offer()
	_set_mode(Mode.WALKING)
	if _dialog_kind == "atlas" and state.chapter.receive_atlas(state.expedition):
		hud.notify_player("Trabalho aceito na banca 7. Primeira parcela a caminho.", 5.0)
	elif _dialog_kind == "landmark" and _landmark_new:
		var entry: Dictionary = ManausChapter.landmark(_landmark_id)
		if state.chapter.step == ManausChapter.STEP_HOLD:
			hud.notify_player("Centro conhecido.", 4.0)
		else:
			hud.notify_player(
				"Conhecido: %s (%d/%d)" % [
					entry["name"], state.chapter.visited_count(), ManausChapter.LANDMARKS.size()
				], 5.0
			)
	_dialog_kind = ""
	_update_action()
	save()

func _on_question_completed(choices: Array[int]) -> void:
	_set_mode(Mode.WALKING)
	match _question_kind:
		"gauge":
			if state.chapter.answer_gauge():
				hud.notify_player("Régua lida.", 4.0)
		"forecast":
			var choice: String = ManausChapter.FORECASTS[choices[1]] if choices.size() > 1 else ""
			if state.chapter.register_forecast(choice):
				hud.notify_player(
					"Previsão registrada. Marcos: %d/%d." % [
						state.chapter.visited_count(), ManausChapter.LANDMARKS.size()
					], 6.0
				)
		"hold":
			var granted: bool = state.chapter.complete_hold(state.expedition)
			_show_lighthouse()
			hud.notify_player(
				"O Farol de Manaus está aceso! R$ 80 e 60 de respeito." if granted
				else "Porão carregado sem passar do limite.", 7.0
			)
		Interactions.SCALE, Interactions.MEASURE:
			var is_scale: bool = _question_kind == Interactions.SCALE
			var granted: bool = state.river_travel.record_answer(is_scale, state.expedition)
			_show_lighthouse()
			if granted:
				hud.notify_player("Travessia registrada! R$ %d e %d de respeito." % [
					RiverTravel.REWARD_COINS, RiverTravel.REWARD_RESPECT
				], 7.0)
			else:
				hud.notify_player("Escala registrada no Atlas." if is_scale else "Medição registrada no Atlas.")
		Interactions.SURVEY:
			state.encontro.record_survey(state.river_travel, state.expedition)
			hud.notify_player("Distâncias registradas no Atlas.")
		Interactions.CAREIRO_FAIR:
			if state.careiro.complete_fair(state.expedition): _reward("Abastecimento planejado!", CareiroChapter.REWARD_COINS, CareiroChapter.REWARD_RESPECT)
		Interactions.NOVO_FISH:
			if state.novo.complete_fish(state.expedition): _reward("Peixe solto para crescer!", NovoAiraoChapter.REWARD_COINS, NovoAiraoChapter.REWARD_RESPECT)
		Interactions.PIRATE_RACE:
			if state.pirate.complete_race(state.expedition): _reward("Corrida vencida na conta!", PirateRace.RACE_REWARD_COINS, PirateRace.RACE_REWARD_RESPECT)
		Interactions.PIRATE_ESCAPE:
			if state.pirate.complete_escape(state.expedition): _reward("Escapou dos piratas sem briga!", PirateRace.ESCAPE_REWARD_COINS, PirateRace.ESCAPE_REWARD_RESPECT)
		Interactions.ITA_FREIGHT:
			if state.ita.complete_freight(state.expedition): _reward("Parcela da dívida do pai paga!", ItacoatiaraChapter.REWARD_COINS, ItacoatiaraChapter.REWARD_RESPECT)
	_question_kind = ""
	_update_action()
	save()

func _reward(text: String, coins: int, respect: int) -> void:
	hud.notify_player("%s R$ %d e %d de respeito." % [text, coins, respect], 7.0)

func _light_encontro() -> void:
	if state.encontro.light(state.river_travel, state.expedition):
		base.boat.careiro_open = true
		_show_lighthouse(); _update_action(); _reward("O Farol do Encontro está aceso!", EncontroChapter.REWARD_COINS, EncontroChapter.REWARD_RESPECT); save()

func _light_careiro() -> void:
	if state.careiro.light(state.expedition):
		_show_lighthouse(); _update_action(); _reward("O Farol de Careiro está aceso!", CareiroChapter.LIGHT_REWARD_COINS, CareiroChapter.LIGHT_REWARD_RESPECT); save()

func _light_novo() -> void:
	if state.novo.light(state.expedition):
		base.boat.ita_open = true
		_show_lighthouse(); _update_action(); _reward("O Farol de Novo Airão está aceso!", NovoAiraoChapter.LIGHT_REWARD_COINS, NovoAiraoChapter.LIGHT_REWARD_RESPECT); save()

func _light_ita() -> void:
	if state.ita.light(state.expedition):
		_show_lighthouse(); _update_action(); _reward("O Farol de Itacoatiara está aceso! Rota segura, sem pedágio.", ItacoatiaraChapter.LIGHT_REWARD_COINS, ItacoatiaraChapter.LIGHT_REWARD_RESPECT); save()

func _on_challenge_completed() -> void:
	state.challenge_done = true; save()

func _on_quality_chosen(choice: int) -> void:
	state.quality_choice = choice; policy.choose(choice); _apply_quality(); save()

func _set_diagnostics(shown: bool) -> void:
	state.diagnostics = shown; diagnostics.visible = shown; menu.set_diagnostics(shown); save()

func _on_chunks_changed(open_chunks: Array[int]) -> void:
	crowd.set_open_chunks(open_chunks, player.spot()); _apply_detail_distance(); _show_lighthouse()

func _place_player() -> void:
	var sailing: bool = state.is_sailing()
	if sailing:
		state.river_travel.departed = true
	var boat_spot: Vector2 = Vector2(state.position.x, state.position.z) if sailing else WorldLayout.BOAT_DOCK
	if not sailing and WorldLayout.CAREIRO_DECK.has_point(Vector2(state.position.x, state.position.z)):
		boat_spot = WorldLayout.CAREIRO_DOCK
	if not sailing and WorldLayout.NOVO_DECK.has_point(Vector2(state.position.x, state.position.z)):
		boat_spot = WorldLayout.NOVO_DOCK
	if not sailing and WorldLayout.ITA_DECK.has_point(Vector2(state.position.x, state.position.z)):
		boat_spot = WorldLayout.ITA_DOCK
	base.boat.careiro_open = state.expedition.story.encontro_lit
	base.boat.novo_open = state.expedition.story.careiro_lit
	base.boat.ita_open = state.expedition.story.novo_airao_lit
	base.boat.restore(boat_spot, state.yaw if sailing else WorldLayout.BOAT_DOCK_YAW)
	base.boat.set_aboard(state.aboard, sailing)
	player.boat = base.boat if sailing else null
	player.camera.set_aboard(state.aboard, sailing)
	player.teleport(base.boat.helm_position() if sailing else state.position, state.yaw)
	crowd.set_open_chunks(streamer.ready_chunks(), player.spot(), true)
	_show_lighthouse()
	_sync_radio()

func _apply_story() -> void:
	_since_save = 0.0; policy.choose(state.quality_choice); _apply_quality()
	diagnostics.visible = state.diagnostics; base.boat.apply_style(state.pirate.style); _place_player()

func _set_aboard(aboard: bool) -> void:
	var at_careiro: bool = state.expedition.story.encontro_lit and (
		WorldLayout.CAREIRO_DECK.has_point(player.spot())
		or (state.is_sailing() and WorldLayout.at_careiro_dock(base.boat.spot()))
	)
	var at_novo: bool = state.expedition.story.careiro_lit and (
		WorldLayout.NOVO_DECK.has_point(player.spot())
		or (state.is_sailing() and WorldLayout.at_novo_dock(base.boat.spot()))
	)
	var at_ita: bool = state.expedition.story.novo_airao_lit and (
		WorldLayout.ITA_DECK.has_point(player.spot())
		or (state.is_sailing() and WorldLayout.at_ita_dock(base.boat.spot()))
	)
	state.aboard = aboard
	var notice: String
	if state.is_sailing():
		state.river_travel.departed = true
		var dock: Vector2 = WorldLayout.ITA_DOCK if at_ita else WorldLayout.NOVO_DOCK if at_novo else WorldLayout.CAREIRO_DOCK if at_careiro else WorldLayout.BOAT_DOCK
		state.position = Vector3(dock.x, WorldLayout.WATER_Y, dock.y)
		state.yaw = WorldLayout.BOAT_DOCK_YAW
		notice = "Avance para navegar. Use os lados para virar."
	elif aboard:
		state.position = WorldLayout.DECK_SPOT
		state.yaw = WorldLayout.BOAT_DOCK_YAW
		notice = "Bem-vindo a bordo!"
	elif at_ita:
		var ita_landing: Vector2 = WorldLayout.ITA_LANDING
		state.position = Vector3(ita_landing.x, WorldLayout.ITA_DECK_Y, ita_landing.y)
		state.yaw = PI
		state.ita.arrived = true
		notice = ItacoatiaraChapter.ARRIVAL_TEXT
	elif at_novo:
		var novo_landing: Vector2 = WorldLayout.NOVO_LANDING
		state.position = Vector3(novo_landing.x, WorldLayout.NOVO_DECK_Y, novo_landing.y)
		state.yaw = PI
		state.novo.arrived = true
		notice = NovoAiraoChapter.ARRIVAL_TEXT
	elif at_careiro:
		var landing: Vector2 = WorldLayout.CAREIRO_LANDING
		state.position = Vector3(landing.x, WorldLayout.CAREIRO_DECK_Y, landing.y)
		state.yaw = PI
		state.careiro.arrived = true
		notice = CareiroChapter.ARRIVAL_TEXT
	else:
		state.position = WorldLayout.PIER_SPOT
		state.yaw = PI
		notice = "De volta ao porto."
	_place_player()
	_update_action()
	hud.notify_player(notice, 10.0 if (at_careiro or at_novo or at_ita) and not aboard else 5.0 if state.is_sailing() else 2.5, (at_careiro or at_novo or at_ita) and not aboard)
	save()

func _cycle_radio() -> void:
	if mode == Mode.WALKING and state.aboard:
		radio.cycle()
		_sync_radio()
		hud.notify_player("Rádio: " + radio.station_name(), 2.5)

func _sync_radio() -> void:
	if not is_node_ready():
		return
	radio.set_audible(mode == Mode.WALKING and state.aboard)
	hud.set_radio(state.aboard, radio.station_name(), radio.station != RadioLoops.Station.OFF)

func _show_lighthouse() -> void:
	var encontro_lit: bool = state.expedition.story.encontro_lit
	base.encontro.set_progress(state.river_travel.is_complete() and not encontro_lit, encontro_lit)
	base.careiro.set_lit(state.expedition.story.careiro_lit)
	base.novo.set_lit(state.expedition.story.novo_airao_lit)
	base.ita.set_lit(state.expedition.story.itacoatiara_lit)
	var waterfront: MapChunk = streamer.get_chunk(WorldLayout.CHUNK_WATERFRONT)
	if waterfront != null:
		waterfront.set_lighthouse_lit(state.expedition.story.manaus_lit)

func _apply_quality() -> void:
	var level: QualityPolicy.Level = policy.settings()
	_apply_resolution()
	base.set_view_distance(level.view_distance)
	base.set_sun_shadows(level.shadows)
	player.camera.set_view_distance(level.view_distance)
	crowd.set_quality(level, player.spot())
	jimin.set_draw_distance(level.detail_distance)
	_apply_detail_distance()

func _apply_resolution() -> void:
	var window_size: Vector2i = get_window().size
	var short_side: float = maxf(1.0, minf(window_size.x, window_size.y))
	var cap: float = minf(1.0, MAX_SHORT_SIDE / short_side)
	get_viewport().scaling_3d_scale = policy.settings().resolution_scale * cap

func _apply_detail_distance() -> void:
	for node: Node in get_tree().get_nodes_in_group(SignLabel.GROUP):
		(node as SignLabel).visibility_range_end = policy.settings().detail_distance

## Keeps text readable in portrait and clear of the camera notch.
func _fit_screen() -> void:
	var window: Window = get_window()
	var is_portrait: bool = window.size.y > window.size.x
	var wanted: Vector2i = PORTRAIT_BASE if is_portrait else LANDSCAPE_BASE
	if window.content_scale_size != wanted:
		window.content_scale_size = wanted
	_apply_resolution()
	if not OS.has_feature("mobile"):
		return
	var safe: Rect2i = DisplayServer.get_display_safe_area()
	var scale_factor: float = _screen.get_viewport_rect().size.x / maxf(1.0, window.size.x)
	_screen.offset_left = maxf(0.0, safe.position.x) * scale_factor
	_screen.offset_top = maxf(0.0, safe.position.y) * scale_factor
	_screen.offset_right = -maxf(0.0, window.size.x - safe.end.x) * scale_factor
	_screen.offset_bottom = -maxf(0.0, window.size.y - safe.end.y) * scale_factor
