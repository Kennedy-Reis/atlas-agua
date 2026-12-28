class_name ManausChapterSmoke
extends RefCounted
## Plays the Manaus chapter end to end inside the smoke harness: Atlas,
## gauge, forecast, landmark visits, hold, lighthouse and reload resume.


static func run(host: SmokeTest) -> void:
	var _game: Game = host._game
	print("Manaus chapter")
	await host._place(WorldLayout.VENDOR + Vector2(0, 2.2), PI)
	host._expect(_game.hud.action_text().begins_with("Conversar"), "chapter starts with a talk")
	_game.run_action()
	host._expect(host._has_label(_game.dialog, "Dona Raimunda"), "the vendor is Dona Raimunda")
	while _game.mode == Game.Mode.DIALOG:
		_game.dialog.next()
	host._expect(_game.state.chapter.step == ManausChapter.STEP_GAUGE, "Atlas received, gauge is next")
	host._expect(_game.state.expedition.story.atlas_received, "Atlas flag is set")
	host._expect(host._has_label(_game.hud.expedition_strip, "História · Manaus — Leia a régua do rio no porto"),
		"objective points at the gauge")
	await host._place(ManausChapter.GAUGE_SPOT, 0.0)
	host._expect(_game.hud.action_text().begins_with("Ler a régua"), "gauge offers its reading")
	_game.run_action()
	host._expect(_game.mode == Game.Mode.QUESTION and _game.question.visible, "gauge question opens")
	await _press_option(host, _game, 0)
	host._expect(_game.question.feedback_text().begins_with("Ainda não"), "gauge mistake is explained")
	host._expect(_game.state.chapter.step == ManausChapter.STEP_GAUGE, "gauge mistake keeps the step")
	await _press_option(host, _game, 1)
	host._button(_game.question, "Next").pressed.emit()
	host._expect(_game.mode == Game.Mode.WALKING, "gauge answer returns to the walk")
	host._expect(_game.state.chapter.step == ManausChapter.STEP_FORECAST, "forecast is next")
	host._expect(_game.hud.action_text().begins_with("Registrar previsão"), "guard offers the forecast")
	_game.run_action()
	await _press_option(host, _game, 0)
	host._expect(_game.question.feedback_text().begins_with("Ainda não"), "forecast mistake is explained")
	await _press_option(host, _game, 1)
	host._button(_game.question, "Next").pressed.emit()
	await _press_option(host, _game, 0)
	host._button(_game.question, "Next").pressed.emit()
	host._expect(_game.state.chapter.step == ManausChapter.STEP_LANDMARKS, "visits are next")
	host._expect(_game.state.chapter.forecast == ManausChapter.FORECAST_RAIN, "forecast is recorded")
	await host._stop_game()
	await host._start_game()
	_game = host._game
	host._button(_game.title, "Play").pressed.emit()
	await host._until_built()
	host._expect(_game.state.chapter.step == ManausChapter.STEP_LANDMARKS,
		"mid-chapter save resumes at the visits")
	host._expect(_game.state.chapter.forecast == ManausChapter.FORECAST_RAIN,
		"forecast survives reload")
	for entry: Dictionary in ManausChapter.LANDMARKS:
		await host._place(entry["spot"] as Vector2, 0.0)
		host._expect(_game.hud.action_text().begins_with("Conhecer: " + str(entry["name"])),
			"landmark offers a visit: %s" % entry["id"])
		_game.run_action()
		host._expect(host._has_label(_game.dialog, str(entry["info"])),
			"landmark info is shown: %s" % entry["id"])
		_game.dialog.next()
	host._expect(_game.state.chapter.visited_count() == ManausChapter.LANDMARKS.size(),
		"all landmarks counted")
	host._expect(_game.state.chapter.step == ManausChapter.STEP_HOLD, "hold is next")
	await host._place(ManausChapter.HOLD_SPOT, 0.0)
	host._expect(_game.hud.action_text().begins_with("Carregar o porão"), "pier offers the hold")
	_game.run_action()
	await _answer_hold(host, _game, true)
	host._expect(_game.mode == Game.Mode.WALKING, "hold returns to the walk")
	host._expect(_game.state.expedition.story.manaus_lit, "lighthouse is lit")
	host._expect(_game.state.expedition.coins == 170 and _game.state.expedition.respect == 60,
		"phase reward is paid once")
	var waterfront: MapChunk = _game.streamer.get_chunk(WorldLayout.CHUNK_WATERFRONT)
	var props: ChapterProps = waterfront.get_node_or_null(^"ChapterProps") as ChapterProps
	host._expect(props != null and props.is_lit(), "lighthouse lamp is on")
	host._expect(host._has_label(_game.hud.expedition_strip,
		"Meça o rio com a Cobra Grande — Navegue até o Encontro das Águas e acenda o farol de lá."),
		"objective moves to the next lighthouse")
	_game.run_action()
	await _answer_hold(host, _game, false)
	host._expect(_game.state.expedition.coins == 170, "repeat hold pays nothing")


static func _press_option(host: SmokeTest, _game: Game, index: int) -> void:
	var button: Button = _game.question.option_buttons()[index] as Button
	button.pressed.emit()
	await host._frames(2)


static func _answer_hold(host: SmokeTest, _game: Game, mistake_first: bool) -> void:
	var answers: Array[String] = ["15 caixas", "12 caixas", "12 caixas"]
	for step_index: int in answers.size():
		var buttons: Array[Node] = _game.question.option_buttons()
		if mistake_first and step_index == 0:
			for child: Node in buttons:
				var wrong: Button = child as Button
				if wrong.text != answers[step_index]:
					wrong.pressed.emit()
					break
			await host._frames(2)
			host._expect(_game.question.feedback_text().length() > 0,
				"hold mistake is explained")
		for child: Node in _game.question.option_buttons():
			var button: Button = child as Button
			if button.text == answers[step_index] and not button.disabled:
				button.pressed.emit()
				break
		await host._frames(2)
		host._button(_game.question, "Next").pressed.emit()
		await host._frames(2)
