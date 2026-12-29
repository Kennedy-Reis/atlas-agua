class_name ObjectiveGuidance
extends RefCounted
## The player-facing instructions and navigation target for one objective.

var short_text: String
var guidance: String
var target_name: String
var target_position: Vector2


func _init(short: String, full: String, target: String, spot: Vector2 = Vector2.INF) -> void:
	short_text = short
	guidance = full
	target_name = target
	target_position = spot


func has_position() -> bool:
	return target_position.is_finite()
