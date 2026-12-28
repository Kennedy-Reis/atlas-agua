class_name Story
extends RefCounted
## Pure story progression, choices and challenges. Lighthouse rows and month
## names are checked against TypeScript in the golden test.

const LIGHTHOUSES: Array = [
	{
		"id": "manaus",
		"name": "Farol de Manaus",
		"setting": "Manaus · carregar o barco",
	},
	{
		"id": "encontro",
		"name": "Farol do Encontro das Águas",
		"setting": "Encontro · medir o rio",
	},
	{
		"id": "careiro",
		"name": "Farol de Careiro da Várzea",
		"setting": "Careiro · feira justa",
	},
	{
		"id": "novo_airao",
		"name": "Farol de Novo Airão",
		"setting": "Novo Airão · tempo do peixe",
	},
	{
		"id": "itacoatiara",
		"name": "Farol de Itacoatiara",
		"setting": "Itacoatiara · rota e relógio",
	},
	{
		"id": "parintins",
		"name": "Farol de Parintins",
		"setting": "Parintins · repartir a festa",
	},
]

static func get_story_objective(story: ExpeditionState.StoryState) -> Dictionary:
	if not (story.atlas_received):
		return {
			"title": "Receba o Atlas do avô",
			"text": "Fale com a Dona Raimunda no porto de Manaus.",
			"nextDestination": "Manaus",
		}
	if not (story.manaus_lit):
		return {
			"title": "Carregue o barco sem passar do limite",
			"text": "Some os pesos na prancheta e acenda o Farol de Manaus.",
			"nextDestination": "Manaus",
		}
	if not (story.encontro_lit):
		return {
			"title": "Meça o rio com a Cobra Grande",
			"text": "Navegue até o Encontro das Águas e acenda o farol de lá.",
			"nextDestination": "Encontro das Águas",
		}
	if not (story.careiro_lit):
		return {
			"title": "Organize a feira justa de Careiro",
			"text": "Navegue até Careiro da Várzea e abra a banca da feira com a Dona Raimunda.",
			"nextDestination": "Careiro da Várzea",
		}
	if not (story.novo_airao_lit):
		return {
			"title": "Aprenda o tempo do peixe com a Iara",
			"text": "Navegue até Novo Airão e Anavilhanas: meça o peixe, confira o defeso e decida.",
			"nextDestination": "Novo Airão",
		}
	if not (story.itacoatiara_lit):
		return {
			"title": "Itacoatiara: a rota do Curupira",
			"text": "Siga o feixe dourado até Itacoatiara e planeje tempo, combustível e rota antes da chuva.",
			"nextDestination": "Itacoatiara",
		}
	if not (story.parintins_lit):
		return {
			"title": "Reparta a festa de Parintins",
			"text": "Navegue até Parintins e reparta entre Garantido e Caprichoso com justiça.",
			"nextDestination": "Parintins",
		}
	if not (story.complete):
		return {
			"title": "Volte a Manaus na cheia",
			"text": "Os seis faróis estão acesos. Fale com a Dona Raimunda e abra a trava do Atlas.",
			"nextDestination": "Manaus",
		}
	return {
		"title": "Rio Livre",
		"text": "A história terminou e o rio continua: navegue, pesque na regra e negocie na feira.",
		"nextDestination": "Rio Livre",
	}


