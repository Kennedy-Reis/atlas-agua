class_name SaveStore
extends RefCounted
## The current single-save path and three independent expedition slots.

const DEFAULT_PATH: String = "user://save.json"
const SLOT_IDS: Array[int] = [1, 2, 3]

var path: String


func _init(file_path: String = DEFAULT_PATH) -> void:
	path = file_path


func read() -> SaveState:
	if not FileAccess.file_exists(path):
		return SaveState.new()
	var data: Variant = _read_json(path)
	if not data is Dictionary:
		push_warning("The save is not valid JSON; starting from scratch.")
		return SaveState.new()
	return SaveState.from_dict(data as Dictionary)


func write(state: SaveState) -> Error:
	return _write_text(path, JSON.stringify(state.to_dict(), "  "))


func erase() -> Error:
	return _erase_file(path)


func slot_path(slot_id: int) -> String:
	return "%s.slot_%d" % [path, slot_id]


func read_slot(slot_id: int) -> Dictionary:
	var file_path: String = slot_path(slot_id)
	if not SLOT_IDS.has(slot_id) or not FileAccess.file_exists(file_path):
		return {"slotId": slot_id, "status": "empty"}
	var data: Variant = _read_json(file_path)
	if not data is Dictionary:
		return {"slotId": slot_id, "status": "unreadable"}
	var saved: Dictionary = JsonRead.dict(data as Dictionary, "state")
	if (
		JsonRead.number(saved, "version", 0) != SaveState.VERSION
		or not saved.get("expedition") is Dictionary
	):
		return {"slotId": slot_id, "status": "unreadable"}
	return {
		"slotId": slot_id, "status": "ready",
		"save": {
			"slotId": slot_id, "schemaVersion": SaveState.VERSION,
			"updatedAt": JsonRead.number(data as Dictionary, "updatedAt", 0),
			"state": SaveState.from_dict(saved),
		},
	}


func list_slots() -> Array[Dictionary]:
	var slots: Array[Dictionary] = []
	for slot_id: int in SLOT_IDS:
		slots.append(read_slot(slot_id))
	return slots


## The timestamp is provided in epoch milliseconds.
func write_slot(slot_id: int, state: SaveState, updated_at: int) -> Error:
	if not SLOT_IDS.has(slot_id):
		return ERR_INVALID_PARAMETER
	var data: Dictionary = {"updatedAt": updated_at, "state": state.to_dict()}
	return _write_text(slot_path(slot_id), JSON.stringify(data))


func delete_slot(slot_id: int) -> Error:
	if not SLOT_IDS.has(slot_id):
		return ERR_INVALID_PARAMETER
	var error: Error = _erase_file(slot_path(slot_id))
	if error == OK and read_active_slot_id() == slot_id:
		return _erase_file(path + ".active")
	return error


func read_active_slot_id() -> Variant:
	var active_path: String = path + ".active"
	if FileAccess.file_exists(active_path):
		var raw: String = FileAccess.get_file_as_string(active_path)
		for slot_id: int in SLOT_IDS:
			if raw == str(slot_id):
				return slot_id
	return null


func write_active_slot_id(slot_id: int) -> Error:
	if not SLOT_IDS.has(slot_id):
		return ERR_INVALID_PARAMETER
	return _write_text(path + ".active", str(slot_id))


static func suggest_slot_id(slots: Array[Dictionary], last_played: Variant) -> Variant:
	var first_empty: Variant = null
	var most_recent: Variant = null
	var latest_time: float = -INF
	for slot: Dictionary in slots:
		var slot_id: Variant = slot["slotId"]
		if slot["status"] == "ready":
			if slot_id == last_played:
				return slot_id
			var save: Dictionary = slot["save"]
			var updated_at: float = JsonRead.number(save, "updatedAt", 0)
			if most_recent == null or updated_at > latest_time:
				most_recent = slot_id
				latest_time = updated_at
		elif slot["status"] == "empty" and first_empty == null:
			first_empty = slot_id
	return most_recent if most_recent != null else first_empty


## Writes beside the destination before replacing it, so an interrupted write
## keeps the last complete file. Unique temporary paths allow last-write-wins.
static func _write_text(destination: String, content: String) -> Error:
	var temporary: String = "%s.%d.%d.%d.tmp" % [
		destination, OS.get_process_id(), OS.get_thread_caller_id(), Time.get_ticks_usec(),
	]
	var file: FileAccess = FileAccess.open(temporary, FileAccess.WRITE)
	if file == null:
		return FileAccess.get_open_error()
	file.store_string(content)
	var error: Error = file.get_error()
	file.close()
	if error == OK:
		error = DirAccess.rename_absolute(temporary, destination)
	if error != OK:
		_erase_file(temporary)
	return error


static func _erase_file(file_path: String) -> Error:
	if not FileAccess.file_exists(file_path):
		return OK
	var error: Error = DirAccess.remove_absolute(file_path)
	return OK if error == ERR_FILE_NOT_FOUND else error


static func _read_json(file_path: String) -> Variant:
	var json: JSON = JSON.new()
	if json.parse(FileAccess.get_file_as_string(file_path)) != OK:
		return null
	return json.data
