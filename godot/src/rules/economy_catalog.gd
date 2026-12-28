class_name EconomyCatalog
extends RefCounted
## Every catalog row is compared with its TypeScript source by the golden test.

const TRADE_ITEMS: Dictionary = {
	"fish_jaraqui": {
		"id": "fish_jaraqui",
		"name": "Jaraqui",
		"category": "peixe",
		"rarity": "comum",
		"weightKg": 1.5,
		"basePrice": 14,
		"hungerRestore": 28,
		"healthRestore": 6,
		"description": "Peixe típico de Manaus: \"quem come jaraqui, não sai mais daqui!\"",
	},
	"fish_matrinxa": {
		"id": "fish_matrinxa",
		"name": "Matrinxã",
		"category": "peixe",
		"rarity": "comum",
		"weightKg": 2.5,
		"basePrice": 22,
		"hungerRestore": 36,
		"healthRestore": 8,
		"description": (
			"Peixe ágil de águas claras. Tem defeso na piracema (meados de novembro a meados de março): "
			+ "nessa época, solte!"
		),
	},
	"fish_tucunare": {
		"id": "fish_tucunare",
		"name": "Tucunaré",
		"category": "peixe",
		"rarity": "incomum",
		"weightKg": 3.5,
		"basePrice": 34,
		"hungerRestore": 44,
		"healthRestore": 10,
		"description": "Predador dourado dos lagos e canais de Anavilhanas.",
	},
	"fish_tambaqui": {
		"id": "fish_tambaqui",
		"name": "Tambaqui",
		"category": "peixe",
		"rarity": "raro",
		"weightKg": 5,
		"basePrice": 52,
		"hungerRestore": 58,
		"healthRestore": 14,
		"description": (
			"Peixe nobre da várzea. Defeso de outubro a março e tamanho mínimo de 55 cm: no defeso ou "
			+ "pequeno, solte para crescer e reproduzir."
		),
	},
	"fish_pirarucu": {
		"id": "fish_pirarucu",
		"name": "Pirarucu",
		"category": "peixe",
		"rarity": "lendario",
		"weightKg": 8,
		"basePrice": 0,
		"sellable": false,
		"description": (
			"O gigante dos rios amazônicos. Só pode ser pescado em área de manejo autorizada (mínimo de 1,50 "
			+ "m); aqui, o certo é soltar e proteger."
		),
	},
	"fruit_acai": {
		"id": "fruit_acai",
		"name": "Açaí Fresco",
		"category": "fruta",
		"rarity": "comum",
		"weightKg": 1,
		"basePrice": 12,
		"hungerRestore": 34,
		"healthRestore": 8,
		"energyRestore": 15,
		"description": "Fruto roxo energético colhido nas margens úmidas.",
	},
	"fruit_cupuacu": {
		"id": "fruit_cupuacu",
		"name": "Cupuaçu",
		"category": "fruta",
		"rarity": "incomum",
		"weightKg": 1.5,
		"basePrice": 16,
		"hungerRestore": 42,
		"healthRestore": 10,
		"description": "Fruto aromático da floresta amazônica, muito procurado nas feiras.",
	},
	"fruit_castanha": {
		"id": "fruit_castanha",
		"name": "Castanha-da-Amazônia",
		"category": "fruta",
		"rarity": "incomum",
		"weightKg": 1.5,
		"basePrice": 20,
		"hungerRestore": 38,
		"healthRestore": 8,
		"energyRestore": 25,
		"description": "Semente nutritiva das grandes castanheiras da mata.",
	},
	"forest_resina": {
		"id": "forest_resina",
		"name": "Resina de Breu-Branco",
		"category": "floresta",
		"rarity": "incomum",
		"weightKg": 1,
		"basePrice": 28,
		"description": "Resina perfumada usada para calafetar barcos e aromatizar feiras.",
	},
	"forest_orquidea": {
		"id": "forest_orquidea",
		"name": "Foto de Orquídea Rara",
		"category": "floresta",
		"rarity": "raro",
		"weightKg": 0.1,
		"basePrice": 0,
		"sellable": false,
		"description": (
			"Registro fotográfico de uma orquídea rara do igapó. A flor fica na mata para dar sementes; a "
			+ "foto vira página do Atlas."
		),
	},
	"forest_ceramica": {
		"id": "forest_ceramica",
		"name": "Foto de Cerâmica Antiga",
		"category": "floresta",
		"rarity": "lendario",
		"weightKg": 0.1,
		"basePrice": 0,
		"sellable": false,
		"description": (
			"Registro fotográfico de cerâmica antiga ribeirinha. Peça antiga é patrimônio: fotografe, deixe "
			+ "no lugar e avise os mais velhos da comunidade."
		),
	},
}

