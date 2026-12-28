class_name Interactions
extends RefCounted
## What the player can do from a given place.

const NONE: String = ""
const TALK: String = "talk"
const EMBARK: String = "embark"
const DISEMBARK: String = "disembark"

const PROMPTS: Dictionary[String, String] = {
	TALK: "Conversar",
	EMBARK: "Embarcar",
	DISEMBARK: "Desembarcar",
}


static func available(spot: Vector2, aboard: bool) -> String:
	if aboard:
		return DISEMBARK
	if spot.distance_to(WorldLayout.VENDOR) <= WorldLayout.TALK_RANGE:
		return TALK
	if spot.distance_to(WorldLayout.PIER_SPOT_2D) <= WorldLayout.EMBARK_RANGE:
		return EMBARK
	return NONE


## Text of the action button; empty when there is nothing to do.
static func prompt(action: String) -> String:
	return PROMPTS[action] if PROMPTS.has(action) else ""
