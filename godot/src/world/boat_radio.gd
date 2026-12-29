class_name BoatRadio
extends AudioStreamPlayer
## Session selection. The radio pauses when the player leaves the boat or play.
## On the web a station downloads on first selection and is cached for the
## session; elsewhere the embedded track loads straight from the package.

const LABELS: Array[String] = ["Desligado", "Piseiro", "Sertanejo", "Boi-bumbá"]

var station: RadioLoops.Station = RadioLoops.Station.OFF
var _audible: bool = false
var _focused: bool = true
var _loops: Dictionary[RadioLoops.Station, AudioStreamMP3] = {}
var _request: HTTPRequest = HTTPRequest.new()
var _pending: RadioLoops.Station = RadioLoops.Station.OFF


func _ready() -> void:
	volume_db = -21.0
	add_child(_request)
	_request.request_completed.connect(_on_request_completed)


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
	_pending = RadioLoops.Station.OFF
	_request.cancel_request()
	if station == RadioLoops.Station.OFF:
		return
	if _loops.has(station):
		stream = _loops[station]
		_sync_playback()
	elif RadioLoops.is_web():
		_pending = station
		if _request.request(RadioLoops.web_url(station)) != OK:
			_pending = RadioLoops.Station.OFF
	else:
		_loops[station] = RadioLoops.load_embedded(station)
		stream = _loops[station]
		_sync_playback()


func set_audible(audible: bool) -> void:
	_audible = audible
	_sync_playback()


func _on_request_completed(
		result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray
) -> void:
	var downloaded: RadioLoops.Station = _pending
	_pending = RadioLoops.Station.OFF
	if downloaded == RadioLoops.Station.OFF or result != HTTPRequest.RESULT_SUCCESS \
			or response_code != 200:
		return
	var track: AudioStreamMP3 = RadioLoops.stream_from_bytes(body)
	if track == null:
		return
	_loops[downloaded] = track
	if station == downloaded:
		stream = track
		_sync_playback()


func _sync_playback() -> void:
	if stream == null:
		return
	var audible: bool = _audible and _focused
	stream_paused = not audible
	if audible and not playing:
		play()
