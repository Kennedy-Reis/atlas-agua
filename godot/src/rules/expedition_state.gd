class_name ExpeditionState
extends RefCounted
## Expedition progress. Dictionary keys match the persisted TypeScript fields.
## Default table rows are compared with the TypeScript save vectors.

const DEFAULT_UPGRADES: Dictionary = {"engineLevel": 1, "hullLevel": 1, "sonarLevel": 1}
const DEFAULT_SEALS: Dictionary = {
	"manaus": false, "careiro": false, "novo_airao": false, "parintins": false,
}
const DEFAULT_GEAR: Dictionary = {
	"rodLevel": 1, "hasNet": false, "hasMachete": false,
	"hasStrongFlashlight": false, "hasBoots": false, "backpackLevel": 1,
}
const DEFAULT_INVENTORY: Dictionary = {"fruit_acai": 1.0}
const LIGHTHOUSE_FIELDS: Array[String] = [
	"farolManausAceso", "farolEncontroAceso", "farolCareiroAceso", "farolNovoAiraoAceso",
	"farolItacoatiaraAceso", "farolParintinsAceso",
]
const PENDING_STEPS: Array[String] = [
	"acelino", "acelino_careiro", "chase_briefing", "acelino_parintins",
	"farol_parintins", "final_atlas",
]
const CHOICES: Array[String] = ["atalho", "caminho_do_rio"]


class StoryState:
	extends RefCounted

	var pending_step: Variant = null
	var intro_seen: bool = false
	var atlas_received: bool = false
	var acelino_choice: Variant = null
	var manaus_lit: bool = false
	var encontro_lit: bool = false
	var acelino_careiro_choice: Variant = null
	var careiro_lit: bool = false
	var novo_airao_lit: bool = false
	var fish_released_with_iara: float = 0
	var itacoatiara_lit: bool = false
	var acelino_parintins_choice: Variant = null
	var parintins_lit: bool = false
	var final_lock_opened: bool = false
	var complete: bool = false
	var manaus_hold_solved: bool = false

	func to_dict() -> Dictionary:
		return {
			"pendingStep": pending_step, "introSeen": intro_seen, "atlasReceived": atlas_received,
			"acelinoChoice": acelino_choice, "farolManausAceso": manaus_lit,
			"farolEncontroAceso": encontro_lit, "acelinoCareiroChoice": acelino_careiro_choice,
			"farolCareiroAceso": careiro_lit, "farolNovoAiraoAceso": novo_airao_lit,
			"peixesSoltosComAIara": fish_released_with_iara, "farolItacoatiaraAceso": itacoatiara_lit,
			"acelinoParintinsChoice": acelino_parintins_choice, "farolParintinsAceso": parintins_lit,
			"finalLockOpened": final_lock_opened, "historiaCompleta": complete,
			"manausHoldSolved": manaus_hold_solved,
		}

	func lit_count() -> int:
		return (
			int(manaus_lit) + int(encontro_lit) + int(careiro_lit)
			+ int(novo_airao_lit) + int(itacoatiara_lit) + int(parintins_lit)
		)

	static func from_dict(saved: Dictionary) -> StoryState:
		var state: StoryState = StoryState.new()
		var data: Dictionary = JsonRead.dict(saved, "story")
		var seals: Dictionary = JsonRead.dict(saved, "seals")
		state.intro_seen = JsonRead.boolean(data, "introSeen", false)
		state.atlas_received = JsonRead.boolean(
			data, "atlasReceived", JsonRead.boolean(saved, "boatPrepared", false)
		)
		state.manaus_lit = JsonRead.boolean(
			data, "farolManausAceso", JsonRead.boolean(seals, "manaus", false)
		)
		state.encontro_lit = JsonRead.boolean(
			data, "farolEncontroAceso", JsonRead.boolean(seals, "careiro", false)
		)
		state.careiro_lit = JsonRead.boolean(data, "farolCareiroAceso", false)
		state.novo_airao_lit = JsonRead.boolean(data, "farolNovoAiraoAceso", false)
		state.itacoatiara_lit = JsonRead.boolean(data, "farolItacoatiaraAceso", false)
		state.parintins_lit = JsonRead.boolean(
			data, "farolParintinsAceso", JsonRead.boolean(seals, "parintins", false)
		)
		state.acelino_choice = _optional_choice(data, "acelinoChoice")
		state.acelino_careiro_choice = _optional_choice(data, "acelinoCareiroChoice")
		state.acelino_parintins_choice = _optional_choice(data, "acelinoParintinsChoice")
		state.fish_released_with_iara = JsonRead.number(data, "peixesSoltosComAIara", 0)
		state.complete = JsonRead.boolean(data, "historiaCompleta", false)
		state.manaus_hold_solved = JsonRead.boolean(data, "manausHoldSolved", false)
		var pending: Variant = data.get("pendingStep")
		state.final_lock_opened = state.complete or JsonRead.boolean(
			data, "finalLockOpened", "final_atlas" == str(pending)
		)
		if pending is String and PENDING_STEPS.has(pending):
			state.pending_step = pending
		elif saved.get("story") is Dictionary:
			state.pending_step = state._infer_pending(saved.get("missionPhase"), data.has("pendingStep"))
		return state

	static func _optional_choice(data: Dictionary, key: String) -> Variant:
		var choice: String = JsonRead.text(data, key, "")
		return choice if CHOICES.has(choice) else null

	func _infer_pending(phase: Variant, has_pending: bool) -> Variant:
		if lit_count() == LIGHTHOUSE_FIELDS.size() and not complete:
			if final_lock_opened:
				return "final_atlas"
			return null if has_pending else "farol_parintins"
		if phase == "fase2_santuario" and manaus_lit and not encontro_lit and acelino_choice == null:
			return "acelino"
		return null


