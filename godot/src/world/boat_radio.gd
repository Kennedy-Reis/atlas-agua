class_name BoatRadio
extends AudioStreamPlayer
## Session selection. The radio pauses when the player leaves the boat or play.

const LABELS: Array[String] = ["Desligado", "Piseiro", "Sertanejo", "Boi-bumbá"]

var station: RadioLoops.Station = RadioLoops.Station.OFF
var _audible: bool = false
var _focused: bool = true
var _loops: Dictionary[RadioLoops.Station, AudioStreamMP3] = {}


func _ready() -> void:
	volume_db = -21.0


func _notification(what: int) -> void:
	match what:
		NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_APPLICATION_FOCUS_OUT:
			_focused = false
			_sync_playback()
		NOTIFICATION_APPLICATION_RESUMED, NOTIFICATION_APPLICATION_FOCUS_IN:
			_focused = true
			_sync_playback()


func station_name() -> String:
	return LABELS[station]


func cycle() -> void:
	station = ((station + 1) % LABELS.size()) as RadioLoops.Station
	stop()
	stream = null
	if station != RadioLoops.Station.OFF:
		if not _loops.has(station):
			_loops[station] = RadioLoops.render(station)
		stream = _loops[station]
	_sync_playback()


func set_audible(audible: bool) -> void:
	_audible = audible
	_sync_playback()


func _sync_playback() -> void:
	if stream == null:
		return
	var audible: bool = _audible and _focused
	stream_paused = not audible
	if audible and not playing:
		play()
