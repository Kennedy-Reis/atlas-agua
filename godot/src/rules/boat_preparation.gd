class_name BoatPreparation
extends RefCounted
## The cargo clipboard rules and item rows are checked against TypeScript.

const ESSENTIAL_ITEM_IDS: Array[String] = ["bussola_solar", "sonda_fluvial", "lanterna_igapo"]

const EXPEDITION_ITEMS: Array = [
	{
		"id": "bussola_solar",
		"name": "Bússola Solar de Samuel",
		"category": "instrumento",
		"weightKg": 6,
		"cost": 15,
		"essential": true,
		"description": "Indica rumo exato entre Manaus, Careiro, Novo Airão e Parintins.",
	},
	{
		"id": "sonda_fluvial",
		"name": "Sonda Hidrométrica",
		"category": "instrumento",
		"weightKg": 12,
		"cost": 20,
		"essential": true,
		"description": "Mede temperatura, pH e velocidade no Encontro das Águas.",
	},
	{
		"id": "lanterna_igapo",
		"name": "Lanterna de Igapó",
		"category": "instrumento",
		"weightKg": 8,
		"cost": 15,
		"essential": true,
		"description": "Revela marcas ocultas e pegadas na mata alagada de Anavilhanas.",
	},
	{
		"id": "galao_extra",
		"name": "Galão de Biocombustível",
		"category": "suprimento",
		"weightKg": 14,
		"cost": 15,
		"essential": false,
		"fuelBonus": 40,
		"description": "Amplia a autonomia do barco para cruzar os grandes rios.",
	},
	{
		"id": "cesta_farinha",
		"name": "Cesta de Castanha e Farinha",
		"category": "suprimento",
		"weightKg": 10,
		"cost": 10,
		"essential": false,
		"description": "Provisões da bioeconomia local para compartilhar com ribeirinhos.",
	},
	{
		"id": "maraca_festiva",
		"name": "Maracá de Parintins",
		"category": "cultura",
		"weightKg": 5,
		"cost": 10,
		"essential": false,
		"description": "Instrumento artesanal que ressoa com os cantos da Ilha Tupinambarana.",
	},
	{
		"id": "ancora_ferro",
		"name": "Âncora Pesada de Ferro",
		"category": "suprimento",
		"weightKg": 28,
		"cost": 25,
		"essential": false,
		"description": "Pesada demais para um barco regional leve — cuidado com a carga!",
	},
]


static func get_rules(band: String, level: int) -> Dictionary:
	if band == GradeBands.SIXTH_SEVENTH:
		return {
			"budget": 65 if level == 3 else 70,
			"maxCargoKg": 40 if level == 3 else 42,
			"requiredIds": ESSENTIAL_ITEM_IDS,
			"minOptionalCount": 1,
			"minFuelBonus": 0,
			"guidance": (
				"Inclua os 3 instrumentos essenciais e pelo menos 1 provisão extra "
				+ "sem ultrapassar o limite de peso (kg) nem o orçamento de Manaus."
			),
		}
	return {
		"budget": 75,
		"maxCargoKg": 52,
		"requiredIds": ESSENTIAL_ITEM_IDS,
		"minOptionalCount": 2,
		"minFuelBonus": 40,
		"guidance": (
			"Peso ≤ 52 kg e custo ≤ 75 moedas. Leve os 3 essenciais, 2 extras "
			+ "e a maior autonomia de combustível que couber."
		),
	}
