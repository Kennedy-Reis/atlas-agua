class_name Mission
extends RefCounted
## Campaign and boat rules. The golden test compares each phase and route row
## with TypeScript, including the story chase that sits outside the campaign.

const PHASES: Dictionary = {
	"fase1_porto": {
		"id": "fase1_porto",
		"chapterNumber": 1,
		"chapterName": "História · Manaus",
		"title": "O Farol de Manaus",
		"shortObjective": "Receba o Atlas com a Dona Raimunda e carregue o barco sem passar do limite",
		"actionHint": "Siga o feixe dourado até a Dona Raimunda e toque em interagir",
		"municipality": "manaus",
		"rewardCoins": 80,
		"rewardRespect": 60,
		"timeLimitSec": null,
		"targetCount": 1,
		"isActionPhase": false,
	},
	"fase1_corrida": {
		"id": "fase1_corrida",
		"chapterNumber": 1,
		"chapterName": "Fase 1 · Rio Negro",
		"title": "Prova de Velocidade em Manaus",
		"shortObjective": "Embarque e cruze os 5 portais luminosos antes do tempo acabar",
		"actionHint": "Segure SHIFT para Turbo e siga os arcos dourados no radar",
		"municipality": "manaus",
		"rewardCoins": 160,
		"rewardRespect": 120,
		"timeLimitSec": 75,
		"targetCount": 5,
		"isActionPhase": true,
	},
	"fase2_interceptar": {
		"id": "fase2_interceptar",
		"chapterNumber": 2,
		"chapterName": "Fase 2 · Encontro das Águas",
		"title": "Interceptação de Dragas Piratas",
		"shortObjective": "Desative 3 barcos piratas no Encontro das Águas com Pulso Sônico",
		"actionHint": "Chegue perto dos pontos vermelhos no radar e aperte F (ou clique)",
		"municipality": "careiro",
		"rewardCoins": 240,
		"rewardRespect": 180,
		"timeLimitSec": null,
		"targetCount": 3,
		"isActionPhase": true,
	},
	"fase2_santuario": {
		"id": "fase2_santuario",
		"chapterNumber": 2,
		"chapterName": "História · Encontro das Águas",
		"title": "O Farol do Encontro das Águas",
		"shortObjective": "Meça os dois rios com a Cobra Grande e acenda o farol",
		"actionHint": "Atraque em Careiro, desça do barco e suba ao santuário da Cobra Grande",
		"municipality": "careiro",
		"rewardCoins": 200,
		"rewardRespect": 160,
		"timeLimitSec": null,
		"targetCount": 1,
		"isActionPhase": false,
	},
	"fase3_bloqueio": {
		"id": "fase3_bloqueio",
		"chapterNumber": 3,
		"chapterName": "Fase 3 · Anavilhanas",
		"title": "Cerco em Novo Airão",
		"shortObjective": "Destrua 4 boias ilegais em Anavilhanas fugindo das lanchas patrulha",
		"actionHint": "Use F para estourar as boias vermelhas e SHIFT para despistar lanchas",
		"municipality": "novo_airao",
		"rewardCoins": 300,
		"rewardRespect": 240,
		"timeLimitSec": null,
		"targetCount": 4,
		"isActionPhase": true,
	},
	"fase3_santuario": {
		"id": "fase3_santuario",
		"chapterNumber": 3,
		"chapterName": "Fase 3 · Novo Airão",
		"title": "A Trilha do Curupira",
		"shortObjective": "Atraque em Novo Airão e vença o enigma do Altar do Curupira",
		"actionHint": "Atraque no pier verde de Novo Airão e siga pela passarela até o altar",
		"municipality": "novo_airao",
		"rewardCoins": 220,
		"rewardRespect": 180,
		"timeLimitSec": null,
		"targetCount": 1,
		"isActionPhase": false,
	},
	"fase4_comboio": {
		"id": "fase4_comboio",
		"chapterNumber": 4,
		"chapterName": "Fase 4 · Rio Amazonas",
		"title": "Comboio Relâmpago da Bioeconomia",
		"shortObjective": "Atravesse 6 portais até Parintins em 90s sob perseguição total",
		"actionHint": "Use Turbo e Pulso para afastar lanchas interceptadoras",
		"municipality": "parintins",
		"rewardCoins": 420,
		"rewardRespect": 320,
		"timeLimitSec": 90,
		"targetCount": 6,
		"isActionPhase": true,
	},
	"fase5_megadraga": {
		"id": "fase5_megadraga",
		"chapterNumber": 5,
		"chapterName": "Fase 5 · Parintins",
		"title": "Ataque à Mega-Draga Sombria",
		"shortObjective": "Desative os 3 núcleos da Mega-Draga desviando das ondas de choque",
		"actionHint": "Aguarde o anel vermelho dissipar, avance e dispare Pulso Sônico",
		"municipality": "parintins",
		"rewardCoins": 500,
		"rewardRespect": 400,
		"timeLimitSec": null,
		"targetCount": 3,
		"isActionPhase": true,
	},
	"fase5_coracao": {
		"id": "fase5_coracao",
		"chapterNumber": 5,
		"chapterName": "Fase 5 · Ilha Tupinambarana",
		"title": "O Coração da Amazônia",
		"shortObjective": "Atraque em Parintins, afine os Cristais da Iara e desperte a Samaúma",
		"actionHint": "Atraque no porto festivo de Parintins e ative o Santuário da Iara",
		"municipality": "parintins",
		"rewardCoins": 800,
		"rewardRespect": 600,
		"timeLimitSec": null,
		"targetCount": 1,
		"isActionPhase": false,
	},
	"livre": {
		"id": "livre",
		"chapterNumber": 5,
		"chapterName": "Rio Livre · Amazonas",
		"title": "Próximo farol: Careiro da Várzea",
		"shortObjective": "Explore, pesque com defeso e negocie na feira. O próximo farol é o da feira justa de Careiro",
		"actionHint": "Colete todas as 12 páginas, caixas ribeirinhas e repita corridas",
		"municipality": "parintins",
		"rewardCoins": 0,
		"rewardRespect": 0,
		"timeLimitSec": null,
		"targetCount": 1,
		"isActionPhase": false,
	},
	"itacoatiara_chase": {
		"id": "itacoatiara_chase",
		"chapterNumber": 0,
		"chapterName": "História · Itacoatiara",
		"title": "Fuga até o Uatumã",
		"shortObjective": "Cruze os 6 portais em 60 segundos e entregue o remédio no Uatumã",
		"actionHint": "Use o Turbo nas retas e o Pulso para afastar as lanchas da Veloz",
		"municipality": "parintins",
		"rewardCoins": 40,
		"rewardRespect": 80,
		"timeLimitSec": 60,
		"targetCount": 6,
		"isActionPhase": true,
	},
}

