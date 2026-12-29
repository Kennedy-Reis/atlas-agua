class_name BoatRadio
extends AudioStreamPlayer
## The station selection lasts for the session. Playback pauses outside active play aboard.

signal selection_changed
signal station_unavailable

const DOWNLOAD_TIMEOUT_SECONDS: float = 30.0
const LABELS: Array[String] = ["Desligado", "Piseiro", "Sertanejo", "Boi-bumbá"]

var station: RadioLoops.Station = RadioLoops.Station.OFF
var _audible: bool = false
var _focused: bool = true
var _loops: Dictionary[RadioLoops.Station, AudioStreamOggVorbis] = {}
var _request: HTTPRequest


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


func is_loading() -> bool:
	return _request != null


func cycle() -> void:
	_cancel_download()
	station = ((station + 1) % LABELS.size()) as RadioLoops.Station
	stop()
	stream = null
	if station == RadioLoops.Station.OFF:
		selection_changed.emit()
	elif _loops.has(station):
		_select_stream(_loops[station])
	elif OS.has_feature("web"):
		_download_track()
	else:
		_select_stream(RadioLoops.load_embedded(station))


func _download_track() -> void:
	var relative_path: String = "../radio/" + RadioLoops.file_name(station)
	var url: String = JavaScriptBridge.eval(
		"new URL(%s, window.location.href).href" % JSON.stringify(relative_path)
	) as String
	# A canceled request keeps its own identity until it is freed.
	_request = HTTPRequest.new()
	_request.timeout = DOWNLOAD_TIMEOUT_SECONDS
	add_child(_request)
	_request.request_completed.connect(_on_download_completed.bind(_request))
	if _request.request(url) != OK:
		_cancel_download()
		_select_stream(null)
		return
	selection_changed.emit()


func _cancel_download() -> void:
	if _request != null:
		_request.cancel_request()
		_request.queue_free()
		_request = null


func _on_download_completed(
	result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray,
	request: HTTPRequest
) -> void:
	if _request != request:
		return
	_cancel_download()
	var loaded: AudioStreamOggVorbis
	if result == HTTPRequest.RESULT_SUCCESS and response_code == 200:
		loaded = RadioLoops.decode(body.get_string_from_ascii())
	_select_stream(loaded)


func _select_stream(loaded: AudioStreamOggVorbis) -> void:
	if loaded == null:
		station = RadioLoops.Station.OFF
		station_unavailable.emit()
		return
	_loops[station] = loaded
	stream = loaded
	_sync_playback()
	selection_changed.emit()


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