const TRADE_ITEM_ORDER: Array = ["fish_jaraqui", "fish_matrinxa", "fish_tucunare", "fish_tambaqui", "fish_pirarucu", "fruit_acai", "fruit_cupuacu", "fruit_castanha", "forest_resina", "forest_orquidea", "forest_ceramica"]

const SHOP_CATALOG: Array = [
	{
		"id": "rod_upgrade",
		"name": "Vara de Pesca Reforçada",
		"kind": "gear",
		"unitLabel": "melhoria",
		"bundleQty": 1,
		"unitPrice": 48,
		"weightKg": 1.5,
		"description": (
			"Aumenta a barra verde na pesca e ajuda a fisgar peixes maiores — respeitando defeso e tamanho "
			+ "mínimo: peixe protegido se solta!"
		),
		"benefitSummary": "Nível 1→3 · Zona verde +35%",
	},
	{
		"id": "bait_pack",
		"name": "Iscas Amazônicas",
		"kind": "consumable",
		"unitLabel": "iscas",
		"bundleQty": 3,
		"unitPrice": 4,
		"weightKg": 0.9,
		"description": "Pacote com 3 iscas especiais: fisgada mais rápida e maior chance de peixes raros.",
		"benefitSummary": "+3 Iscas · +25% raridade",
	},
	{
		"id": "fishing_net",
		"name": "Rede de Lance",
		"kind": "gear",
		"unitLabel": "rede",
		"bundleQty": 1,
		"unitPrice": 72,
		"weightKg": 2.5,
		"description": "Permite capturar um peixe bônus ao acertar o centro dourado da fisgada!",
		"benefitSummary": "Captura dupla no centro dourado",
	},
	{
		"id": "machete",
		"name": "Facão da Mata",
		"kind": "gear",
		"unitLabel": "facão",
		"bundleQty": 1,
		"unitPrice": 56,
		"weightKg": 1.5,
		"description": "Corta cipós densos e abre trilhas fechadas escondidas em cada município.",
		"benefitSummary": "Abre trilhas fechadas na floresta",
	},
	{
		"id": "flashlight_upgrade",
		"name": "Lanterna Potente",
		"kind": "gear",
		"unitLabel": "lanterna",
		"bundleQty": 1,
		"unitPrice": 44,
		"weightKg": 1,
		"description": "Reduz pela metade o gasto de energia da lanterna [L] e espanta jacarés mais longe.",
		"benefitSummary": "-50% energia · Alcance ampliado",
	},
	{
		"id": "antidote_pack",
		"name": "Kit de Primeiros Socorros",
		"kind": "consumable",
		"unitLabel": "kits",
		"bundleQty": 2,
		"unitPrice": 12,
		"weightKg": 1,
		"description": (
			"Dois kits de primeiros socorros [2]: limpam e protegem o ferimento e estabilizam até chegar "
			+ "ajuda. Picada de cobra não se cura com kit — soro é só no hospital!"
		),
		"benefitSummary": "+2 Kits · Estabiliza até o hospital",
	},
	{
		"id": "food_pack",
		"name": "Cesta de Comida Regional",
		"kind": "consumable",
		"unitLabel": "porções",
		"bundleQty": 3,
		"unitPrice": 6,
		"weightKg": 1.5,
		"description": "Três porções de frutas e farinha de mandioca para recuperar Fome [1].",
		"benefitSummary": "+3 Comidas · Fome +55",
	},
	{
		"id": "swamp_boots",
		"name": "Botas de Várzea",
		"kind": "gear",
		"unitLabel": "par de botas",
		"bundleQty": 1,
		"unitPrice": 64,
		"weightKg": 1.5,
		"description": "Impermeáveis para andar muito mais rápido nos alagados de Careiro e Parintins.",
		"benefitSummary": "+45% velocidade no alagado",
	},
	{
		"id": "backpack_upgrade",
		"name": "Mochila de Expedição Maior",
		"kind": "gear",
		"unitLabel": "melhoria",
		"bundleQty": 1,
		"unitPrice": 52,
		"weightKg": 0,
		"description": "Aumenta a capacidade máxima de carga em +15 kg por nível (até +30 kg extras).",
		"benefitSummary": "+15 kg de carga por nível",
	},
]