static func resolve_acelino_choice(choice: String, coins: float) -> Dictionary:
	if choice == "atalho":
		var payment: float = 80
		var tow_cost: float = 100
		var coins_after: float = maxf(0, ((coins + payment) - tow_cost))
		return {
			"choice": choice,
			"coinsBefore": coins,
			"coinsAfter": coins_after,
			"respectDelta": 0,
			"fuelDelta": -15,
			"title": "O barco encalhou na lama…",
			"text": (
				"O Seu Acelino pagou R$ %s pela carga extra. Mas barco pesado demais afunda na lama: o reboque "
				+ "custou R$ %s e um tantão de combustível."
			) % [NumberFormat.plain(payment), NumberFormat.plain(tow_cost)],
			"lesson": "Conta inteira: %s + %s − %s = %s. O atalho pagou bem hoje e cobrou caro amanhã." % [
				NumberFormat.plain(coins),
				NumberFormat.plain(payment),
				NumberFormat.plain(tow_cost),
				NumberFormat.plain(coins_after),
			],
		}
	return {
		"choice": choice,
		"coinsBefore": coins,
		"coinsAfter": coins,
		"respectDelta": 50,
		"fuelDelta": 0,
		"title": "Você escolheu o caminho do rio",
		"text": (
			"O Seu Acelino deu de ombros e foi embora na lancha barulhenta. Seu barco segue leve, no limite "
			+ "certo, e a Dona Raimunda acenou orgulhosa do trapiche."
		),
		"lesson": "Quem mede e respeita o limite chega longe. +50 de Respeito no rio.",
	}


static func resolve_acelino_careiro_choice(choice: String, coins: float) -> Dictionary:
	if choice == "atalho":
		var payment: float = 120
		var refund: float = 150
		var coins_after: float = maxf(0, ((coins + payment) - refund))
		return {
			"choice": choice,
			"coinsBefore": coins,
			"coinsAfter": coins_after,
			"respectDelta": 0,
			"fuelDelta": 0,
			"title": "A feira reclamou do peso…",
			"text": (
				"O Seu Acelino pagou R$ %s pela banca sem pesar. Mas saco sem peso certo volta: a Dona Raimunda "
				+ "devolveu R$ %s aos clientes e pesou tudo de novo, com calma."
			) % [NumberFormat.plain(payment), NumberFormat.plain(refund)],
			"lesson": "Conta inteira: %s + %s − %s = %s. Vender sem pesar paga bem hoje e cobra caro amanhã." % [
				NumberFormat.plain(coins),
				NumberFormat.plain(payment),
				NumberFormat.plain(refund),
				NumberFormat.plain(coins_after),
			],
		}
	return {
		"choice": choice,
		"coinsBefore": coins,
		"coinsAfter": coins,
		"respectDelta": 60,
		"fuelDelta": 0,
		"title": "Preço justo, banca de pé",
		"text": (
			"O Seu Acelino foi embora resmungando. A banca da Dona Raimunda vendeu pesado, contado e justo — "
			+ "e a fila de clientes cresceu."
		),
		"lesson": "Quem pesa e conta direito não precisa devolver nada. +60 de Respeito no rio.",
	}


const MONTH_NAMES: Array = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]

static func resolve_acelino_parintins_choice(choice: String, coins: float) -> Dictionary:
	if choice == "atalho":
		var payment: float = 200
		var refund: float = 260
		var coins_after: float = maxf(0, ((coins + payment) - refund))
		return {
			"choice": choice,
			"coinsBefore": coins,
			"coinsAfter": coins_after,
			"respectDelta": 0,
			"fuelDelta": 0,
			"title": "A festa quase não saiu…",
			"text": (
				"O Seu Acelino pagou R$ %s pela festa e quis cobrar das torcidas. Sem tecido repartido, os dois "
				+ "bois pararam: devolver tudo custou R$ %s, e a comunidade refez a partilha, com calma."
			) % [NumberFormat.plain(payment), NumberFormat.plain(refund)],
			"lesson": "Conta inteira: %s + %s − %s = %s. Comprar a festa dos outros paga bem hoje e cobra caro amanhã." % [
				NumberFormat.plain(coins),
				NumberFormat.plain(payment),
				NumberFormat.plain(refund),
				NumberFormat.plain(coins_after),
			],
		}
	return {
		"choice": choice,
		"coinsBefore": coins,
		"coinsAfter": coins,
		"respectDelta": 80,
		"fuelDelta": 0,
		"title": "A festa é de todo mundo",
		"text": (
			"O Seu Acelino olhou os dois bois entrando, vermelho e azul, com tecido, lanche e praça "
			+ "repartidos. Ele guardou a carteira, tirou o chapéu e ficou para assistir. Sem atalho, a rota "
			+ "funcionou — e ele perdeu o argumento."
		),
		"lesson": "Quem reparte com justiça não precisa comprar a festa de ninguém. +80 de Respeito no rio.",
	}


