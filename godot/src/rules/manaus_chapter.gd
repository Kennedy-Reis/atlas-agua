class_name ManausChapter
extends RefCounted
## The Manaus chapter as plain data and a step machine: receive the Atlas,
## read the gauge, register the rain forecast, know the centre, load the
## hold and light the lighthouse. Player text is Portuguese; the numbers in
## the questions are marks in the world, not real river data.

const STEP_ATLAS: String = "atlas"
const STEP_GAUGE: String = "gauge"
const STEP_FORECAST: String = "forecast"
const STEP_LANDMARKS: String = "landmarks"
const STEP_HOLD: String = "hold"
const STEP_DONE: String = "done"
const STEPS: Array[String] = [
	STEP_ATLAS, STEP_GAUGE, STEP_FORECAST, STEP_LANDMARKS, STEP_HOLD, STEP_DONE,
]

const FORECAST_RAIN: String = "chuva_a_tarde"
const FORECAST_DRY: String = "sem_chuva_a_tarde"
const FORECASTS: Array[String] = [FORECAST_RAIN, FORECAST_DRY]

const GAUGE_SPOT: Vector2 = Vector2(17.5, 53.5)
const GUARD_SPOT: Vector2 = Vector2(19.0, 52.0)
const HOLD_SPOT: Vector2 = Vector2(31.5, 54.5)
const LIGHTHOUSE_SPOT: Vector2 = Vector2(44.5, 55.6)
const REACH: float = 3.6

## Landmark names and info lines match the web game data word for word. The
## creek landmark has no place on this map yet, so it is not part of the visit.
const LANDMARKS: Array[Dictionary] = [
	{
		"id": "mercado_adolpho_lisboa",
		"name": "Mercado Adolpho Lisboa",
		"cue": "na fachada voltada para a orla",
		"spot": Vector2(-21, 28.5),
		"info": "O Mercado Adolpho Lisboa abriu em 1883, na beira do Rio Negro. Suas peças de ferro vieram da Europa de navio e foram montadas aqui.",
	},
	{
		"id": "feira_manaus_moderna",
		"name": "Feira da Manaus Moderna",
		"cue": "entre as barracas a leste do Mercado",
		"spot": Vector2(11.5, 19.5),
		"info": "Banana, farinha, tucumã e peixe fresco chegam à feira de barco. Quem compara o preço por quilo compra melhor!",
	},
	{
		"id": "teatro_amazonas",
		"name": "Teatro Amazonas",
		"cue": "no Largo de São Sebastião, em frente à escadaria",
		"spot": Vector2(27, -75.4),
		"info": "O Teatro Amazonas abriu em 1896, no tempo da borracha. Sua cúpula tem cerca de 36 mil peças de cerâmica, com as cores da bandeira do Brasil!",
	},
	{
		"id": "porto_flutuante",
		"name": "Porto Flutuante",
		"cue": "no cais, ao fim da rampa da orla",
		"spot": Vector2(21, 52),
		"info": "O cais do Porto de Manaus flutua: ele sobe quando o Rio Negro enche e desce quando o rio seca. Entre a cheia e a seca, a água costuma variar cerca de 10 metros!",
	},
]

static var _atlas: ObjectiveGuidance = ObjectiveGuidance.new(
	"Trabalhe na banca 7 da Dona Raimunda",
	"Erick, 17 anos: procure Dona Raimunda na banca 7 em frente ao Mercado Adolpho Lisboa e escolha Conversar. É o primeiro trabalho para pagar a parcela e recuperar o barco do pai.",
	DialogFlow.SPEAKER, WorldLayout.VENDOR
)
static var _gauge: ObjectiveGuidance = ObjectiveGuidance.new(
	"Leia a régua do rio no porto",
	"Vá ao cais do Porto Flutuante e escolha Ler a régua junto ao guarda. Compare as marcas para calcular quanto o rio subiu.",
	"Régua do rio", GAUGE_SPOT
)
static var _forecast: ObjectiveGuidance = ObjectiveGuidance.new(
	"Registre a previsão com o guarda",
	"Fale com o Guarda do Porto junto à régua do rio no cais flutuante. Escolha Registrar previsão e diga se espera chuva à tarde.",
	"Guarda do Porto", GUARD_SPOT
)
static var _hold: ObjectiveGuidance = ObjectiveGuidance.new(
	"Carregue o porão no Porto Flutuante",
	"Vá até as caixas no cais do Porto Flutuante e escolha Carregar o porão. Calcule quantas caixas cabem sem exceder o limite para acender o Farol de Manaus.",
	"Caixas do porão", HOLD_SPOT
)