var age_profile: String = GradeBands.DEFAULT_BAND
var adaptive: AdaptiveState = AdaptiveState.new()
var coins: float = 90
var respect: float = 0
var max_cargo_kg: float = 42
var fuel: float = 100
var max_fuel: float = 100
var selected_item_ids: Array[String] = ["bussola_solar"]
var boat_prepared: bool = false
var mission_phase: String = "fase1_porto"
var completed_phases: Array[String] = []
var upgrades: Dictionary = DEFAULT_UPGRADES.duplicate()
var time_of_day: String = "entardecer"
var seals: Dictionary = DEFAULT_SEALS.duplicate()
var collected_page_ids: Array[String] = []
var collected_crate_ids: Array[String] = []
var opened_chest_ids: Array[String] = []
var cleared_trail_ids: Array[String] = []
var collected_forage_ids: Array[String] = []
var food_count: float = 2
var antidote_count: float = 2
var bait_count: float = 2
var inventory: Dictionary = DEFAULT_INVENTORY.duplicate()
var gear: Dictionary = DEFAULT_GEAR.duplicate()
var visited_municipalities: Array[String] = ["manaus"]
var tracked_municipality: String = "manaus"
var heart_awakened: bool = false
var _has_player_position: bool = false
var player_position: Variant = null:
	set(value):
		player_position = value
		_has_player_position = true
var tutorial_seen: Variant = null
var story: StoryState = StoryState.new()


func _init(band: String = GradeBands.DEFAULT_BAND) -> void:
	age_profile = GradeBands.normalize(band)


func to_dict() -> Dictionary:
	var adaptive_data: Dictionary = adaptive.to_dict()
	adaptive_data["profile"] = age_profile
	var data: Dictionary = {
		"ageProfile": age_profile, "adaptive": adaptive_data, "coins": coins, "respect": respect,
		"maxCargoKg": max_cargo_kg, "fuel": fuel, "maxFuel": max_fuel,
		"selectedItemIds": selected_item_ids.duplicate(), "boatPrepared": boat_prepared,
		"missionPhase": mission_phase, "completedPhases": completed_phases.duplicate(),
		"upgrades": upgrades.duplicate(), "timeOfDay": time_of_day, "seals": seals.duplicate(),
		"collectedPageIds": collected_page_ids.duplicate(),
		"collectedCrateIds": collected_crate_ids.duplicate(),
		"openedChestIds": opened_chest_ids.duplicate(), "clearedTrailIds": cleared_trail_ids.duplicate(),
		"collectedForageIds": collected_forage_ids.duplicate(), "foodCount": food_count,
		"antidoteCount": antidote_count, "baitCount": bait_count, "inventory": inventory.duplicate(),
		"gear": gear.duplicate(), "visitedMunicipalities": visited_municipalities.duplicate(),
		"trackedMunicipality": tracked_municipality, "heartAwakened": heart_awakened,
		"story": story.to_dict(),
	}
	if player_position is Dictionary:
		var position_data: Dictionary = player_position
		data["playerPosition"] = position_data.duplicate()
	elif _has_player_position:
		data["playerPosition"] = null
	if tutorial_seen is bool:
		data["tutorialSeen"] = tutorial_seen
	return data


## A shallow copy of live progress with its own adaptive counters.
func copy() -> ExpeditionState:
	var copied: ExpeditionState = ExpeditionState.new(age_profile)
	for property: Dictionary in get_property_list():
		var usage: int = property["usage"]
		if usage & PROPERTY_USAGE_SCRIPT_VARIABLE:
			var key: StringName = property["name"]
			copied.set(key, get(key))
	copied._has_player_position = _has_player_position
	var progress: AdaptiveState = AdaptiveState.new()
	progress.level = adaptive.level
	progress.streak = adaptive.streak
	progress.mistakes = adaptive.mistakes
	progress.hints_used = adaptive.hints_used
	progress.solved_count = adaptive.solved_count
	copied.adaptive = progress
	return copied


