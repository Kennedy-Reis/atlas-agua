class_name EconomyRuleTests
extends RefCounted

const PORTS: Array[String] = ["manaus", "careiro", "novo_airao", "parintins"]


static func run(expect: Callable) -> void:
	_fishing(expect)
	_prices(expect)
	_shop_answers(expect)
	_algebraic_shop_data(expect)
	_settlement_and_cargo(expect)


static func _fishing(expect: Callable) -> void:
	var manaus: Dictionary = Economy.roll_fish_catch("manaus", 1, false, func() -> float: return 0.05)
	var parintins: Dictionary = Economy.roll_fish_catch("parintins", 3, true, func() -> float: return 0.95)
	expect.call(manaus["id"] == "fish_jaraqui", "Manaus common catch")
	expect.call(parintins["id"] == "fish_pirarucu", "Parintins rare catch")
	var species: Dictionary = Economy.TRADE_ITEMS["fish_tambaqui"]
	var base: Dictionary = Economy.get_fishing_gauge_config(species, 1, false)
	var pro: Dictionary = Economy.get_fishing_gauge_config(species, 3, true)
	expect.call(pro["greenEnd"] - pro["greenStart"] > base["greenEnd"] - base["greenStart"], "rod and bait widen gauge")
	var gold: Dictionary = Economy.evaluate_fishing_timing(50, pro, true)
	expect.call(gold["caught"], "gold catches fish")
	expect.call(gold["perfectGold"], "gold is perfect")
	expect.call(gold["bonusNetFish"], "gold earns a bonus fish with a net")
	var missed: Dictionary = Economy.evaluate_fishing_timing(2, pro, true)
	expect.call(not missed["caught"], "outside green misses fish")
	expect.call(not missed["bonusNetFish"], "a miss cannot earn the net bonus")

	var small: Dictionary = Economy.evaluate_catch_legality("fish_tambaqui", 6, 40)
	expect.call(small["mustRelease"], "undersized fish must be released")
	expect.call(small["reason"] == "undersized", "undersized reason")
	expect.call((small["educationalMessage"] as String).contains("55 cm"), "minimum size in the explanation")
	expect.call((small["releaseReward"] as Dictionary)["coins"] > 0, "release of undersized fish pays")
	var big: Dictionary = Economy.evaluate_catch_legality("fish_tambaqui", 6, 60)
	expect.call(big["canKeep"], "legal fish can be kept")
	expect.call(big["canSell"], "legal fish can be sold")
	var spawning: Dictionary = Economy.evaluate_catch_legality("fish_tambaqui", 12, 70)
	expect.call(spawning["reason"] == "defeso", "defeso reason")
	expect.call(spawning["mustRelease"], "defeso fish must be released")
	var pirarucu: Dictionary = Economy.evaluate_catch_legality("fish_pirarucu", 6, 180)
	expect.call(pirarucu["mustRelease"], "pirarucu must be released")
	expect.call(not pirarucu["canSell"], "pirarucu cannot be sold")
	expect.call((pirarucu["educationalMessage"] as String).contains("manejo"), "management explanation")
	var draw: RuleTestDraws = RuleTestDraws.new(3)
	var undersized: int = 0
	for i: int in 500:
		var size_cm: int = Economy.roll_fish_size_cm("fish_tambaqui", draw.next)
		expect.call(size_cm >= 35 and size_cm <= 80, "tambaqui sample %d within range" % i)
		undersized += int(size_cm < 55)
	expect.call(undersized > 50, "undersized fish occur regularly")