static func build_final_page(achievements: Dictionary) -> Array:
	return ["Acendi %s de 6 faróis do rio, de Manaus a Parintins, antes da grande cheia." % [NumberFormat.plain((achievements["lighthouses"] as float))], "Soltei %s peixes com a Iara para crescerem e se reproduzirem." % [NumberFormat.plain((achievements["releasedFish"] as float))], "Diante do atalho da Veloz do Rio, escolhi o caminho do rio %s %s." % [
		NumberFormat.plain((achievements["riverChoices"] as float)),
		("vez" if ((achievements["riverChoices"] as float) == 1) else "vezes"),
	], "Coletei %s páginas do Atlas e ganhei %s de Respeito no rio." % [
		NumberFormat.plain((achievements["atlasPages"] as float)),
		NumberFormat.plain((achievements["respect"] as float)),
	], (
		"O Coração da Amazônia não estava escondido: estava no acordo entre rio e gente. Agora eu sei "
		+ "manter esse acordo."
	)]


static func count_lighthouses(story: ExpeditionState.StoryState) -> int:
	return story.lit_count()


static func days_until_flood(story: ExpeditionState.StoryState) -> int:
	return maxi(1, 7 - count_lighthouses(story))


static func get_flood_label(story: ExpeditionState.StoryState) -> String:
	if story.complete:
		return "História completa"
	if story.lit_count() == LIGHTHOUSES.size():
		return "A cheia chegou"
	return "Cheia em %d dias" % days_until_flood(story)


static func get_story_destination(phase: String, story: ExpeditionState.StoryState) -> Variant:
	if phase != "livre" or story == null or not story.novo_airao_lit or story.pending_step != null:
		return null
	if not story.itacoatiara_lit:
		return "itacoatiara"
	return null if story.parintins_lit else "parintins"


static func get_current_objective(phase: String, story: ExpeditionState.StoryState) -> Dictionary:
	var meta: Dictionary = Mission.PHASES[phase]
	if story == null or (phase != "livre" and story.encontro_lit):
		return {"chapter": meta["chapterName"], "title": meta["title"], "text": meta["shortObjective"]}
	var objective: Dictionary = get_story_objective(story)
	var chapter: String = meta["chapterName"]
	if phase == "livre" and not story.complete:
		chapter = "História · %s" % objective["nextDestination"]
	return {"chapter": chapter, "title": objective["title"], "text": objective["text"]}


static func count_river_choices(story: ExpeditionState.StoryState) -> int:
	var choices: Array = [story.acelino_choice, story.acelino_careiro_choice, story.acelino_parintins_choice]
	return choices.count("caminho_do_rio")


static func generate_fair_deals(band: String, draw: Callable) -> Array:
	return StoryFair.generate(band, draw)


static func generate_iara_fish_cases(band: String, draw: Callable) -> Array:
	return StoryFish.generate(band, draw)


static func generate_route_challenges(band: String, draw: Callable) -> Array:
	return StoryRoute.generate(band, draw)


static func generate_festival_challenges(band: String, draw: Callable) -> Array:
	return StoryFestival.generate(band, draw)


static func generate_footprints(draw: Callable, length: int = 4) -> Array:
	var prints: Array[String] = []
	for i: int in length:
		var sample: float = draw.call()
		prints.append("esquerda" if sample < 0.5 else "direita")
	return prints


static func footprint_direction(footprint: String) -> String:
	return "direita" if footprint == "esquerda" else "esquerda"


static func next_footprint_index(footprints: Array, index: int, turn: String) -> int:
	var footprint: String = footprints[index]
	return index + 1 if turn == footprint_direction(footprint) else index