static func from_dict(data: Dictionary) -> ExpeditionState:
	var state: ExpeditionState = ExpeditionState.new(JsonRead.text(data, "ageProfile", ""))
	state.adaptive = AdaptiveState.from_dict(JsonRead.dict(data, "adaptive"))
	state.coins = JsonRead.number(data, "coins", state.coins)
	state.respect = JsonRead.number(data, "respect", state.respect)
	state.max_cargo_kg = JsonRead.number(data, "maxCargoKg", state.max_cargo_kg)
	state.fuel = JsonRead.number(data, "fuel", state.fuel)
	state.max_fuel = JsonRead.number(data, "maxFuel", state.max_fuel)
	state.selected_item_ids = _strings(data, "selectedItemIds", state.selected_item_ids)
	state.boat_prepared = JsonRead.boolean(data, "boatPrepared", state.boat_prepared)
	var phase: String = JsonRead.text(data, "missionPhase", state.mission_phase)
	if Mission.PHASES.has(phase):
		state.mission_phase = phase
	state.completed_phases = _strings(data, "completedPhases", [], Mission.PHASES)
	state.upgrades = _restore_fields(JsonRead.dict(data, "upgrades"), DEFAULT_UPGRADES)
	var time: String = JsonRead.text(data, "timeOfDay", state.time_of_day)
	if EconomyCatalog.TIME_PRICE_MULT.has(time):
		state.time_of_day = time
	state.seals = _restore_fields(JsonRead.dict(data, "seals"), DEFAULT_SEALS)
	state.collected_page_ids = _strings(data, "collectedPageIds")
	state.collected_crate_ids = _strings(data, "collectedCrateIds")
	state.opened_chest_ids = _strings(data, "openedChestIds")
	state.cleared_trail_ids = _strings(data, "clearedTrailIds")
	state.collected_forage_ids = _strings(data, "collectedForageIds")
	state.food_count = JsonRead.number(data, "foodCount", state.food_count)
	state.antidote_count = JsonRead.number(data, "antidoteCount", state.antidote_count)
	state.bait_count = JsonRead.number(data, "baitCount", state.bait_count)
	var saved_inventory: Dictionary = JsonRead.dict(data, "inventory")
	for key: Variant in saved_inventory:
		if key is String:
			var count: float = JsonRead.number(saved_inventory, str(key), NAN)
			if is_finite(count):
				state.inventory[key] = count
	state.gear = _restore_fields(JsonRead.dict(data, "gear"), DEFAULT_GEAR)
	state.visited_municipalities = _strings(
		data, "visitedMunicipalities", state.visited_municipalities, DEFAULT_SEALS
	)
	var tracked: String = JsonRead.text(data, "trackedMunicipality", state.tracked_municipality)
	if DEFAULT_SEALS.has(tracked):
		state.tracked_municipality = tracked
	state.heart_awakened = JsonRead.boolean(data, "heartAwakened", state.heart_awakened)
	var place: Dictionary = JsonRead.dict(data, "playerPosition")
	var mode: String = JsonRead.text(place, "mode", "")
	var x: float = JsonRead.number(place, "x", NAN)
	var z: float = JsonRead.number(place, "z", NAN)
	var yaw: float = JsonRead.number(place, "yaw", NAN)
	if mode in ["boat", "foot"] and is_finite(x) and is_finite(z) and is_finite(yaw):
		state.player_position = {"x": x, "z": z, "mode": mode, "yaw": yaw}
	elif data.has("playerPosition") and data["playerPosition"] == null:
		state.player_position = null
	var tutorial: Variant = data.get("tutorialSeen")
	if tutorial is bool:
		state.tutorial_seen = tutorial
	state.story = StoryState.from_dict(data)
	return state


func has_real_progress() -> bool:
	if (
		boat_prepared or mission_phase != "fase1_porto" or respect > 0 or adaptive.solved_count > 0
		or not completed_phases.is_empty() or not collected_page_ids.is_empty()
		or not collected_crate_ids.is_empty() or not opened_chest_ids.is_empty()
		or not cleared_trail_ids.is_empty() or not collected_forage_ids.is_empty()
		or visited_municipalities.size() > 1 or seals.values().has(true) or gear != DEFAULT_GEAR
		or story.lit_count() > 0 or story.acelino_choice != null or story.manaus_hold_solved
	):
		return true
	for level: float in upgrades.values():
		if level > 1:
			return true
	return false


static func _strings(
	data: Dictionary, key: String, fallback: Array[String] = [], valid_ids: Dictionary = {}
) -> Array[String]:
	if not data.get(key) is Array:
		return fallback
	var values: Array[String] = []
	for item: Variant in JsonRead.array(data, key):
		if item is String and (valid_ids.is_empty() or valid_ids.has(item)):
			values.append(item)
	return values


static func _restore_fields(data: Dictionary, defaults: Dictionary) -> Dictionary:
	var result: Dictionary = {}
	for key: String in defaults:
		var fallback: Variant = defaults[key]
		if fallback is bool:
			result[key] = JsonRead.boolean(data, key, fallback as bool)
		else:
			var level: float = JsonRead.number(data, key, fallback as float)
			result[key] = int(level) if level in [1.0, 2.0, 3.0] else fallback
	return result
