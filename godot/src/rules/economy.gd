class_name Economy
extends RefCounted
## Pure cargo, fishing and market rules. Defeso uses the month supplied by the caller.

const TRADE_ITEMS: Dictionary = EconomyCatalog.TRADE_ITEMS
const SHOP_CATALOG: Array = EconomyCatalog.SHOP_CATALOG
const DEFAULT_GEAR: Dictionary = ExpeditionState.DEFAULT_GEAR
const FISH_CONSERVATION_RULES: Dictionary = EconomyCatalog.FISH_CONSERVATION_RULES
const MARKET_MATH_TOPIC: Dictionary = EconomyCatalog.MARKET_MATH_TOPIC


static func get_effective_max_cargo_kg(base_max: float, gear: Dictionary) -> float:
	return base_max + (gear["backpackLevel"] - 1) * 15


static func get_shop_item_cost(spec: Dictionary, gear: Dictionary) -> Dictionary:
	var price: float = spec["unitPrice"]
	var quantity: int = spec["bundleQty"]
	var owned: bool = false
	match spec["id"]:
		"rod_upgrade":
			var level: int = gear["rodLevel"]
			price = 48 if level == 1 else 88
			owned = level >= 3
		"backpack_upgrade":
			var level: int = gear["backpackLevel"]
			price = 52 if level == 1 else 96
			owned = level >= 3
		"fishing_net":
			owned = gear["hasNet"]
		"machete":
			owned = gear["hasMachete"]
		"flashlight_upgrade":
			owned = gear["hasStrongFlashlight"]
		"swamp_boots":
			owned = gear["hasBoots"]
	if owned:
		return {"totalPrice": 0, "unitPrice": 0, "quantity": 1, "alreadyOwned": true}
	return {"totalPrice": price * quantity, "unitPrice": price, "quantity": quantity, "alreadyOwned": false}


static func compute_gear_weight_kg(gear: Dictionary) -> float:
	var weight: float = 0
	if gear["rodLevel"] > 1:
		weight += 1.5
	if gear["hasNet"]:
		weight += 2.5
	if gear["hasMachete"]:
		weight += 1.5
	if gear["hasStrongFlashlight"]:
		weight += 1.0
	if gear["hasBoots"]:
		weight += 1.5
	return NumberFormat.fixed_tenth(weight)


static func compute_inventory_weight_kg(
	inventory: Dictionary, food_count: float, antidote_count: float, bait_count: float
) -> float:
	var total: float = 0.0
	for id: String in EconomyCatalog.TRADE_ITEM_ORDER:
		var quantity: float = inventory.get(id, 0)
		if quantity > 0:
			var item: Dictionary = TRADE_ITEMS[id]
			total += quantity * (item["weightKg"] as float)
	total += maxf(0, food_count) * 0.5
	total += maxf(0, antidote_count) * 0.4
	total += maxf(0, bait_count) * 0.2
	return NumberFormat.fixed_tenth(total)


static func compute_total_cargo_kg(input: Dictionary) -> float:
	var total: float = (
		(input["expeditionItemsWeightKg"] as float)
		+ compute_gear_weight_kg(input["gear"] as Dictionary)
		+ compute_inventory_weight_kg(
			input["inventory"] as Dictionary, input["foodCount"] as float,
			input["antidoteCount"] as float, input["baitCount"] as float
		)
	)
	return NumberFormat.fixed_tenth(total)


static func is_in_defeso(fish_id: String, month: int) -> bool:
	var rule: Dictionary = FISH_CONSERVATION_RULES.get(fish_id, {})
	var months: Array = rule.get("defesoMonths", [])
	return months.has(month)


static func is_sellable_item(item_id: String, month: int) -> bool:
	var meta: Dictionary = TRADE_ITEMS[item_id]
	return meta.get("sellable", true) and not is_in_defeso(item_id, month)