const PHASE_SEQUENCE: Array = ["fase1_porto", "fase1_corrida", "fase2_interceptar", "fase2_santuario", "fase3_bloqueio", "fase3_santuario", "fase4_comboio", "fase5_megadraga", "fase5_coracao", "livre"]

const UPGRADE_SPECS: Array = [
	{
		"key": "engineLevel",
		"name": "Motor Turbo Amazonas",
		"role": "Velocidade máxima + recarga rápida de Turbo",
		"costs": [0, 140, 280],
		"descriptions": ["24 nós · Turbo padrão", "30 nós · Turbo +35%", "36 nós · Turbo Relâmpago"],
	},
	{
		"key": "hullLevel",
		"name": "Casco de Itaúba Reforçado",
		"role": "Integridade máxima contra redemoinhos e lanchas inimigas",
		"costs": [0, 130, 260],
		"descriptions": ["100 HP · Madeira regional", "145 HP · Reforço de bronze", "200 HP · Blindagem fluvial"],
	},
	{
		"key": "sonarLevel",
		"name": "Canhão de Pulso Sônico",
		"role": "Raio e recarga do Pulso contra dragas e boias",
		"costs": [0, 150, 300],
		"descriptions": ["Raio 14 m · Recarga 2.4s", "Raio 19 m · Recarga 1.7s", "Raio 25 m · Recarga 1.1s"],
	},
]

const WAYPOINTS: Dictionary = {
	"fase1_corrida": [[24, 34], [36, 12], [34, -30], [-22, -48], [-26, 16]],
	"fase4_comboio": [[-88, -118], [-40, -76], [30, -44], [82, -8], [128, 22], [172, 45]],
	"itacoatiara_chase": [[140, 96], [152, 50], [158, 6], [140, -44], [96, -40], [112, 0]],
}

const STARTS: Dictionary = {
	"itacoatiara_chase": {"x": 104, "z": 84, "yaw": 1.25},
}

const PURSUERS: Dictionary = {
	"fase3_bloqueio": {"starts": [[-112, -138], [-86, -168]], "speed": 13.8},
	"fase4_comboio": {"starts": [[-96, -128], [-60, -108]], "speed": 16.5},
	"itacoatiara_chase": {"starts": [[80, 104], [100, 110]], "speed": 16.5},
}

