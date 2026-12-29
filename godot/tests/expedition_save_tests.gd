class_name ExpeditionSaveTests
extends RefCounted

const ALL_LIT: Dictionary = {
	"farolManausAceso": true, "farolEncontroAceso": true, "farolCareiroAceso": true,
	"farolNovoAiraoAceso": true, "farolItacoatiaraAceso": true, "farolParintinsAceso": true,
}


static func run(expect: Callable) -> void:
	_test_restore(expect)
	_test_progress(expect)
	_test_slots(expect)


static func _test_restore(expect: Callable) -> void:
	var v1: Dictionary = {
		"version": 1, "band": GradeBands.EIGHTH_NINTH, "position": [27.0, 0.0, -40.0], "yaw": 1.25,
		"aboard": false, "dialogDone": true, "challengeDone": true, "diagnostics": true,
		"qualityChoice": QualityPolicy.MEDIUM,
		"adaptive": {"level": 3, "streak": 1.5, "mistakes": 1, "hintsUsed": 4, "solvedCount": 9},
	}
	var store: SaveStore = SaveStore.new("user://rules_v1_fixture.json")
	_write_fixture(store.path, JSON.stringify(v1))
	var upgraded: SaveState = store.read()
	var expected: Dictionary = v1.duplicate(true)
	expected["version"] = 2
	expected["expedition"] = ExpeditionState.new(GradeBands.EIGHTH_NINTH).to_dict()
	expected["manausChapter"] = ManausChapter.new().to_dict()
	expected["riverTravel"] = RiverTravel.new().to_dict()
	expected["encontroChapter"] = EncontroChapter.new().to_dict()
	expected["careiroChapter"] = CareiroChapter.new().to_dict()
	expected["novoAiraoChapter"] = NovoAiraoChapter.new().to_dict()
	expected["pirateRace"] = PirateRace.new().to_dict()
	expected["itacoatiaraChapter"] = ItacoatiaraChapter.new().to_dict()
	expect.call(JSON.stringify(upgraded.to_dict()) == JSON.stringify(expected), "v1 fields survive")
	expect.call(store.write(upgraded) == OK, "writes the v1 fixture as v2")
	expect.call(store.read().to_dict() == upgraded.to_dict(), "reloads the upgraded fixture")
	store.erase()

	var repaired: ExpeditionState = ExpeditionState.from_dict({
		"coins": 25, "fuel": "bad", "respect": null, "boatPrepared": true,
		"adaptive": {"level": true, "solvedCount": 6}, "foodCount": "bad",
		"collectedPageIds": ["page", false], "upgrades": {"engineLevel": 2, "hullLevel": "bad"},
		"seals": {"careiro": true, "parintins": "bad"},
		"inventory": {"fruit_acai": "bad", "fish_tucunare": 3},
		"gear": {"rodLevel": 99, "hasBoots": true, "hasNet": 1},
		"timeOfDay": "unknown", "trackedMunicipality": "unknown",
		"visitedMunicipalities": ["manaus", "unknown", "careiro"],
		"completedPhases": ["fase1_porto", "unknown"], "missionPhase": "unknown",
		"story": {"atlasReceived": null, "farolEncontroAceso": "bad", "introSeen": true},
	})
	expect.call(repaired.coins == 25 and repaired.fuel == 100 and repaired.respect == 0, "numeric defaults are per field")
	expect.call(repaired.food_count == 2 and repaired.collected_page_ids == ["page"], "counts and collections recover independently")
	expect.call(repaired.adaptive.level == 2 and repaired.adaptive.solved_count == 6, "adaptive fields recover independently")
	expect.call(repaired.upgrades == {"engineLevel": 2, "hullLevel": 1, "sonarLevel": 1}, "partial upgrades")
	expect.call(repaired.seals == {"manaus": false, "careiro": true, "novo_airao": false, "parintins": false}, "partial seals")
	expect.call(repaired.inventory == {"fruit_acai": 1.0, "fish_tucunare": 3.0}, "partial inventory")
	expect.call(repaired.gear["rodLevel"] == 1 and repaired.gear["hasBoots"] and not repaired.gear["hasNet"], "partial gear")
	expect.call(repaired.story.atlas_received and repaired.story.encontro_lit and repaired.story.intro_seen, "partial story")
	expect.call(repaired.time_of_day == "entardecer", "invalid time falls back")
	expect.call(repaired.tracked_municipality == "manaus", "invalid tracked municipality falls back")
	expect.call(repaired.visited_municipalities == ["manaus", "careiro"], "valid visited municipalities survive")
	expect.call(repaired.mission_phase == "fase1_porto", "invalid mission phase falls back")
	expect.call(repaired.completed_phases == ["fase1_porto"], "valid completed phases survive")
	var no_position: ExpeditionState = ExpeditionState.from_dict({"playerPosition": null})
	expect.call(no_position.to_dict().has("playerPosition"), "explicitly cleared position round-trips")
	expect.call(no_position.to_dict().get("playerPosition") == null, "cleared position is stored as null")
	expect.call(not ExpeditionState.new().to_dict().has("playerPosition"), "an unset position stays absent")

	var old_story: Dictionary = {"farolManausAceso": true}
	expect.call(_pending(old_story, "fase2_santuario") == "acelino", "restore missed Manaus choice")
	old_story["acelinoChoice"] = "atalho"
	expect.call(_pending(old_story, "fase2_santuario") == null, "keep the Manaus choice")
	expect.call(_pending(ALL_LIT, "livre") == "farol_parintins", "restore missed ending")
	var finished: Dictionary = ALL_LIT.merged({"historiaCompleta": true, "finalLockOpened": false})
	var story: ExpeditionState.StoryState = ExpeditionState.StoryState.from_dict({"story": finished})
	expect.call(story.pending_step == null, "completed story has no inferred ending")
	expect.call(story.final_lock_opened, "completed story counts as lock open")
	expect.call(
		ExpeditionState.StoryState.from_dict({"missionPhase": "fase2_santuario"}).pending_step == null,
		"pre-story saves never had pending scenes"
	)


