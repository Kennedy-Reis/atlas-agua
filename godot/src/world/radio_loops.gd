class_name RadioLoops
extends RefCounted
## Owner-supplied generated recordings. Base64 supports text-only publishing.
## Switching to binary assets requires a maintainer to push them locally.

enum Station { OFF, PISEIRO, SERTANEJO, BOI_BUMBA }

const EMBEDDED_DIR: String = "res://assets/radio/"
const FILE_NAMES: Dictionary[Station, String] = {
	Station.PISEIRO: "piseiro.ogg.b64",
	Station.SERTANEJO: "sertanejo.ogg.b64",
	Station.BOI_BUMBA: "boi_bumba.ogg.b64",
}


static func file_name(station: Station) -> String:
	return FILE_NAMES.get(station, "")


static func decode(encoded: String) -> AudioStreamOggVorbis:
	var data: PackedByteArray = Marshalls.base64_to_raw(encoded)
	if data.size() < 4 or data.slice(0, 4).get_string_from_ascii() != "OggS":
		return null
	var stream: AudioStreamOggVorbis = AudioStreamOggVorbis.load_from_buffer(data)
	if stream != null:
		stream.loop = true
	return stream


static func load_embedded(station: Station) -> AudioStreamOggVorbis:
	var name: String = file_name(station)
	if name.is_empty():
		return null
	return decode(FileAccess.get_file_as_string(EMBEDDED_DIR + name))
