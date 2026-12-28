class_name RuleTestDraws
extends RefCounted
## The same Mulberry32 sequence used by the TypeScript rule tests.

const MASK: int = 0xffffffff
const RANGE: float = 4294967296.0

var _state: int


func _init(seed: int) -> void:
	_state = seed & MASK


func next() -> float:
	_state = (_state + 0x6d2b79f5) & MASK
	var mixed: int = ((_state ^ (_state >> 15)) * (1 | _state)) & MASK
	mixed = ((mixed + ((mixed ^ (mixed >> 7)) * (61 | mixed))) & MASK) ^ mixed
	return ((mixed ^ (mixed >> 14)) & MASK) / RANGE