static func _prices(expect: Callable) -> void:
	var morning: Dictionary = Economy.get_market_price("fish_tambaqui", "manaus", "manha", 6)
	var dusk: Dictionary = Economy.get_market_price("fish_tambaqui", "careiro", "crepusculo", 6)
	expect.call(morning["unitPrice"] > dusk["unitPrice"], "fresh fish costs more in Manaus in the morning")
	expect.call(morning["sellable"], "June tambaqui is sellable")
	expect.call(morning["trend"] == "alta", "high demand for fresh fish")
	morning = Economy.get_market_price("forest_resina", "parintins", "manha", 6)
	dusk = Economy.get_market_price("forest_resina", "parintins", "crepusculo", 6)
	expect.call(dusk["unitPrice"] > morning["unitPrice"], "resin costs more at the night market")
	for month: int in [1, 6, 12]:
		for id: String in ["fish_pirarucu", "forest_ceramica", "forest_orquidea"]:
			expect.call(not Economy.is_sellable_item(id, month), "%s unsellable in month %d" % [id, month])
		expect.call(Economy.get_market_price("fish_pirarucu", "manaus", "manha", month)["unitPrice"] == 0, "pirarucu price is zero")
		expect.call(not Economy.get_market_price("forest_ceramica", "parintins", "crepusculo", month)["sellable"], "ceramics cannot be sold")
	expect.call(Economy.is_in_defeso("fish_tambaqui", 12), "December tambaqui defeso")
	expect.call(not Economy.is_in_defeso("fish_tambaqui", 6), "June tambaqui outside defeso")
	expect.call(not Economy.is_sellable_item("fish_tambaqui", 1), "January tambaqui cannot be sold")
	expect.call(Economy.is_sellable_item("fish_tambaqui", 6), "June tambaqui can be sold")
	expect.call(Economy.is_in_defeso("fish_matrinxa", 12), "December matrinxa defeso")
	expect.call(Economy.is_sellable_item("fish_matrinxa", 7), "July matrinxa can be sold")
	var quote: Dictionary = Economy.get_market_price("fish_tambaqui", "manaus", "manha", 12)
	expect.call(quote["unitPrice"] == 0, "defeso price is zero")
	expect.call((quote["reason"] as String).contains("defeso"), "quote explains defeso")
	expect.call(Economy.get_conservation_reward("fish_pirarucu")["coins"] > 0, "pirarucu release reward")
	expect.call(Economy.get_conservation_reward("forest_ceramica")["coins"] > 0, "ceramic photo reward")
	expect.call((Economy.get_conservation_reward("fish_tambaqui")["message"] as String).contains("solto"), "tambaqui release message")


static func _shop_answers(expect: Callable) -> void:
	var draw: RuleTestDraws = RuleTestDraws.new(2026)
	var bands: Array[String] = [GradeBands.SIXTH_SEVENTH, GradeBands.EIGHTH_NINTH, GradeBands.SIXTH_SEVENTH]
	var positions: Dictionary = {}
	var extreme: int = 0
	var checked: int = 0
	for i: int in 4000:
		var quantity: int = 1 + floori(draw.next() * 5)
		var unit_price: int = 3 + floori(draw.next() * 60)
		var total: int = quantity * unit_price
		var challenge: Dictionary = Economy.generate_shop_math_challenge({
			"mode": "buy" if i % 2 == 0 else "sell", "municipality": PORTS[i % PORTS.size()],
			"gradeBand": bands[i % bands.size()], "itemName": "Item de teste",
			"quantity": quantity, "unitPrice": unit_price, "totalPrice": total,
		}, draw.next)
		var options: Array = challenge["options"]
		var values: Dictionary = {}
		var right: int = -1
		for j: int in options.size():
			var option: Dictionary = options[j]
			values[option["value"]] = true
			if option["id"] == challenge["correctOptionId"]:
				right = j
		var label: String = "market trade %d" % i
		expect.call(right >= 0, "%s has a correct option" % label)
		if right >= 0:
			var option: Dictionary = options[right]
			expect.call(option["value"] == total, "%s answer equals settlement" % label)
			positions[right] = true
			extreme += 1 if total == values.keys().min() or total == values.keys().max() else 0
		expect.call(options.size() == 4, "%s has four options" % label)
		expect.call(values.size() == 4, "%s options are distinct" % label)
		expect.call((challenge["explanation"] as String).contains("valor real"), "%s explains the real total" % label)
		checked += 1
	expect.call(checked == 4000, "all 4000 market trades checked")
	expect.call(positions == {0: true, 1: true, 2: true, 3: true}, "answer occurs in every position")
	expect.call(extreme > 200, "answer is sometimes the minimum or maximum")


