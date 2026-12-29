class_name RadioLoops
extends RefCounted
## Original four-bar sketches. Render each station once to a small mono loop.

enum Station { OFF, FORRO, SERTANEJO, BOI_BUMBA }
enum Voice { REED, STRINGS, PIPE, BASS, DRUM, RATTLE, TRIANGLE }

const RATE: int = 22050
const STEPS_PER_BAR: int = 8
const BPM: Dictionary[Station, float] = {
	Station.FORRO: 112.0, Station.SERTANEJO: 88.0, Station.BOI_BUMBA: 104.0,
}
const ROOTS: Dictionary[Station, Array] = {
	Station.FORRO: [50, 55, 47, 57],
	Station.SERTANEJO: [48, 45, 53, 55],
	Station.BOI_BUMBA: [52, 54, 52, 47],
}
const MELODIES: Dictionary[Station, Array] = {
	Station.FORRO: [
		0, 66, 69, 0, 71, 69, 66, 64, 67, 0, 71, 74, 0, 71, 67, 0,
		66, 0, 62, 66, 69, 0, 71, 74, 73, 71, 0, 69, 64, 0, 67, 0,
	],
	Station.SERTANEJO: [
		0, 0, 64, 67, 72, 0, 71, 67, 69, 0, 64, 0, 60, 64, 0, 67,
		65, 0, 69, 72, 0, 76, 72, 69, 67, 71, 0, 74, 71, 0, 67, 0,
	],
	Station.BOI_BUMBA: [
		64, 0, 0, 67, 69, 71, 0, 67, 66, 0, 69, 0, 73, 71, 69, 0,
		0, 76, 0, 74, 71, 0, 67, 69, 66, 0, 71, 74, 0, 71, 0, 0,
	],
}


static func render(station: Station) -> AudioStreamWAV:
	var beat_step: float = 30.0 / BPM[station]
	var melody: Array[int] = []
	melody.assign(MELODIES[station])
	var roots: Array[int] = []
	roots.assign(ROOTS[station])
	var mix: PackedFloat32Array = PackedFloat32Array()
	mix.resize(roundi(melody.size() * beat_step * RATE))
	var noise: RandomNumberGenerator = RandomNumberGenerator.new()
	noise.seed = 6031 + station
	for step: int in melody.size():
		var root: int = roots[floori(float(step) / STEPS_PER_BAR)]
		var note: int = melody[step]
		var at: float = step * beat_step
		var count: int = step % STEPS_PER_BAR
		match station:
			Station.FORRO:
				_forro(mix, at, count, root, note, beat_step)
			Station.SERTANEJO:
				_sertanejo(mix, at, count, root, note, beat_step, root == 45)
			Station.BOI_BUMBA:
				_boi_bumba(mix, at, count, root, note, beat_step, noise)
	var pcm: PackedByteArray = PackedByteArray()
	pcm.resize(mix.size() * 2)
	for i: int in mix.size():
		pcm.encode_s16(i * 2, roundi(clampf(mix[i], -1.0, 1.0) * 32767.0))
	var stream: AudioStreamWAV = AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = RATE
	stream.data = pcm
	stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
	stream.loop_end = mix.size()
	return stream


static func _forro(mix: PackedFloat32Array, at: float, step: int, root: int, note: int, cell: float) -> void:
	_hit(mix, at, cell * 0.63, 1710.0, 0.06 if step % 2 == 0 else 0.10, Voice.TRIANGLE)
	if step in [0, 3, 4, 7]:
		var downbeat: bool = step % 4 == 0
		_hit(mix, at, 0.15, 68.0 if downbeat else 128.0, 0.25 if downbeat else 0.11, Voice.DRUM)
		_note(mix, at, cell * 0.9, root - 12 if step < 4 else root - 5, 0.17, Voice.BASS)
	if note > 0:
		_note(mix, at, cell * 0.92, note, 0.27, Voice.REED)


static func _sertanejo(
	mix: PackedFloat32Array, at: float, step: int, root: int, note: int, cell: float, minor: bool
) -> void:
	var picking: Array[int] = [0, 7, 12, 16, 7, 16, 12, 7]
	var interval: int = picking[step]
	if minor and interval == 16:
		interval = 15
	_note(mix, at, cell * 1.6, root + interval, 0.17, Voice.STRINGS)
	if step in [0, 4]:
		_note(mix, at, cell * 1.5, root - 12 if step == 0 else root - 5, 0.18, Voice.BASS)
	if note > 0:
		_note(mix, at + cell * 0.05, cell * 1.2, note, 0.34, Voice.STRINGS)


static func _boi_bumba(
	mix: PackedFloat32Array, at: float, step: int, root: int, note: int, cell: float, noise: RandomNumberGenerator
) -> void:
	if step in [0, 2, 3, 5, 6]:
		var low: bool = step in [0, 3, 6]
		_hit(mix, at, 0.16, 72.0 if low else 159.0, 0.31 if low else 0.17, Voice.DRUM)
	if step in [1, 3, 4, 7]:
		_hit(mix, at, 0.08, 480.0, 0.14, Voice.RATTLE, noise)
	if step in [0, 3, 6]:
		_note(mix, at, cell * 0.9, root - 12 if step < 6 else root - 5, 0.2, Voice.BASS)
	if note > 0:
		_note(mix, at, cell * 0.81, note, 0.24, Voice.PIPE)


static func _note(
	mix: PackedFloat32Array, at: float, seconds: float, midi: int, volume: float, voice: Voice
) -> void:
	_hit(mix, at, seconds, 440.0 * pow(2.0, (midi - 69) / 12.0), volume, voice)


static func _hit(
	mix: PackedFloat32Array, at: float, seconds: float, frequency: float, volume: float,
	voice: Voice, noise: RandomNumberGenerator = null
) -> void:
	var start: int = roundi(at * RATE)
	var length: int = mini(roundi(seconds * RATE), mix.size() - start)
	var omega: float = TAU * frequency
	for i: int in length:
		var t: float = float(i) / RATE
		var phase: float = omega * t
		var envelope: float = minf(t * 230.0, 1.0) * minf(float(length - 1 - i) / 260.0, 1.0)
		var wave: float
		match voice:
			Voice.REED:
				wave = 0.57 * sin(phase) + 0.26 * sin(phase * 2.01) + 0.17 * sin(phase * 3.0)
				envelope *= 0.88 + 0.12 * sin(t * 38.0)
			Voice.STRINGS:
				wave = 0.62 * sin(phase) + 0.24 * sin(phase * 2.0) + 0.14 * sin(phase * 3.0)
				envelope *= exp(-6.0 * t)
			Voice.PIPE:
				wave = 0.78 * sin(phase + 0.14 * sin(t * 32.0)) + 0.22 * sin(phase * 2.0)
			Voice.BASS:
				wave = 0.84 * sin(phase) + 0.16 * sin(phase * 2.0)
				envelope *= exp(-4.0 * t)
			Voice.DRUM:
				wave = 0.77 * sin(phase + 8.0 * (1.0 - exp(-45.0 * t))) + 0.23 * sin(phase * 2.33)
				envelope *= exp(-20.0 * t)
			Voice.RATTLE:
				wave = noise.randf_range(-1.0, 1.0) * (0.67 + 0.33 * cos(phase))
				envelope *= exp(-27.0 * t)
			Voice.TRIANGLE:
				wave = 0.54 * sin(phase) + 0.29 * sin(phase * 1.43) + 0.17 * sin(phase * 2.7)
				envelope *= exp(-23.0 * t)
		mix[start + i] += wave * envelope * volume
