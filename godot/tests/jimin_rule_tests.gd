class_name JiminRuleTests
extends RefCounted

const STEP: float = 0.05


static func run(expect: Callable) -> void:
	var cat: JiminWalk = JiminWalk.new()
	expect.call(cat.sitting and cat.can_pet(JiminWalk.HOME + Vector2(0.0, 1.8)),
		"Jimin starts seated within petting reach in the fair")
	expect.call(not cat.can_pet(JiminWalk.HOME + Vector2(0.0, 2.1)), "Jimin has a short petting reach")
	cat.position = Vector2(8.25, 24.12)
	expect.call(not cat.can_pet(Vector2(8.25, 22.25)), "a stall blocks petting through the counter")
	_wander(expect)
	_follow(expect)


static func _wander(expect: Callable) -> void:
	var cat: JiminWalk = JiminWalk.new()
	var centres: Dictionary[String, bool] = {}
	var hint: bool = false
	var rest_time: float = 0.0
	var clear: bool = true
	for i: int in roundi(230.0 / STEP):
		var before: Vector2 = cat.position
		var speed: float = cat.step(STEP, Vector2.INF, WorldLayout.VENDOR)
		clear = clear and cat.segment_clear(before, cat.position)
		if cat.sitting and speed == 0.0:
			centres[WorldLayout.place_name(cat.position, false)] = true
			if cat.position == JiminWalk.VENDOR_HINT:
				hint = true
			if i * STEP > 6.0:
				rest_time += STEP
	expect.call(clear, "Jimin's walking segments stay clear of geometry")
	expect.call(rest_time >= 12.0 and centres.has("Feira da Manaus Moderna")
		and centres.has("Mercado Adolpho Lisboa") and centres.has("Centro Histórico"),
		"Jimin visits and rests at the fair, market and historic centre")
	expect.call(hint and JiminWalk.VENDOR_HINT.distance_to(WorldLayout.VENDOR) > WorldLayout.TALK_RANGE,
		"Jimin sits beside the active Banca 7 objective outside the talk radius")
	cat = JiminWalk.new()
	for _i: int in roundi(65.0 / STEP):
		cat.step(STEP, Vector2.INF, ManausChapter.GAUGE_SPOT)
		if cat.position == JiminWalk.VENDOR_HINT:
			expect.call(false, "Jimin hinted at Banca 7 during a different objective")
			return
	expect.call(true, "Jimin skips the Banca 7 hint for a different objective")


static func _follow(expect: Callable) -> void:
	var cat: JiminWalk = JiminWalk.new()
	cat.pet(JiminWalk.HOME + Vector2(0, 1.25))
	expect.call(is_equal_approx(cat.follow_left, 25.0) and cat.sitting,
		"petting starts a 25-second follow with a seated pause")
	var player: Vector2 = Vector2(8.2, 21.7)
	var clear: bool = true
	for _i: int in roundi(8.0 / STEP):
		var before: Vector2 = cat.position
		cat.step(STEP, player, Vector2.INF)
		clear = clear and cat.segment_clear(before, cat.position)
	expect.call(clear and cat.position.distance_to(player) < 1.6,
		"Jimin follows around a stall to a player close to the counter")
	expect.call(cat.sitting and cat.position.distance_to(player) >= 1.4,
		"Jimin waits a comfortable distance from the stopped player")
	for _i: int in roundi(16.9 / STEP):
		cat.step(STEP, player, Vector2.INF)
	expect.call(cat.follow_left > 0.0, "Jimin is still following just before 25 seconds")
	var before_expiry: Vector2 = cat.position
	for _i: int in roundi(1.0 / STEP):
		cat.step(STEP, player, Vector2.INF)
	expect.call(cat.follow_left == 0.0 and cat.position.distance_to(before_expiry) > 0.5,
		"Jimin returns to wandering when the follow expires")
	cat.pet(cat.position)
	cat.step(STEP, WorldLayout.PIER_SPOT_2D, Vector2.INF)
	expect.call(cat.follow_left == 0.0 and JiminWalk.AREA.has_point(cat.position),
		"Jimin stays on the streets when the player heads to the pier")
