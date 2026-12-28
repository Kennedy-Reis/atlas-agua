class_name DiagnosticsOverlay
extends PanelContainer
## Live numbers for measuring on real devices. Hidden by default.

const REFRESH_SECONDS: float = 0.25

var text: String:
	get:
		return _label.text

var _label: Label = UiKit.label("", 19)
var _elapsed: float = 0.0
var _frames: int = 0
var _worst_ms: float = 0.0


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_theme_stylebox_override("panel", UiKit.box(Color(0, 0, 0, 0.62), 8, 10))
	_label.autowrap_mode = TextServer.AUTOWRAP_OFF
	add_child(_label)
	position = Vector2(18, 86)
	hide()


func measure(
	delta: float, streamer: ChunkStreamer, policy: QualityPolicy, people: int
) -> void:
	_elapsed += delta
	_frames += 1
	_worst_ms = maxf(_worst_ms, delta * 1000.0)
	if _elapsed < REFRESH_SECONDS:
		return
	if visible:
		_write(streamer, policy, people)
	_elapsed = 0.0
	_frames = 0
	_worst_ms = 0.0


func _write(streamer: ChunkStreamer, policy: QualityPolicy, people: int) -> void:
	var draw_calls: int = roundi(
		Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)
	)
	var triangles: int = roundi(
		Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)
	)
	var mode: String = "auto" if policy.choice == QualityPolicy.AUTO else "manual"
	_label.text = "\n".join([
		"FPS: %d" % roundi(_frames / _elapsed),
		"Quadro: %.1f ms (pior %.1f ms)" % [_elapsed * 1000.0 / _frames, _worst_ms],
		"Chamadas de desenho: %d" % draw_calls,
		"Triângulos: %s" % NumberFormat.decimal_br(triangles, 0),
		"Memória estática: %s" % _megabytes(Performance.MEMORY_STATIC),
		"Memória de vídeo: %s" % _megabytes(Performance.RENDER_VIDEO_MEM_USED),
		"Partes do mapa: %s" % streamer.describe(),
		"Pior fatia de montagem: %.1f ms" % (streamer.worst_slice_usec / 1000.0),
		"Qualidade: %s (%s)" % [policy.settings().label, mode],
		"Pessoas: %d" % people,
	])
	reset_size()


## Release exports do not count static memory and report zero.
func _megabytes(monitor: Performance.Monitor) -> String:
	var bytes: float = Performance.get_monitor(monitor)
	return "n/d nesta versão" if bytes <= 0.0 else "%.1f MB" % (bytes / 1048576.0)
