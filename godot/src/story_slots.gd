class_name StorySlots
extends RefCounted
## Coordinates the active story and the compatibility copy of its save.

const NO_SLOT: int = 0

var active_id: int = NO_SLOT

var _store: SaveStore
var _protect_legacy: bool = false


func _init(store: SaveStore) -> void:
	_store = store


func load_initial() -> SaveState:
	var previous: Variant = _store.read_active_slot_id()
	if previous is int:
		var slot_id: int = previous
		var loaded: SaveState = _saved_state(_store.read_slot(slot_id))
		if loaded != null:
			active_id = slot_id
			return loaded
	var backup: SaveStore = SaveStore.new(_store.path + ".legacy")
	var legacy: SaveState = _read_legacy(backup.path)
	var from_backup: bool = legacy != null
	if not from_backup:
		legacy = _read_legacy(_store.path)
	if legacy != null:
		legacy.expedition = GradeBands.change_expedition_band(legacy.expedition, legacy.band)
		for slot: Dictionary in _store.list_slots():
			if slot["status"] != "empty":
				continue
			var slot_id: int = JsonRead.integer(slot, "slotId", NO_SLOT)
			if _write_slot(slot_id, legacy) and _activate(slot_id):
				if from_backup and _mirror(legacy):
					_check(backup.erase(), "remove the adopted legacy backup")
				return legacy
			break
	_protect_legacy = FileAccess.file_exists(_store.path)
	return SaveState.new()


func open(slot_id: int, band: String, device_state: SaveState) -> SaveState:
	var slot: Dictionary = _store.read_slot(slot_id)
	var loaded: SaveState = _saved_state(slot)
	if slot["status"] == "empty":
		loaded = fresh_state(device_state)
		loaded.band = GradeBands.normalize(band)
		loaded.expedition.age_profile = loaded.band
		if not _write_slot(slot_id, loaded):
			return null
	if loaded == null or not _activate(slot_id):
		return null
	_mirror(loaded)
	return loaded


func save(state: SaveState) -> void:
	if active_id != NO_SLOT and _write_slot(active_id, state):
		_mirror(state)


func delete(slot_id: int) -> bool:
	if not SaveStore.SLOT_IDS.has(slot_id):
		return false
	# Erase the mirror first so it cannot reappear as an unmigrated save.
	if slot_id == active_id and not _protect_legacy:
		if not _check(_store.erase(), "erase the compatibility save"):
			return false
	var deleted: bool = _check(_store.delete_slot(slot_id), "delete the story")
	if slot_id == active_id and (deleted or not FileAccess.file_exists(_store.slot_path(slot_id))):
		active_id = NO_SLOT
		return true
	return deleted


static func fresh_state(device_state: SaveState) -> SaveState:
	var state: SaveState = SaveState.new()
	state.quality_choice = device_state.quality_choice
	state.diagnostics = device_state.diagnostics
	return state


func _write_slot(slot_id: int, state: SaveState) -> bool:
	var now: int = floori(Time.get_unix_time_from_system() * 1000.0)
	return _check(_store.write_slot(slot_id, state, now), "write the story")


func _activate(slot_id: int) -> bool:
	if not _check(_store.write_active_slot_id(slot_id), "mark the active story"):
		return false
	active_id = slot_id
	return true


func _mirror(state: SaveState) -> bool:
	if _protect_legacy:
		# Older data can be kept here until a future startup can adopt it.
		var backup: String = _store.path + ".legacy"
		if FileAccess.file_exists(backup):
			return false
		var moved: Error = DirAccess.rename_absolute(_store.path, backup)
		if not _check(moved, "keep the legacy save"):
			return false
		_protect_legacy = false
	return _check(_store.write(state), "write the compatibility save")


static func _saved_state(slot: Dictionary) -> SaveState:
	return JsonRead.dict(slot, "save").get("state") as SaveState


static func _read_legacy(path: String) -> SaveState:
	if not FileAccess.file_exists(path):
		return null
	var json: JSON = JSON.new()
	if json.parse(FileAccess.get_file_as_string(path)) != OK or not json.data is Dictionary:
		return null
	var data: Dictionary = json.data
	var version: float = JsonRead.number(data, "version", 0)
	if version != SaveState.VERSION and version != SaveState.PREVIOUS_VERSION:
		return null
	return SaveState.from_dict(data)


static func _check(error: Error, operation: String) -> bool:
	if error != OK:
		push_warning("Could not %s: %s" % [operation, error_string(error)])
	return error == OK
