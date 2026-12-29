class_name RadioLoops
extends RefCounted
## Recorded station tracks, stored base64 so they travel as text in the repo.
## Each station decodes once to a looping MP3 stream.

enum Station { OFF, PISEIRO, SERTANEJO, BOI_BUMBA }

const PATHS: Dictionary[Station, String] = {
	Station.PISEIRO: "res://assets/radio/piseiro.mp3.b64",
	Station.SERTANEJO: "res://assets/radio/sertanejo.mp3.b64",
	Station.BOI_BUMBA: "res://assets/radio/boi_bumba.mp3.b64",
}


static func render(station: Station) -> AudioStreamMP3:
	var encoded: String = FileAccess.get_file_as_string(PATHS[station])
	var stream: AudioStreamMP3 = AudioStreamMP3.new()
	stream.data = Marshalls.base64_to_raw(encoded)
	stream.loop = true
	return stream