static func _algebraic_shop_data(expect: Callable) -> void:
	var draw: RuleTestDraws = RuleTestDraws.new(89)
	var currency: RegEx = RegEx.create_from_string("R\\$ (\\d[\\d.]*(?:,\\d+)?)")
	var km: RegEx = RegEx.create_from_string("(\\d+) km")
	var percent: RegEx = RegEx.create_from_string("(\\d+)%")
	for i: int in 4000:
		var port: String = PORTS[i % PORTS.size()]
		var total: int = 3 + floori(draw.next() * 400)
		var challenge: Dictionary = Economy.generate_shop_math_challenge({
			"mode": "buy" if i % 8 < 4 else "sell", "municipality": port,
			"gradeBand": GradeBands.EIGHTH_NINTH, "itemName": "Item",
			"quantity": 1, "unitPrice": total, "totalPrice": total,
		}, draw.next)
		var vendor: String = challenge["vendorLine"]
		var question: String = challenge["question"]
		var amounts: Array[float] = _amounts(currency, vendor)
		var calculated: float = 0
		match port:
			"manaus": calculated = (amounts[1] - amounts[0]) / 2.0
			"careiro": calculated = (amounts[0] + amounts[1]) / 2.0
			"novo_airao":
				var distances: Array[RegExMatch] = km.search_all(vendor)
				var near_km: float = distances[0].get_string(1).to_float()
				var far_km: float = distances[1].get_string(1).to_float()
				var target: float = distances[2].get_string(1).to_float()
				calculated = amounts[1] + (amounts[1] - amounts[0]) / (far_km - near_km) * (target - far_km)
			"parintins":
				var pct: float = percent.search(vendor).get_string(1).to_float() / 100.0
				calculated = amounts[0] / pct + (-amounts[0] if vendor.contains("desconto") else amounts[0])
		var label: String = "algebraic market trade %d" % i
		expect.call(absf(calculated - total) < 0.01, "%s can be solved from displayed data" % label)
		expect.call(not _amounts(currency, vendor + question).has(float(total)), "%s does not show the total" % label)
		expect.call(vendor.length() <= 220, "%s text length" % label)


static func _amounts(regex: RegEx, text: String) -> Array[float]:
	var result: Array[float] = []
	for found: RegExMatch in regex.search_all(text):
		result.append(found.get_string(1).replace(".", "").replace(",", ".").to_float())
	return result


static func _settlement_and_cargo(expect: Callable) -> void:
	for mode: String in ["buy", "sell"]:
		for outcome: String in ["correct_first", "correct_retry", "penalty_accept"]:
			expect.call(Economy.compute_trade_settlement(mode, 60, outcome)["finalAmount"] == 60, "settlement always uses the real amount")
	var balance: float = Economy.apply_trade_to_balance(90, "buy", 48)
	balance = Economy.apply_trade_to_balance(balance, "sell", 104)
	balance = Economy.apply_trade_to_balance(balance, "buy", 12)
	expect.call(balance == 90 - 48 + 104 - 12, "transaction balance")
	for level: int in [1, 2, 3]:
		var gear: Dictionary = Economy.DEFAULT_GEAR.merged({"backpackLevel": level}, true)
		expect.call(Economy.get_effective_max_cargo_kg(42, gear) == 42 + (level - 1) * 15, "backpack capacity")
	var weight: float = Economy.compute_total_cargo_kg({
		"expeditionItemsWeightKg": 6, "inventory": {"fish_tambaqui": 2, "fruit_acai": 1},
		"gear": Economy.DEFAULT_GEAR.merged({"hasMachete": true, "hasBoots": true}, true),
		"foodCount": 2, "antidoteCount": 2, "baitCount": 3,
	})
	expect.call(weight == 22.4, "cargo tracks supplies, gear and inventory")
	expect.call(Economy.SHOP_CATALOG.size() == 9, "nine catalog products")
	for spec: Dictionary in Economy.SHOP_CATALOG:
		if spec["id"] == "machete":
			expect.call(not Economy.get_shop_item_cost(spec, Economy.DEFAULT_GEAR)["alreadyOwned"], "machete not owned by default")
			var gear: Dictionary = Economy.DEFAULT_GEAR.merged({"hasMachete": true}, true)
			expect.call(Economy.get_shop_item_cost(spec, gear)["alreadyOwned"], "shop recognises an owned machete")
		elif spec["id"] == "antidote_pack":
			expect.call((spec["name"] as String).contains("Primeiros Socorros"), "first aid item name")
			expect.call((spec["description"] as String).to_lower().contains("soro é só no hospital"), "first aid description")
