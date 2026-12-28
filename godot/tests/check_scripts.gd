extends SceneTree
## Loads every script, scene and shader of the project. The project settings turn
## the important GDScript warnings into errors, so this is also the lint step.
##
##   godot --headless --path godot --script res://tests/check_scripts.gd

const FOLDERS: Array[String] = ["res://src", "res://scenes", "res://shaders", "res://tests"]
const EXTENSIONS: Array[String] = ["gd", "tscn", "gdshader"]
const MAX_LINES: int = 600

var _failures: int = 0
var _checked: int = 0


func _init() -> void:
	for folder: String in FOLDERS:
		_check_folder(folder)
	print("Script check: %d files loaded, %d failed" % [_checked - _failures, _failures])
	quit(1 if _failures > 0 or _checked == 0 else 0)


func _check_folder(folder: String) -> void:
	for child: String in DirAccess.get_directories_at(folder):
		_check_folder(folder.path_join(child))
	for file: String in DirAccess.get_files_at(folder):
		if EXTENSIONS.has(file.get_extension()):
			_check_file(folder.path_join(file))


func _check_file(path: String) -> void:
	_checked += 1
	var problem: String = ""
	var resource: Resource = load(path)
	var script: GDScript = resource as GDScript
	if resource == null:
		problem = "does not load"
	elif script != null and not script.can_instantiate():
		problem = "does not compile"
	elif FileAccess.get_file_as_string(path).count("\n") > MAX_LINES:
		problem = "has more than %d lines" % MAX_LINES
	if problem != "":
		_failures += 1
		printerr("FAIL %s %s" % [path, problem])