static func get_conservation_reward(item_id: String) -> Dictionary:
	var meta: Dictionary = TRADE_ITEMS[item_id]
	var rule: Dictionary = FISH_CONSERVATION_RULES.get(item_id, {})
	if not rule.is_empty():
		var coins: int = rule["releaseRewardCoins"]
		return {
			"coins": coins, "points": coins, "sealLabel": "Selo Guardião das Águas",
			"message": ("%s solto com cuidado! Peixe vivo no rio vale mais que peixe vendido: "
				+ "ele cresce, reproduz e volta um dia.") % meta["name"],
		}
	var rarity: String = meta.get("rarity", "")
	var coins: int = 30 if rarity == "lendario" else (20 if rarity == "raro" else 10)
	var message: String = "Foto registrada e flor deixada na mata! Orquídea rara viva dá sementes e novas flores."
	if item_id == "forest_ceramica":
		message = (
			"Foto registrada e peça deixada no lugar! Cerâmica antiga é patrimônio de todos — "
			+ "quem protege, ganha o selo."
		)
	return {"coins": coins, "points": coins, "sealLabel": "Selo Guardião da Floresta", "message": message}


static func roll_fish_size_cm(fish_id: String, draw: Callable) -> int:
	var bounds: Array = EconomyCatalog.FISH_SIZE_RANGE_CM.get(fish_id, [20, 40])
	var sample: float = draw.call()
	var low: float = bounds[0]
	var high: float = bounds[1]
	return floori(low + sample * (high - low) + 0.5)


static func evaluate_catch_legality(fish_id: String, month: int, size_cm: Variant = null) -> Dictionary:
	var meta: Dictionary = TRADE_ITEMS[fish_id]
	var rule: Dictionary = FISH_CONSERVATION_RULES.get(fish_id, {})
	var reward: Dictionary = get_conservation_reward(fish_id)
	var fish_name: String = meta["name"]
	var reason: String = "ok"
	var message: String
	if rule.is_empty() or not meta.get("sellable", true):
		if rule.get("manejoOnly", false):
			reason = "manejo_only"
			message = (
				"%s só pode ser pescado em área de manejo autorizada. "
				+ "Aqui a gente fotografa, solta e ganha o %s!"
			) % [fish_name, reward["sealLabel"]]
		else:
			reason = "not_sellable"
			message = "%s não se vende: registra e devolve para a natureza." % fish_name
	elif is_in_defeso(fish_id, month):
		reason = "defeso"
		message = (
			"É época de %s: o %s está se reproduzindo. Solte com cuidado e ganhe o %s!"
			% [rule["defesoLabel"], fish_name.to_lower(), reward["sealLabel"]]
		)
	elif size_cm != null and size_cm < rule["minSizeCm"]:
		reason = "undersized"
		message = (
			"Esse %s tem %s cm, abaixo do tamanho mínimo de %s cm. Solte para ele crescer!"
			% [fish_name.to_lower(), NumberFormat.plain(size_cm), rule["minSizeCm"]]
		)
	else:
		message = "%s dentro das regras: fora do defeso e acima do tamanho mínimo." % fish_name
	var legal: bool = reason == "ok"
	return {
		"canKeep": legal, "canSell": legal, "mustRelease": not legal, "reason": reason,
		"educationalMessage": message, "releaseReward": reward,
	}


static func get_market_price(item_id: String, municipality: String, time_of_day: String, month: int) -> Dictionary:
	var item: Dictionary = TRADE_ITEMS[item_id]
	var category: String = item["category"]
	var base_price: float = item["basePrice"]
	var reason: String = "Preço padrão do porto"
	if not is_sellable_item(item_id, month):
		if item.get("sellable", true):
			var rule: Dictionary = FISH_CONSERVATION_RULES.get(item_id, {})
			reason = "Em %s: a feira não compra — solte e ganhe selo de conservação" % rule.get("defesoLabel", "defeso")
		elif category == "peixe":
			reason = "Não se vende: só manejo autorizado — solte e ganhe selo de conservação"
		else:
			reason = "Não se vende: registro fotográfico de conservação"
		return {"unitPrice": 0, "basePrice": base_price, "trend": "normal", "reason": reason, "sellable": false}

	var multipliers: Dictionary = EconomyCatalog.MUNICIPALITY_PRICE_MULT[municipality]
	var times: Dictionary = EconomyCatalog.TIME_PRICE_MULT[time_of_day]
	var local: float = multipliers.get(item_id, 1.0)
	var combined: float = local * (times[category] as float)
	var price: float = maxf(4.0, NumberFormat.js_round(base_price * combined))
	var trend: String = "alta" if combined >= 1.15 else ("baixa" if combined <= 0.92 else "normal")
	if time_of_day == "manha" and category == "peixe":
		reason = "Feira da Manhã: alta procura por peixe fresco"
	elif time_of_day == "crepusculo" and category == "floresta":
		reason = "Feira Noturna: produtos manejados da mata valem mais"
	elif local >= 1.2:
		reason = "Alta demanda neste município"
	elif local <= 0.92:
		reason = "Abundante nesta região (vale mais em outro porto)"
	return {"unitPrice": price, "basePrice": base_price, "trend": trend, "reason": reason, "sellable": true}


