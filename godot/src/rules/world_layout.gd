class_name WorldLayout
extends RefCounted
## The map in plain data: what is solid, where people walk and where chunks meet.
##
## Metres, x to the east and z to the south, as seen on a map of central Manaus:
## the Rio Negro at the bottom, the theatre at the top. Distances are compressed.
## Rectangles are Rect2(x, z, width, depth).

const CHUNK_WATERFRONT: int = 0
const CHUNK_INLAND: int = 1
const CHUNK_NAMES: Array[String] = ["Orla", "Centro"]

const BOUNDARY_Z: float = -10.0
## A chunk opens when the player gets this close to the boundary from the other
## side, and closes only beyond KEEP_MARGIN, so that standing on the line does
## not load and free it over and over.
const LOAD_MARGIN: float = 14.0
const KEEP_MARGIN: float = 22.0

const WATER_Y: float = -1.6
const PIER_Y: float = -0.6
const GROUND: Rect2 = Rect2(-48, -80, 96, 120)
const GANGWAY: Rect2 = Rect2(25.3, 40, 3.4, 10)
const PONTOON: Rect2 = Rect2(14, 50, 32, 7)
const TICKET_OFFICE: Rect2 = Rect2(36, 50.8, 6, 3)

const BOAT_CENTER: Vector3 = Vector3(29, WATER_Y, 60.6)
const DECK_Y: float = -0.25
const DECK: Rect2 = Rect2(20, 58.7, 17, 3.8)
const DECK_SPOT: Vector3 = Vector3(24, DECK_Y, 60.4)
const PIER_SPOT: Vector3 = Vector3(24, PIER_Y, 55.6)
const PIER_SPOT_2D: Vector2 = Vector2(24, 55.6)
const EMBARK_RANGE: float = 3.2

const BOAT_DOCK: Vector2 = Vector2(BOAT_CENTER.x, BOAT_CENTER.z)
const BOAT_DOCK_YAW: float = PI / 2.0
const BOAT_HALF_LENGTH: float = 11.0
const ARRIVAL: Vector2 = Vector2(537, 70)
const ARRIVAL_RANGE: float = 26.0
const DOCK_RANGE: float = 14.0
const MEETING: Vector2 = Vector2(510, 68)
const RIVER_WATER: Rect2 = Rect2(-430, 25, 1510, 364)
const CAREIRO_DECK: Rect2 = Rect2(640, 16, 40, 37)
const CAREIRO_DECK_Y: float = 0.95
const CAREIRO_DOCK: Vector2 = Vector2(660, 59)
const CAREIRO_LANDING: Vector2 = Vector2(660, 50)
const CAREIRO_FAIR: Vector2 = Vector2(660, 27)
const CAREIRO_STALLS: Array[Rect2] = [
	Rect2(649, 22, 5.2, 2.0), Rect2(657.4, 22, 5.2, 2.0), Rect2(665.8, 22, 5.2, 2.0),
]
const NOVO_DECK: Rect2 = Rect2(-310, 16, 44, 37)
const NOVO_DECK_Y: float = 0.95
const NOVO_DOCK: Vector2 = Vector2(-288, 59)
const NOVO_LANDING: Vector2 = Vector2(-288, 50)
const NOVO_FISH: Vector2 = Vector2(-288, 27)
const ITA_DECK: Rect2 = Rect2(900, 16, 44, 37)
const ITA_DECK_Y: float = 0.95
const ITA_DOCK: Vector2 = Vector2(922, 59)
const ITA_LANDING: Vector2 = Vector2(922, 50)
const ITA_PORT: Vector2 = Vector2(922, 27)

## Bank points run west to east, with the second coordinate measured southward.
const NORTH_BANK: Array[Vector2] = [
	Vector2(-360, 34), Vector2(-320, 32), Vector2(-250, 36), Vector2(-160, 33),
	Vector2(-78, 40), Vector2(78, 40), Vector2(103, 38), Vector2(136, 29),
	Vector2(169, 33), Vector2(206, 41), Vector2(237, 38), Vector2(269, 29),
	Vector2(305, 32), Vector2(336, 40), Vector2(369, 35), Vector2(402, 29),
	Vector2(428, 33), Vector2(461, 40), Vector2(495, 32), Vector2(531, 30),
	Vector2(565, 39), Vector2(600, 37), Vector2(620, 32), Vector2(700, 33),
	Vector2(742, 39), Vector2(820, 31), Vector2(880, 36), Vector2(940, 32),
	Vector2(1010, 36),
]
const SOUTH_BANK: Array[Vector2] = [
	Vector2(-360, 150), Vector2(-310, 142),
	Vector2(-250, 145), Vector2(-160, 134), Vector2(-70, 133), Vector2(-9, 142),
	Vector2(42, 135), Vector2(82, 130), Vector2(116, 135), Vector2(151, 142),
	Vector2(190, 137), Vector2(226, 126), Vector2(261, 128), Vector2(292, 137),
	Vector2(326, 140), Vector2(352, 133), Vector2(387, 135), Vector2(424, 148),
	Vector2(455, 158), Vector2(486, 156), Vector2(521, 147), Vector2(552, 140),
	Vector2(584, 143), Vector2(626, 153), Vector2(682, 149), Vector2(744, 157),
	Vector2(820, 151), Vector2(890, 145), Vector2(960, 152), Vector2(1010, 148),
]

