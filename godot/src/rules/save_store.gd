class_name SaveStore
extends RefCounted
## Reads and writes the save as JSON.

const DEFAULT_PATH: String = "user://save.json"

var path: String


func _init(file_path: String = DEFAULT_PATH) -> void:
	path = file_path


func read() -> SaveState:
	if not FileAccess.file_exists(path):
		return SaveState.new()
	var json: JSON = JSON.new()
	if json.parse(FileAccess.get_file_as_string(path)) != OK or not json.data is Dictionary:
		push_warning("The save is not valid JSON; starting from scratch.")
		return SaveState.new()
	var data: Dictionary = json.data
	return SaveState.from_dict(data)


## Writes beside the save and then replaces it, so that closing the app halfway
## never leaves a truncated file.
func write(state: SaveState) -> Error:
	var temporary: String = path + ".tmp"
	var file: FileAccess = FileAccess.open(temporary, FileAccess.WRITE)
	if file == null:
		return FileAccess.get_open_error()
	file.store_string(JSON.stringify(state.to_dict(), "  "))
	var write_error: Error = file.get_error()
	file.close()
	if write_error != OK:
		return write_error
	return DirAccess.rename_absolute(temporary, path)


func erase() -> Error:
	if not FileAccess.file_exists(path):
		return OK
	return DirAccess.remove_absolute(path)