const TARGETS: Dictionary = {
	"fase2_interceptar": [
		{"id": "pirate_1", "x": -72, "z": 52, "kind": "pirate_boat", "hp": 1},
		{"id": "pirate_2", "x": -102, "z": 78, "kind": "pirate_boat", "hp": 1},
		{"id": "pirate_3", "x": -52, "z": 96, "kind": "pirate_boat", "hp": 1},
	],
	"fase3_bloqueio": [
		{"id": "buoy_1", "x": -131, "z": -149, "kind": "blockade_buoy", "hp": 1},
		{"id": "buoy_2", "x": -149, "z": -153, "kind": "blockade_buoy", "hp": 1},
		{"id": "buoy_3", "x": -121, "z": -175, "kind": "blockade_buoy", "hp": 1},
		{"id": "buoy_4", "x": -128, "z": -200, "kind": "blockade_buoy", "hp": 1},
	],
	"fase5_megadraga": [
		{"id": "core_1", "x": 148, "z": 26, "kind": "megadraga_core", "hp": 1},
		{"id": "core_2", "x": 142, "z": 48, "kind": "megadraga_core", "hp": 1},
		{"id": "core_3", "x": 156, "z": 68, "kind": "megadraga_core", "hp": 1},
	],
}



static func compute_boat_stats(upgrades: Dictionary, cargo_ratio: float) -> Dictionary:
	var load_factor: float = maxf(0.84, 1.06 - cargo_ratio * 0.2)
	var engine: int = upgrades["engineLevel"] - 1
	var hull: int = upgrades["hullLevel"] - 1
	var sonar: int = upgrades["sonarLevel"] - 1
	return {
		"maxSpeed": [25, 31, 37][engine] * load_factor,
		"boostSpeedMultiplier": [1.48, 1.56, 1.65][engine],
		"turboRechargeRate": [16, 23, 32][engine],
		"maxHullHp": [100, 145, 200][hull],
		"sonarRadius": [14.5, 19.5, 25][sonar],
		"sonarCooldownSec": [2.4, 1.7, 1.15][sonar],
	}


static func get_next_mission_phase(current: String) -> String:
	var index: int = PHASE_SEQUENCE.find(current)
	if index < 0 or index >= PHASE_SEQUENCE.size() - 1:
		return "livre"
	return PHASE_SEQUENCE[index + 1]


static func can_purchase_upgrade(coins: float, upgrades: Dictionary, key: String) -> Dictionary:
	var current: int = upgrades[key]
	if current >= 3:
		return {"allowed": false, "cost": 0, "nextLevel": 3}
	for spec: Dictionary in UPGRADE_SPECS:
		if spec["key"] == key:
			var costs: Array = spec["costs"]
			var cost: int = costs[current]
			return {"allowed": coins >= cost, "cost": cost, "nextLevel": current + 1}
	return {"allowed": false, "cost": 0, "nextLevel": current}


static func apply_upgrade_purchase(coins: float, upgrades: Dictionary, key: String) -> Dictionary:
	var check: Dictionary = can_purchase_upgrade(coins, upgrades, key)
	if not check["allowed"]:
		return {"coins": coins, "upgrades": upgrades, "purchased": false}
	var next_upgrades: Dictionary = upgrades.duplicate()
	next_upgrades[key] = check["nextLevel"]
	return {"coins": coins - check["cost"], "upgrades": next_upgrades, "purchased": true}


static func compute_wanted_stars(phase: String, nearby: int, recent_alert: float) -> int:
	match phase:
		"fase4_comboio", "fase5_megadraga":
			return 3
		"itacoatiara_chase":
			return 2
		"fase3_bloqueio":
			return 2 if nearby > 0 or recent_alert > 0 else 1
		"fase2_interceptar":
			return 2 if recent_alert > 0 else (1 if nearby > 0 else 0)
		_:
			return 1 if nearby > 0 and recent_alert > 0 else 0


static func get_phase_after_guardian_seal(current: String, seal: String) -> String:
	if seal == "careiro" and current in ["fase2_interceptar", "fase2_santuario"]:
		return "fase3_bloqueio"
	if seal == "novo_airao" and current in ["fase3_bloqueio", "fase3_santuario"]:
		return "fase4_comboio"
	if seal == "parintins":
		return "livre"
	return current


static func get_rank_title(respect: float) -> String:
	if respect >= 1500:
		return "Lenda do Amazonas"
	if respect >= 900:
		return "Comandante dos Rios"
	if respect >= 450:
		return "Guardião Cartógrafo"
	if respect >= 150:
		return "Navegador das Águas"
	return "Explorador Iniciante"


static func get_mission_waypoints(phase: String) -> Array:
	var points: Array = WAYPOINTS.get(phase, [])
	return points.duplicate(true)


static func get_mission_start(phase: String) -> Variant:
	return _copy_optional(STARTS, phase)


static func get_pursuer_setup(phase: String) -> Variant:
	return _copy_optional(PURSUERS, phase)


static func get_mission_targets(phase: String) -> Array:
	var targets: Array = TARGETS.get(phase, [])
	return targets.duplicate(true)


static func _copy_optional(table: Dictionary, phase: String) -> Variant:
	if not table.has(phase):
		return null
	var row: Dictionary = table[phase]
	return row.duplicate(true)