const SPAWN: Vector3 = Vector3(-14, 0, 37)
## Facing north-west, toward the market front.
const SPAWN_YAW: float = PI + 0.35

const VENDOR: Vector2 = Vector2(-13.6, 28.6)
const TALK_RANGE: float = 3.4

const MARKET: Rect2 = Rect2(-36, 10, 30, 16)
const CUSTOMS_HOUSE: Rect2 = Rect2(34, 12, 14, 13)
const THEATRE: Rect2 = Rect2(12, -100, 30, 20)
const THEATRE_STEPS: Rect2 = Rect2(20, -80, 14, 2.4)
const PLAZA: Rect2 = Rect2(-10, -80, 58, 16)
const MONUMENT: Vector2 = Vector2(27, -71)

## Rows of houses; the seed keeps each row the same in every visit.
const BLOCKS_WATERFRONT: Array[Rect2] = [
	Rect2(-48, -9, 43, 11),
	Rect2(3, -9, 19, 11),
	Rect2(32, -9, 16, 11),
]
const BLOCKS_INLAND: Array[Rect2] = [
	Rect2(-48, -26, 43, 15),
	Rect2(3, -26, 19, 15),
	Rect2(32, -26, 16, 15),
	Rect2(-48, -56, 43, 22),
	Rect2(3, -56, 19, 22),
	Rect2(32, -56, 16, 22),
	Rect2(-48, -80, 38, 16),
	Rect2(-10, -94, 20, 14),
	Rect2(43, -94, 5, 14),
]

## Out of reach, on both sides of the map and behind the theatre.
const BLOCKS_BEYOND: Array[Rect2] = [
	Rect2(-78, 10, 29, 16), Rect2(-78, -9, 30, 11), Rect2(-78, -26, 30, 15),
	Rect2(-78, -56, 30, 22), Rect2(-78, -80, 30, 16),
	Rect2(49, 12, 29, 13), Rect2(48, -9, 30, 11), Rect2(48, -26, 30, 15),
	Rect2(48, -56, 30, 22), Rect2(49, -80, 29, 16),
	Rect2(-78, -120, 156, 14),
]

const STALLS: Array[Rect2] = [
	Rect2(6.2, 15, 3.6, 1.6),
	Rect2(13.2, 15, 3.6, 1.6),
	Rect2(6.2, 22.4, 3.6, 1.6),
	Rect2(13.2, 22.4, 3.6, 1.6),
]
const VENDOR_STAND: Rect2 = Rect2(-12.7, 27.4, 2.6, 1.3)

const STREET_LAMPS: Array[Vector2] = [
	Vector2(-32, 38.6), Vector2(-22, 38.6), Vector2(-6, 38.6), Vector2(4, 38.6),
	Vector2(16, 38.6), Vector2(23.4, 38.6), Vector2(30.6, 38.6), Vector2(42, 38.6),
	Vector2(-30, 9.2), Vector2(-12, 9.2), Vector2(5, 10), Vector2(20, 11), Vector2(33, 10),
	Vector2(22.8, -5), Vector2(31.2, -5), Vector2(-4.3, -5), Vector2(2.3, -5),
	Vector2(22.8, -18), Vector2(31.2, -18), Vector2(-4.3, -18), Vector2(2.3, -18),
	Vector2(-20, -26.8), Vector2(12, -33.2), Vector2(40, -26.8),
	Vector2(22.8, -45), Vector2(31.2, -45), Vector2(-4.3, -45), Vector2(2.3, -45),
	Vector2(-24, -56.8), Vector2(12, -56.8), Vector2(40, -56.8),
	Vector2(16, -65.5), Vector2(38, -65.5),
]
const TREES: Array[Vector2] = [
	Vector2(-40, 37.6), Vector2(-28, 37.6), Vector2(-1, 37.8), Vector2(10, 37.6),
	Vector2(36, 37.6), Vector2(-45.5, 22), Vector2(-45.5, 13),
	Vector2(4, -68), Vector2(14, -72), Vector2(42, -68), Vector2(44, -76), Vector2(6, -76),
	Vector2(-5, -70),
]
const GATE_POSTS: Array[Vector2] = [
	Vector2(22.5, BOUNDARY_Z), Vector2(31.5, BOUNDARY_Z),
	Vector2(-4.5, BOUNDARY_Z), Vector2(2.5, BOUNDARY_Z),
]
const POST_HALF: float = 0.2