static func get_local_fish_species(municipality: String) -> Array:
	var species: Array = []
	for entry: Dictionary in EconomyCatalog.MUNICIPALITY_FISH_POOLS[municipality]:
		if entry["weight"] >= 5:
			species.append(entry["fishId"])
	return species


static func roll_fish_catch(municipality: String, rod_level: int, used_bait: bool, draw: Callable) -> Dictionary:
	var pool: Array = EconomyCatalog.MUNICIPALITY_FISH_POOLS[municipality]
	var rare_bonus: float = (rod_level - 1) * 0.45 + (0.55 if used_bait else 0.0)
	var weights: Array[float] = []
	var total_weight: float = 0
	for entry: Dictionary in pool:
		var fish: Dictionary = TRADE_ITEMS[entry["fishId"]]
		var multiplier: float = maxf(0.45, 1 - rare_bonus * 0.25)
		match fish["rarity"]:
			"lendario": multiplier = 1 + rare_bonus * 1.6
			"raro": multiplier = 1 + rare_bonus * 1.2
			"incomum": multiplier = 1 + rare_bonus * 0.5
		var weight: float = entry["weight"] * multiplier
		weights.append(weight)
		total_weight += weight
	var sample: float = draw.call()
	var target: float = clampf(sample, 0, 0.999999) * total_weight
	for i: int in pool.size():
		target -= weights[i]
		if target <= 0:
			var entry: Dictionary = pool[i]
			return TRADE_ITEMS[entry["fishId"]]
	var last: Dictionary = pool.back()
	return TRADE_ITEMS[last["fishId"]]


static func get_fishing_gauge_config(fish: Dictionary, rod_level: int, used_bait: bool) -> Dictionary:
	var base_width: float = 34
	var base_speed: float = 72
	match fish["rarity"]:
		"lendario":
			base_width = 16
			base_speed = 122
		"raro":
			base_width = 22
			base_speed = 102
		"incomum":
			base_width = 28
			base_speed = 86
	var width: float = minf(54, base_width + (rod_level - 1) * 7 + (6 if used_bait else 0))
	var gold_half: float = maxf(3.5, width * 0.19)
	return {
		"greenStart": 50 - width / 2.0, "greenEnd": 50 + width / 2.0,
		"goldStart": 50 - gold_half, "goldEnd": 50 + gold_half,
		"cursorSpeed": maxf(54, base_speed - (rod_level - 1) * 10),
	}


static func evaluate_fishing_timing(cursor: float, gauge: Dictionary, has_net: bool) -> Dictionary:
	var caught: bool = cursor >= gauge["greenStart"] and cursor <= gauge["greenEnd"]
	var perfect: bool = cursor >= gauge["goldStart"] and cursor <= gauge["goldEnd"]
	return {"caught": caught, "perfectGold": perfect, "bonusNetFish": caught and perfect and has_net}


static func generate_shop_math_challenge(input: Dictionary, draw: Callable) -> Dictionary:
	return ShopMath.generate(input, draw)


static func compute_trade_settlement(mode: String, base_total: float, outcome: String) -> Dictionary:
	var verb: String = "pago" if mode == "buy" else "recebido"
	var label: String
	match outcome:
		"correct_first":
			label = "Conta certa de primeira! Valor %s é o da conta, sem desconto escondido." % verb
		"correct_retry":
			label = "Conta certa na revisão! Valor %s é o da conta." % verb
		_:
			label = "Negócio fechado pelo valor da conta, depois de ver a explicação."
	return {"finalAmount": base_total, "modifierLabel": label}


static func apply_trade_to_balance(balance: float, mode: String, amount: float) -> float:
	return balance - amount if mode == "buy" else balance + amount