static func _test_progress(expect: Callable) -> void:
	expect.call(not ExpeditionState.new().has_real_progress(), "initial state has no progress")
	var only_looked: ExpeditionState = ExpeditionState.from_dict({
		"coins": 500, "inventory": {"fruit_acai": 4}, "tutorialSeen": true,
		"playerPosition": {"x": 4, "z": 9, "mode": "foot", "yaw": 0},
		"story": {"introSeen": true, "atlasReceived": true},
	})
	expect.call(not only_looked.has_real_progress(), "opening the game is not progress")
	for patch: Dictionary in [
		{"boatPrepared": true}, {"respect": 15}, {"openedChestIds": ["chest"]},
		{"collectedForageIds": ["forage"]}, {"visitedMunicipalities": ["manaus", "careiro"]},
		{"upgrades": {"hullLevel": 2}}, {"gear": {"hasMachete": true}},
		{"adaptive": {"solvedCount": 1}}, {"story": {"manausHoldSolved": true}},
	]:
		expect.call(ExpeditionState.from_dict(patch).has_real_progress(), "progress: %s" % patch)


static func _test_slots(expect: Callable) -> void:
	var store: SaveStore = SaveStore.new("user://rules_slots_fixture.json")
	for id: int in SaveStore.SLOT_IDS:
		store.delete_slot(id)
	expect.call(SaveStore.suggest_slot_id(store.list_slots(), null) == 1, "suggest the first empty slot")
	for id: int in SaveStore.SLOT_IDS:
		var state: SaveState = SaveState.new()
		state.expedition.coins = id
		state.expedition.story.pending_step = "acelino_careiro"
		expect.call(store.write_slot(id, state, 10 * id) == OK, "write slot %d" % id)
		var view: Dictionary = store.read_slot(id)
		expect.call(view["status"] == "ready", "slot %d is ready" % id)
		var slot: Dictionary = view.get("save", {})
		expect.call(slot.get("schemaVersion") == SaveState.VERSION, "slot uses current save schema")
		expect.call(slot.get("updatedAt") == 10 * id, "slot keeps its supplied update time")
		var loaded: SaveState = slot.get("state", SaveState.new())
		expect.call(loaded.expedition.coins == id, "slot %d retains its own progress" % id)
		expect.call(loaded.expedition.story.pending_step == "acelino_careiro", "pending choice survives reload")
	expect.call(SaveStore.suggest_slot_id(store.list_slots(), null) == 3, "suggest the newest slot")
	expect.call(store.write_active_slot_id(2) == OK, "set active slot")
	expect.call(store.read_active_slot_id() == 2, "active slot survives reload")
	expect.call(SaveStore.suggest_slot_id(store.list_slots(), store.read_active_slot_id()) == 2, "prefer active ready slot")
	expect.call(store.delete_slot(1) == OK, "delete a non-active slot")
	expect.call(_statuses(store) == ["empty", "ready", "ready"], "other slots survive deletion")
	expect.call(store.read_active_slot_id() == 2, "keep the active marker for another slot")
	expect.call(SaveStore.suggest_slot_id(store.list_slots(), 1) == 3, "skip an empty last played slot")
	expect.call(store.delete_slot(2) == OK, "delete active slot")
	expect.call(store.read_active_slot_id() == null, "deletion clears the active marker")
	_write_fixture(store.slot_path(1), "{broken")
	_write_fixture(store.slot_path(3), '{"state":{"version":3,"expedition":{}}}')
	expect.call(_statuses(store) == ["unreadable", "empty", "unreadable"], "damaged and newer slots are unreadable")
	for id: int in SaveStore.SLOT_IDS:
		store.delete_slot(id)

	var blocked: SaveStore = SaveStore.new("user://missing_rules_directory/file")
	expect.call(blocked.write_slot(2, SaveState.new(), 1) != OK, "failed writes report an error")
	expect.call(_statuses(blocked) == ["empty", "empty", "empty"], "unavailable storage lists empty slots")


static func _pending(story: Dictionary, phase: String) -> Variant:
	return ExpeditionState.StoryState.from_dict({"story": story, "missionPhase": phase}).pending_step


static func _statuses(store: SaveStore) -> Array:
	var result: Array = []
	for view: Dictionary in store.list_slots():
		result.append(view["status"])
	return result


static func _write_fixture(path: String, content: String) -> void:
	var file: FileAccess = FileAccess.open(path, FileAccess.WRITE)
	file.store_string(content)
	file.close()
