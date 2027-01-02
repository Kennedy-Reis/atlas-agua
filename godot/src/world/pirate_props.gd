class_name PirateProps
extends Node3D
## A playful pirate lancha circling the Anavilhanas. No weapons, no fighting:
## the challenge is a race and an escape by maths.

var _boat: Node3D = Node3D.new()
var _phase: float = 0.0


func _ready() -> void:
	_boat.name = "PirateLancha"
	add_child(_boat)
	var mesh: MeshBuilder = MeshBuilder.new()
	mesh.box(Vector3(0, 0.45, 0), Vector3(7.5, 0.9, 2.2), Color("2b2b33"))
	mesh.box(Vector3(4.1, 0.65, 0), Vector3(1.2, 0.6, 1.4), Color("2b2b33"))
	mesh.box(Vector3(0, 0.95, 0), Vector3(7.1, 0.16, 2.35), Palette.WOOD)
	mesh.box(Vector3(-0.4, 1.05, 0), Vector3(4.6, 1.35, 1.8), Palette.WHITE)
	mesh.gable(Vector3(-0.4, 2.4, 0), Vector3(5.2, 0.65, 2.3), Color("c93a2b"), true)
	mesh.box(Vector3(-3.2, 1.0, 0), Vector3(0.14, 3.4, 0.14), Palette.DARK_WOOD)
	mesh.box(Vector3(-2.45, 3.85, 0), Vector3(1.5, 0.85, 0.06), Color("1c1c22"))
	_boat.add_child(mesh.instance("PirateHull"))
	for turn: int in [0, 2]:
		var out: float = 1.18 if turn == 0 else -1.18
		_boat.add_child(SignLabel.create(MeshBuilder.facing(Vector3(0, 1.35, out), turn), "PIRATAS DO RIO", 0.3, Color("c93a2b")))
	_boat.position = Vector3(PirateRace.PIRATE_SPOT.x, WorldLayout.WATER_Y, PirateRace.PIRATE_SPOT.y)
	_crew()


## Three playful pirates ride the lancha: captain aft, two lookouts.
## No weapons, no fighting; they idle and pause when far away.
func _crew() -> void:
	var spots: Array = [
		["pirata-a", Vector3(-2.9, 1.03, 0.0), PI / 2.0, 1.12, 1.02],
		["pirata-b", Vector3(2.6, 1.03, 0.55), PI / 2.0, 0.98, 1.0],
		["pirata-c", Vector3(1.4, 1.03, -0.6), PI / 2.0 + 0.4, 1.05, 0.95],
	]
	for spot: Array in spots:
		var pirate: KenneyFigure = KenneyFigure.new(
			spot[0] as String, spot[3] as float, spot[4] as float, false
		)
		pirate.position = spot[1] as Vector3
		pirate.rotation.y = spot[2] as float
		pirate.set_draw_distance(120.0)
		_boat.add_child(pirate)


func _process(delta: float) -> void:
	_phase = fposmod(_phase + delta * 0.16, TAU)
	var center: Vector2 = PirateRace.PIRATE_SPOT
	_boat.position = Vector3(center.x + cos(_phase) * 26.0, WorldLayout.WATER_Y + sin(_phase * 7.0) * 0.06, center.y + sin(_phase) * 13.0)
	_boat.rotation.y = -_phase
