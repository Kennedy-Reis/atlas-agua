class_name JsonRead
extends RefCounted
## Typed reads from parsed JSON: a missing key or a wrong type gives the fallback.


static func number(data: Dictionary, key: String, fallback: float) -> float:
	var value: Variant = data.get(key)
	if value is float:
		var as_float: float = value
		return as_float if is_finite(as_float) else fallback
	if value is int:
		var as_int: int = value
		return as_int
	return fallback


static func integer(data: Dictionary, key: String, fallback: int) -> int:
	return roundi(number(data, key, fallback))


static func boolean(data: Dictionary, key: String, fallback: bool) -> bool:
	var value: Variant = data.get(key)
	if value is bool:
		var as_bool: bool = value
		return as_bool
	return fallback


static func text(data: Dictionary, key: String, fallback: String) -> String:
	var value: Variant = data.get(key)
	if value is String:
		var as_string: String = value
		return as_string
	return fallback


static func dict(data: Dictionary, key: String) -> Dictionary:
	var value: Variant = data.get(key)
	if value is Dictionary:
		var as_dict: Dictionary = value
		return as_dict
	return {}


static func array(data: Dictionary, key: String) -> Array:
	var value: Variant = data.get(key)
	if value is Array:
		var as_array: Array = value
		return as_array
	return []