const WAYPOINTS: Array[Vector2] = [
	Vector2(-43, 34), Vector2(-21, 32), Vector2(-1, 34), Vector2(11.5, 33),
	Vector2(27, 35), Vector2(44, 34),
	Vector2(-42, 6), Vector2(-1, 6), Vector2(11.5, 7), Vector2(27, 6), Vector2(42, 6),
	Vector2(-1, 19.5), Vector2(8, 19.5), Vector2(15, 19.5), Vector2(27, 19.5),
	Vector2(-1, -30), Vector2(27, -30), Vector2(-42, -30), Vector2(42, -30),
	Vector2(-1, -60), Vector2(27, -60), Vector2(-42, -60), Vector2(42, -60),
	Vector2(20, -70), Vector2(27, -75.4), Vector2(34, -70),
]
const STREETS: Array[Vector2i] = [
	Vector2i(0, 1), Vector2i(1, 2), Vector2i(2, 3), Vector2i(3, 4), Vector2i(4, 5),
	Vector2i(0, 6), Vector2i(6, 7), Vector2i(7, 8), Vector2i(8, 9), Vector2i(9, 10),
	Vector2i(2, 11), Vector2i(11, 7), Vector2i(11, 12), Vector2i(12, 13), Vector2i(13, 14),
	Vector2i(14, 4), Vector2i(14, 9),
	Vector2i(7, 15), Vector2i(9, 16),
	Vector2i(17, 15), Vector2i(15, 16), Vector2i(16, 18),
	Vector2i(15, 19), Vector2i(16, 20), Vector2i(21, 19), Vector2i(19, 20), Vector2i(20, 22),
	Vector2i(20, 23), Vector2i(20, 25), Vector2i(23, 24), Vector2i(24, 25),
]
## Waypoints where people rest: market, port gate, stalls, monument and theatre.
const STOPS: Array[int] = [1, 4, 12, 13, 23, 24, 25]


static func chunk_at(z: float) -> int:
	return CHUNK_WATERFRONT if z >= BOUNDARY_Z else CHUNK_INLAND


## Whether a chunk should be open for a player at z.
static func wants_chunk(chunk: int, z: float, already_open: bool) -> bool:
	var margin: float = KEEP_MARGIN if already_open else LOAD_MARGIN
	if chunk == CHUNK_WATERFRONT:
		return z > BOUNDARY_Z - margin
	return z < BOUNDARY_Z + margin


## Everything that stops a walker, in one chunk.
static func solids(chunk: int) -> Array[Rect2]:
	var rects: Array[Rect2] = []
	if chunk == CHUNK_WATERFRONT:
		rects.append_array(BLOCKS_WATERFRONT)
		rects.append_array([MARKET, CUSTOMS_HOUSE, VENDOR_STAND, TICKET_OFFICE])
		rects.append_array(STALLS)
	else:
		rects.append_array(BLOCKS_INLAND)
		rects.append_array([THEATRE, THEATRE_STEPS, _around(MONUMENT, 1.5)])
	for spot: Vector2 in props(STREET_LAMPS, chunk) + props(TREES, chunk) + props(GATE_POSTS, chunk):
		rects.append(_around(spot, POST_HALF))
	return rects


static func props(spots: Array[Vector2], chunk: int) -> Array[Vector2]:
	return spots.filter(func(spot: Vector2) -> bool: return chunk_at(spot.y) == chunk)


## Where the player may stand on foot, outside the boat.
static func is_walkable(spot: Vector2, margin: float = 0.3) -> bool:
	if not is_finite(spot.x) or not is_finite(spot.y):
		return false
	if NOVO_DECK.has_point(spot) or ITA_DECK.has_point(spot):
		return true
	if CAREIRO_DECK.has_point(spot):
		for stall: Rect2 in CAREIRO_STALLS:
			if stall.grow(margin).has_point(spot):
				return false
		return true
	var on_floor: bool = false
	for area: Rect2 in [GROUND, GANGWAY, PONTOON]:
		on_floor = on_floor or area.grow(0.05).has_point(spot)
	if not on_floor:
		return false
	for rect: Rect2 in solids(CHUNK_WATERFRONT) + solids(CHUNK_INLAND):
		if rect.grow(margin).has_point(spot):
			return false
	return true


static func height_at(spot: Vector2) -> float:
	if NOVO_DECK.has_point(spot):
		return NOVO_DECK_Y
	if ITA_DECK.has_point(spot):
		return ITA_DECK_Y
	if CAREIRO_DECK.has_point(spot):
		return CAREIRO_DECK_Y
	if spot.y <= GANGWAY.position.y:
		return 0.0
	return PIER_Y * clampf((spot.y - GANGWAY.position.y) / GANGWAY.size.y, 0.0, 1.0)