var step: String = STEP_ATLAS
var forecast: String = ""
var visited: Array[String] = []


func is_done() -> bool:
	return step == STEP_DONE


func visited_count() -> int:
	return visited.size()


static func landmark(landmark_id: String) -> Dictionary:
	for entry: Dictionary in LANDMARKS:
		if entry["id"] == landmark_id:
			return entry
	return {}


func objective(player: Vector2) -> ObjectiveGuidance:
	match step:
		STEP_ATLAS:
			return _atlas
		STEP_GAUGE:
			return _gauge
		STEP_FORECAST:
			return _forecast
		STEP_LANDMARKS:
			return _landmark_objective(player)
	return _hold


func _landmark_objective(player: Vector2) -> ObjectiveGuidance:
	var nearest: Dictionary = {}
	var best_distance: float = INF
	for entry: Dictionary in LANDMARKS:
		if visited.has(entry["id"]):
			continue
		var distance: float = player.distance_squared_to(entry["spot"] as Vector2)
		if distance < best_distance:
			best_distance = distance
			nearest = entry
	if nearest.is_empty():
		return _hold
	var target: String = str(nearest["name"])
	return ObjectiveGuidance.new(
		"Visite: " + target,
		"Procure %s %s. Ao chegar, escolha Conhecer. Marcos visitados: %d de %d." % [
			target, nearest["cue"], visited_count(), LANDMARKS.size(),
		], target, nearest["spot"] as Vector2
	)


func receive_atlas(expedition: ExpeditionState) -> bool:
	if step != STEP_ATLAS:
		return false
	expedition.story.intro_seen = true
	expedition.story.atlas_received = true
	step = STEP_GAUGE
	return true


func answer_gauge() -> bool:
	if step != STEP_GAUGE:
		return false
	step = STEP_FORECAST
	return true


func register_forecast(choice: String) -> bool:
	if step != STEP_FORECAST or not FORECASTS.has(choice):
		return false
	forecast = choice
	step = STEP_HOLD if visited_count() >= LANDMARKS.size() else STEP_LANDMARKS
	return true


## Counts the first visit to each landmark; repeats change nothing.
## Returns true when this visit is new.
func visit_landmark(landmark_id: String) -> bool:
	if landmark(landmark_id).is_empty() or visited.has(landmark_id):
		return false
	visited.append(landmark_id)
	if step == STEP_LANDMARKS and visited_count() >= LANDMARKS.size():
		step = STEP_HOLD
	return true


## Lights the lighthouse and grants the phase reward exactly once.
## Returns true when the reward was granted by this call.
func complete_hold(expedition: ExpeditionState) -> bool:
	var story: ExpeditionState.StoryState = expedition.story
	var granted: bool = not expedition.completed_phases.has("fase1_porto")
	story.manaus_hold_solved = true
	story.manaus_lit = true
	expedition.boat_prepared = true
	expedition.seals["manaus"] = true
	if granted:
		var phase: Dictionary = Mission.PHASES["fase1_porto"]
		expedition.coins += JsonRead.number(phase, "rewardCoins", 80)
		expedition.respect += JsonRead.number(phase, "rewardRespect", 60)
		expedition.completed_phases.append("fase1_porto")
	step = STEP_DONE
	return granted


func to_dict() -> Dictionary:
	return {"step": step, "forecast": forecast, "visited": visited.duplicate()}


## Reads the saved chapter. A save from before the chapter starts it
## cleanly; a save with the lighthouse already lit is never rewound.
static func restored(data: Dictionary, manaus_lit: bool) -> ManausChapter:
	var chapter: ManausChapter = ManausChapter.new()
	if manaus_lit:
		chapter.step = STEP_DONE
		return chapter
	var saved_step: String = JsonRead.text(data, "step", STEP_ATLAS)
	chapter.step = saved_step if STEPS.has(saved_step) else STEP_ATLAS
	var saved_forecast: String = JsonRead.text(data, "forecast", "")
	chapter.forecast = saved_forecast if FORECASTS.has(saved_forecast) else ""
	for entry: Variant in JsonRead.array(data, "visited"):
		if entry is String and not landmark(str(entry)).is_empty() and not chapter.visited.has(entry):
			chapter.visited.append(str(entry))
	return chapter