const FISH_CONSERVATION_RULES: Dictionary = {
	"fish_jaraqui": {
		"fishId": "fish_jaraqui",
		"defesoMonths": [],
		"defesoLabel": "sem defeso específico",
		"minSizeCm": 20,
		"manejoOnly": false,
		"releaseRewardCoins": 6,
	},
	"fish_matrinxa": {
		"fishId": "fish_matrinxa",
		"defesoMonths": [11, 12, 1, 2, 3],
		"defesoLabel": "defeso da piracema (meados de novembro a meados de março)",
		"minSizeCm": 35,
		"manejoOnly": false,
		"releaseRewardCoins": 12,
	},
	"fish_tucunare": {
		"fishId": "fish_tucunare",
		"defesoMonths": [],
		"defesoLabel": "sem defeso específico",
		"minSizeCm": 25,
		"manejoOnly": false,
		"releaseRewardCoins": 10,
	},
	"fish_tambaqui": {
		"fishId": "fish_tambaqui",
		"defesoMonths": [10, 11, 12, 1, 2, 3],
		"defesoLabel": "defeso do tambaqui (outubro a março)",
		"minSizeCm": 55,
		"manejoOnly": false,
		"releaseRewardCoins": 18,
	},
	"fish_pirarucu": {
		"fishId": "fish_pirarucu",
		"defesoMonths": [12, 1, 2, 3, 4, 5],
		"defesoLabel": "defeso do pirarucu (dezembro a maio) e só manejo autorizado",
		"minSizeCm": 150,
		"manejoOnly": true,
		"releaseRewardCoins": 40,
	},
}

const FISH_SIZE_RANGE_CM: Dictionary = {
	"fish_jaraqui": [15, 32],
	"fish_matrinxa": [25, 50],
	"fish_tucunare": [18, 45],
	"fish_tambaqui": [35, 80],
	"fish_pirarucu": [90, 220],
}

