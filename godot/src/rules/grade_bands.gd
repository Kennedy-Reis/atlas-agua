class_name GradeBands
extends RefCounted
## Grade bands the player or teacher can pick. The ids match the web game.

const SIXTH_SEVENTH: String = "cartografo_9_11"
const EIGHTH_NINTH: String = "naturalista_12_14"
const DEFAULT_BAND: String = SIXTH_SEVENTH
const ALL: Array[String] = [SIXTH_SEVENTH, EIGHTH_NINTH]

const LABELS: Dictionary[String, String] = {
	SIXTH_SEVENTH: "6º e 7º ano",
	EIGHTH_NINTH: "8º e 9º ano",
}

const FOCUS: Dictionary[String, String] = {
	SIXTH_SEVENTH: "Proporção, fração e porcentagem",
	EIGHTH_NINTH: "Equações, sistemas e funções",
}


static func normalize(band: String) -> String:
	return band if ALL.has(band) else DEFAULT_BAND