static func bank_z(bank: Array[Vector2], x: float) -> float:
	for i: int in range(1, bank.size()):
		if x <= bank[i].x:
			var start: Vector2 = bank[i - 1]
			var end: Vector2 = bank[i]
			return lerpf(start.y, end.y, clampf(inverse_lerp(start.x, end.x, x), 0.0, 1.0))
	return bank[bank.size() - 1].y


## Limit the hull to the channel, keeping room to slide along a bank.
static func keep_boat_in_channel(spot: Vector2, heading: float, careiro_open: bool = false, novo_open: bool = false, ita_open: bool = false) -> Vector2:
	var east: float = ITA_DOCK.x + 68.0 if ita_open else CAREIRO_DOCK.x + 68.0 if careiro_open else ARRIVAL.x + 38.0
	var x: float = clampf(spot.x, NOVO_DOCK.x - 68.0 if novo_open else 8.0, east)
	var half_span: float = BOAT_HALF_LENGTH * absf(cos(heading)) + 2.4 * absf(sin(heading))
	var north: float = -INF
	var south: float = INF
	for sample_x: float in [x - BOAT_HALF_LENGTH, x, x + BOAT_HALF_LENGTH]:
		north = maxf(north, bank_z(NORTH_BANK, sample_x))
		south = minf(south, bank_z(SOUTH_BANK, sample_x))
	var pier_gap: float = maxf(PONTOON.position.x - x, x - PONTOON.end.x) - BOAT_HALF_LENGTH
	north = lerpf(maxf(north, PONTOON.end.y), north, smoothstep(0.0, 16.0, pier_gap))
	var careiro_gap: float = maxf(CAREIRO_DECK.position.x - x, x - CAREIRO_DECK.end.x) - BOAT_HALF_LENGTH
	north = lerpf(maxf(north, CAREIRO_DECK.end.y), north, smoothstep(0.0, 12.0, careiro_gap))
	var novo_gap: float = maxf(NOVO_DECK.position.x - x, x - NOVO_DECK.end.x) - BOAT_HALF_LENGTH
	north = lerpf(maxf(north, NOVO_DECK.end.y), north, smoothstep(0.0, 12.0, novo_gap))
	var ita_gap: float = maxf(ITA_DECK.position.x - x, x - ITA_DECK.end.x) - BOAT_HALF_LENGTH
	north = lerpf(maxf(north, ITA_DECK.end.y), north, smoothstep(0.0, 12.0, ita_gap))
	return Vector2(x, clampf(spot.y, north + half_span + 0.5, south - half_span - 0.5))


static func at_confluence(spot: Vector2) -> bool:
	return spot.distance_squared_to(ARRIVAL) <= ARRIVAL_RANGE * ARRIVAL_RANGE


static func at_careiro_dock(spot: Vector2) -> bool:
	return spot.distance_squared_to(CAREIRO_DOCK) <= DOCK_RANGE * DOCK_RANGE


static func at_novo_dock(spot: Vector2) -> bool:
	return spot.distance_squared_to(NOVO_DOCK) <= DOCK_RANGE * DOCK_RANGE


static func at_ita_dock(spot: Vector2) -> bool:
	return spot.distance_squared_to(ITA_DOCK) <= DOCK_RANGE * DOCK_RANGE


## Name shown on screen for the place around the player.
static func place_name(spot: Vector2, aboard: bool) -> String:
	if ITA_DECK.has_point(spot) or (aboard and at_ita_dock(spot)):
		return "Itacoatiara"
	if NOVO_DECK.has_point(spot) or (aboard and at_novo_dock(spot)):
		return "Novo Airão"
	if CAREIRO_DECK.has_point(spot) or (aboard and at_careiro_dock(spot)):
		return "Careiro da Várzea"
	if aboard:
		if at_confluence(spot):
			return "Encontro das Águas"
		return "Comandante Kennedy"
	if spot.y > 40.0:
		return "Porto Flutuante"
	if spot.y < -64.0:
		return "Largo de São Sebastião · Teatro Amazonas"
	if spot.y < BOUNDARY_Z:
		return "Centro Histórico"
	if spot.x < 1.0 and spot.y > 10.0:
		return "Mercado Adolpho Lisboa"
	if spot.x < 21.0 and spot.y > 10.0:
		return "Feira da Manaus Moderna"
	if spot.y <= 10.0:
		return "Rua dos Barés"
	return "Orla do Rio Negro"


static func _around(spot: Vector2, half: float) -> Rect2:
	return Rect2(spot - Vector2(half, half), Vector2(half, half) * 2.0)