const MUNICIPALITY_PRICE_MULT: Dictionary = {
	"manaus": {
		"fish_jaraqui": 0.9,
		"fish_matrinxa": 1,
		"fish_tucunare": 1.15,
		"fish_tambaqui": 1.3,
		"fish_pirarucu": 1.35,
		"fruit_acai": 1,
		"fruit_cupuacu": 1.1,
		"fruit_castanha": 1.25,
		"forest_resina": 1.2,
		"forest_orquidea": 1.35,
		"forest_ceramica": 1.25,
	},
	"careiro": {
		"fish_jaraqui": 1.25,
		"fish_matrinxa": 1.15,
		"fish_tucunare": 1.05,
		"fish_tambaqui": 0.9,
		"fish_pirarucu": 1.1,
		"fruit_acai": 0.95,
		"fruit_cupuacu": 1.25,
		"fruit_castanha": 1.1,
		"forest_resina": 1.1,
		"forest_orquidea": 1.15,
		"forest_ceramica": 1.1,
	},
	"novo_airao": {
		"fish_jaraqui": 1.15,
		"fish_matrinxa": 0.95,
		"fish_tucunare": 0.95,
		"fish_tambaqui": 1.2,
		"fish_pirarucu": 1.2,
		"fruit_acai": 1.25,
		"fruit_cupuacu": 1.2,
		"fruit_castanha": 0.95,
		"forest_resina": 1.3,
		"forest_orquidea": 1.05,
		"forest_ceramica": 1.3,
	},
	"parintins": {
		"fish_jaraqui": 1.3,
		"fish_matrinxa": 1.25,
		"fish_tucunare": 1.2,
		"fish_tambaqui": 1.1,
		"fish_pirarucu": 1,
		"fruit_acai": 1.3,
		"fruit_cupuacu": 1.3,
		"fruit_castanha": 1.2,
		"forest_resina": 1.25,
		"forest_orquidea": 1.35,
		"forest_ceramica": 1.4,
	},
}

const TIME_PRICE_MULT: Dictionary = {
	"manha": {
		"peixe": 1.2,
		"fruta": 1.15,
		"floresta": 0.95,
	},
	"entardecer": {
		"peixe": 1,
		"fruta": 1.05,
		"floresta": 1.05,
	},
	"crepusculo": {
		"peixe": 0.9,
		"fruta": 0.95,
		"floresta": 1.25,
	},
}

const MUNICIPALITY_FISH_POOLS: Dictionary = {
	"manaus": [
		{
			"fishId": "fish_jaraqui",
			"weight": 46,
		},
		{
			"fishId": "fish_matrinxa",
			"weight": 32,
		},
		{
			"fishId": "fish_tucunare",
			"weight": 16,
		},
		{
			"fishId": "fish_tambaqui",
			"weight": 5,
		},
		{
			"fishId": "fish_pirarucu",
			"weight": 1,
		},
	],
	"careiro": [
		{
			"fishId": "fish_jaraqui",
			"weight": 22,
		},
		{
			"fishId": "fish_tambaqui",
			"weight": 34,
		},
		{
			"fishId": "fish_tucunare",
			"weight": 26,
		},
		{
			"fishId": "fish_matrinxa",
			"weight": 11,
		},
		{
			"fishId": "fish_pirarucu",
			"weight": 7,
		},
	],
	"novo_airao": [
		{
			"fishId": "fish_matrinxa",
			"weight": 28,
		},
		{
			"fishId": "fish_tucunare",
			"weight": 38,
		},
		{
			"fishId": "fish_tambaqui",
			"weight": 20,
		},
		{
			"fishId": "fish_pirarucu",
			"weight": 10,
		},
		{
			"fishId": "fish_jaraqui",
			"weight": 4,
		},
	],
	"parintins": [
		{
			"fishId": "fish_tambaqui",
			"weight": 32,
		},
		{
			"fishId": "fish_tucunare",
			"weight": 28,
		},
		{
			"fishId": "fish_pirarucu",
			"weight": 24,
		},
		{
			"fishId": "fish_matrinxa",
			"weight": 10,
		},
		{
			"fishId": "fish_jaraqui",
			"weight": 6,
		},
	],
}

const MARKET_MATH_TOPIC: Dictionary = {
	"cartografo_9_11": {
		"manaus": "Manaus · Soma e Troco",
		"careiro": "Careiro da Várzea · Proporção",
		"novo_airao": "Novo Airão · Frações",
		"parintins": "Parintins · Porcentagem",
	},
	"naturalista_12_14": {
		"manaus": "Manaus · Equação",
		"careiro": "Careiro da Várzea · Sistema",
		"novo_airao": "Novo Airão · Função",
		"parintins": "Parintins · Porcentagem inversa",
	},
}