static func atlas_dialog() -> Array[String]:
	return [
		"Égua, Erick! Chega mais, mano. Tu tem 17 anos, conhece esse porto todo e hoje começa a trabalhar comigo aqui na banca 7.",
		"Sou a Dona Raimunda, feirante mais antiga em frente ao Mercado Adolpho Lisboa. Peso tudo nesta balança, sem errar troco nem margem.",
		"Tua avó, Dona Sabrina, te entregou o Atlas das Águas: o caderno de rotas dela, com os seis faróis apagados. Farol apagado é rota perigosa, e o povo paga pedágio pro Seu Acelino.",
		"Teu pai, o Comandante Kennedy, perdeu o barco dele numa aposta de dominó com o Seu Acelino. O barco ficou retido como garantia da dívida.",
		"Tu vai recuperar o barco trabalhando: feira, frete, pesca e corrida. Cada município paga uma parcela, e cada farol aceso abre rota segura, sem pedágio.",
		"Começa aqui comigo, depois lê a régua do rio no porto, registra a previsão com o guarda, conhece o centro e carrega o porão sem passar do limite.",
		ManauaraCulture.RAIMUNDA_LINES[1],
		"Dinheiro tu ganha e gasta, Erick. Nome tu constrói uma vez só. Bora trabalhar, que a primeira parcela não espera.",
	]


func reminder_dialog() -> Array[String]:
	return [
		"Erick, o Atlas da tua avó Dona Sabrina já está nas tuas mãos. " + objective(WorldLayout.VENDOR).guidance,
		"Medir certo é mais rápido do que adivinhar.",
	]


static func gauge_questions() -> Array[Dictionary]:
	return [{
		"title": "A régua do rio",
		"question": "Na régua do cais, a marca de ontem estava em 42 cm e a de hoje está em 67 cm. Quantos centímetros o rio subiu?",
		"options": ["19 cm", "25 cm", "42 cm"],
		"correct": 1,
		"wrong": "Ainda não. Subtraia a marca de ontem da marca de hoje: 67 − 42.",
		"right": "Isso: 67 − 42 = 25 cm. O rio subiu 25 centímetros de ontem para hoje.",
	}]


static func forecast_questions() -> Array[Dictionary]:
	return [
		{
			"title": "A previsão de chuva",
			"question": "O guarda anotou os últimos 10 dias: choveu à tarde em 7 deles. Em quantos dias de cada 10 choveu à tarde?",
			"options": ["3 em 10", "7 em 10", "10 em 10"],
			"correct": 1,
			"wrong": "Ainda não. Conte os dias com chuva à tarde: foram 7 dos 10 dias anotados.",
			"right": "Isso: choveu à tarde em 7 de cada 10 dias. Chuva à tarde é o costume aqui.",
		},
		{
			"title": "Registre sua previsão",
			"question": "E hoje à tarde, o que você prevê? O Atlas guarda a previsão e compara com o que acontecer.",
			"options": ["Chuva à tarde", "Sem chuva à tarde"],
			"correct": -1,
			"wrong": "",
			"right": "Previsão registrada no Atlas. Depois comparamos o previsto com o medido.",
		},
	]


## The canonical hold challenge as panel questions, with the wrong-choice
## explanation prepared for every option.
static func hold_intro() -> String:
	var scenario: Dictionary = HoldChallenge.solve_hold(HoldChallenge.CANONICAL_SCENARIO)
	return (
		"Porão: %s. Caixa: %s, %s kg cada. Limite de peso: %s kg."
		% [
			HoldChallenge.format_dimensions(scenario["holdDm"] as Dictionary),
			HoldChallenge.format_dimensions(scenario["boxDm"] as Dictionary),
			NumberFormat.plain(JsonRead.number(scenario, "boxWeightKg", 0)),
			NumberFormat.plain(JsonRead.number(scenario, "weightLimitKg", 0)),
		]
	)


static func hold_questions(draw: Callable) -> Array[Dictionary]:
	var scenario: Dictionary = HoldChallenge.solve_hold(HoldChallenge.CANONICAL_SCENARIO)
	var questions: Array[Dictionary] = []
	for step_data: Dictionary in HoldChallenge.build_hold_steps(scenario, draw):
		var options: Array[String] = []
		var wrongs: Array[String] = []
		var correct: int = -1
		for value: Variant in step_data["options"]:
			var number: float = float(str(value))
			options.append("%s caixas" % NumberFormat.plain(number))
			wrongs.append(HoldChallenge.explain_wrong_choice(scenario, str(step_data["id"]), number))
			if number == float(str(step_data["answer"])):
				correct = options.size() - 1
		questions.append({
			"title": str(step_data["title"]),
			"question": str(step_data["question"]),
			"options": options,
			"correct": correct,
			"wrong_by_option": wrongs,
			"right": str(step_data["explanation"]),
			"hint": str(step_data["hint"]),
		})
	return questions
