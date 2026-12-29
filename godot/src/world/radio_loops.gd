class_name RadioLoops
extends RefCounted
## Recorded station tracks as binary MP3 assets.
## Android and desktop embed them in the package and load them locally.
## The web export leaves them out of the initial package; the page serves
## each track next to the game and the radio downloads a station only
## when the player selects it.

enum Station { OFF, PISEIRO, SERTANEJO, BOI_BUMBA }

const PATHS: Dictionary[Station, String] = {
	Station.PISEIRO: "res://assets/radio/piseiro.mp3",
	Station.SERTANEJO: "res://assets/radio/sertanejo.mp3",
	Station.BOI_BUMBA: "res://assets/radio/boi_bumba.mp3",
}

const WEB_FILES: Dictionary[Station, String] = {
	Station.PISEIRO: "radio/piseiro.mp3",
	Station.SERTANEJO: "radio/sertanejo.mp3",
	Station.BOI_BUMBA: "radio/boi_bumba.mp3",
}


static func is_web() -> bool:
	return OS.has_feature("web")


## Embedded track, ready to loop. Null only if the asset is missing.
static func load_embedded(station: Station) -> AudioStreamMP3:
	var stream: AudioStreamMP3 = load(PATHS[station]) as AudioStreamMP3
	if stream != null:
		stream.loop = true
	return stream


## Absolute URL of the track served beside the web page.
static func web_url(station: Station) -> String:
	var href: String = str(JavaScriptBridge.eval("window.location.href"))
	var base: String = href.split("?")[0].split("#")[0]
	if not base.ends_with("/"):
		base = base.substr(0, base.rfind("/") + 1)
	return base + WEB_FILES[station]


## Downloaded bytes as a looping stream; null when they are not an MP3.
static func stream_from_bytes(bytes: PackedByteArray) -> AudioStreamMP3:
	if bytes.size() < 3:
		return null
	var stream: AudioStreamMP3 = AudioStreamMP3.new()
	stream.data = bytes
	if stream.get_length() <= 0.0:
		return null
	stream.loop = true
	return stream
