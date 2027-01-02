extends SceneTree
## Records ONE scene of the real I Love Kanji app for the promo videos.
## It runs only inside the maker's temporary copy of the app (record.py copies
## it to res://tools/_rec.gd); it is never part of the app repo or a release.
##
## Run (record.py does this):
##   xvfb-run godot --path APP --resolution 1080x1920 --fixed-fps 30 \
##     --write-movie WORK/f.png --script res://tools/_rec.gd -- scene=flashcard out=WORK/events.json
##
## Everything happens on a computer test build: the paywall is skipped with the
## app's own test switch (Purchases.debug_skip, never possible on a phone).
## A finger dot shows every tap and every stroke, like a screen recording.
const Storage = preload("res://scripts/storage.gd")
const Content = preload("res://scripts/content.gd")
const Purchases = preload("res://scripts/purchases.gd")
const Prefs = preload("res://scripts/prefs.gd")
const WhatsNew = preload("res://scripts/whats_new.gd")
const Village = preload("res://scripts/village.gd")

const FILES := ["user://progress.json", "user://progress.json.bak", "user://progress.json.tmp",
	"user://welcome.json", "user://purchase.json", "user://subscription.json", "user://preview.json",
	"user://prefs.cfg", "user://whats_new_seen.json", "user://kana_practice.cfg"]

var main: Control
var args: Dictionary = {}
var events: Array = []
var frame: int = 0
var start_frame: int = -1
var finger: Control
var sim_day: int = 0
var sim_base: float = 0.0

# ---------------------------------------------------------------- helpers

func arg(key: String, fallback: String = "") -> String:
	return str(args.get(key, fallback))

func wait(frames: int = 1) -> void:
	for i in range(frames): await process_frame

func seconds(value: float) -> void:
	await wait(maxi(1, int(round(value * 30.0))))

## Marks a moment of the clip (seconds from the start of the clip).
func mark(name: String) -> void:
	if name == "start":
		if start_frame >= 0: return              # the clip starts once (a later "start" would cut the clip)
		start_frame = frame
	events.append({"name": name, "frame": frame})
	print("[rec] %s at frame %d" % [name, frame])

func node(name: String) -> Node:
	return main.find_child(name, true, false)

func wait_for(check: Callable, timeout: float = 8.0) -> bool:
	var frames := int(timeout * 30.0)
	for i in range(frames):
		if check.call(): return true
		await wait()
	print("[rec] waited %.1fs for a condition, going on" % timeout)
	return false

func clear_files() -> void:
	for file in FILES:
		if FileAccess.file_exists(file): DirAccess.remove_absolute(ProjectSettings.globalize_path(file))
	Prefs.forget()

# ---------------------------------------------------------------- finger

## A soft round "touch" like Android's show-taps, drawn above the app.
class Finger extends Control:
	var pressed: bool = false
	var ring: float = 0.0
	func _ready() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		size = Vector2(1, 1)
		z_index = 4000
	func _process(delta: float) -> void:
		if ring > 0.0:
			ring = maxf(0.0, ring - delta * 2.4)
		queue_redraw()
	func _draw() -> void:
		if not visible: return
		var r := 13.0 if pressed else 15.0
		draw_circle(Vector2.ZERO, r + 3.0, Color(0, 0, 0, 0.10))
		draw_circle(Vector2.ZERO, r, Color(1, 1, 1, 0.55 if pressed else 0.42))
		draw_arc(Vector2.ZERO, r, 0, TAU, 40, Color(0.2, 0.2, 0.25, 0.55), 1.6, true)
		if ring > 0.0:
			draw_arc(Vector2.ZERO, r + (1.0 - ring) * 22.0, 0, TAU, 48, Color(0.2, 0.2, 0.25, ring * 0.5), 2.0, true)

func ensure_finger() -> void:
	if is_instance_valid(finger): return
	var layer := CanvasLayer.new()
	layer.layer = 128
	root.add_child(layer)
	finger = Finger.new()
	finger.visible = false
	layer.add_child(finger)
	finger.position = Vector2(300, 700)

func move_finger(to: Vector2, duration: float = 0.35) -> void:
	ensure_finger()
	if not finger.visible:
		finger.position = to + Vector2(40, 120)
		finger.visible = true
	var from := finger.position
	var frames := maxi(1, int(duration * 30.0))
	for i in range(frames):
		var t := float(i + 1) / frames
		t = t * t * (3.0 - 2.0 * t)
		finger.position = from.lerp(to, t)
		await wait()

func hide_finger() -> void:
	if is_instance_valid(finger): finger.visible = false

## Moves the finger onto a control and taps it (the control's own signal fires).
func tap(target: Node, label: String = "") -> bool:
	if target == null or not (target is Control):
		print("[rec] tap target missing: ", label)
		return false
	var control := target as Control
	await move_finger(control.get_global_rect().get_center())
	finger.pressed = true
	await seconds(0.08)
	if not label.is_empty(): mark(label)
	finger.ring = 1.0
	if control is BaseButton:
		var button := control as BaseButton
		if not button.disabled: button.pressed.emit()
	finger.pressed = false
	await seconds(0.12)
	return true

## Traces every stroke of a DrawingPad with the finger, through the pad's own
## input (so the app checks and accepts each stroke like a real finger).
func trace(pad: Control, seconds_per_stroke: float = 0.55) -> void:
	if pad == null: return
	await wait_for(func(): return bool(pad.active), 12.0)
	var canvas = pad.canvas
	var count: int = canvas.strokes.size()
	for index in range(count):
		if not pad.active: break
		var stroke: PackedVector2Array = PackedVector2Array(canvas.strokes[index])
		if stroke.is_empty(): continue
		var local_points: Array = []
		for p in stroke: local_points.append(canvas._map(p))
		var to_global: Transform2D = canvas.get_global_transform()
		await move_finger(to_global * local_points[0], 0.22)
		finger.pressed = true
		var down := InputEventMouseButton.new()
		down.button_index = MOUSE_BUTTON_LEFT
		down.pressed = true
		down.position = local_points[0]
		pad._gui_input(down)
		var frames := maxi(4, int(seconds_per_stroke * 30.0))
		var total := local_points.size() - 1
		for i in range(frames):
			var f := float(i + 1) / frames * total
			var a := int(floor(f))
			var b := mini(a + 1, total)
			var point: Vector2 = local_points[a].lerp(local_points[b], f - a)
			var motion := InputEventMouseMotion.new()
			motion.position = point
			pad._gui_input(motion)
			finger.position = to_global * point
			await wait()
		var up := InputEventMouseButton.new()
		up.button_index = MOUSE_BUTTON_LEFT
		up.pressed = false
		up.position = local_points[total]
		pad._gui_input(up)
		finger.pressed = false
		mark("stroke_%d" % (index + 1))
		await seconds(0.12)

# ---------------------------------------------------------------- learners

## A learner who already used the app for `days` days (all four methods every
## day, reviews done), so Home shows a real streak and Progress real numbers.
func make_learner(level: String, goal: int, days: int) -> void:
	clear_files()
	sim_base = Time.get_unix_time_from_system() - days * 86400.0
	sim_day = 0
	var store = Storage.new(Storage.PATH, func() -> float: return sim_base + sim_day * 86400.0)
	store.configure(level, goal)
	for d in range(days):
		sim_day = d
		store.begin_day(store.available_for_methods(), true)
		for method in Storage.LEARNING_METHODS:
			if store.start_review(method):
				for i in range(200):
					var entry: Dictionary = store.ready_entry()
					if entry.is_empty(): break
					if not store.submit_review(str(entry.id), "know", 3200): break
			for id in store.learning_method_pending_ids(method):
				store.mark_learned(str(id), method, "know")
			store.finish_learning_method(method)
	quiet(store, days > 0)

## A brand-new learner who already chose a plan (first lesson of the level).
func make_new_learner(level: String, goal: int) -> void:
	clear_files()
	var store = Storage.new()
	store.configure(level, goal)
	quiet(store, false)

func kanji_id(kanji: String) -> String:
	for item in Content.all():
		if str(item.get("kanji", "")) == kanji: return str(item.id)
	return ""

## A learner whose lesson TODAY (in `method`) is exactly `kanji`: earlier days
## are lived through (all methods, reviews done), today's reviews of `method`
## are done, and the kanji before it in today's lesson are already learned.
## Unknown or other-level kanji fall back to the level's first lesson.
func make_lesson_learner(method: String, kanji: String, level: String, goal: int) -> void:
	var target := kanji_id(kanji)
	var entry := Content.by_id(target)
	if target.is_empty() or str(entry.get("level", "")) != level:
		print("[rec] kanji %s not in %s, using the first lesson" % [kanji, level])
		make_new_learner(level, goal)
		return
	# Pass 1 (scratch file): on which day does the kanji come up in this method?
	var days := -1
	sim_base = 0.0
	sim_day = 0
	var probe_path := "user://rec_probe.json"
	if FileAccess.file_exists(probe_path): DirAccess.remove_absolute(ProjectSettings.globalize_path(probe_path))
	var probe = Storage.new(probe_path, func() -> float: return 1_790_000_000.0 + sim_day * 86400.0)
	probe.configure(level, goal)
	for d in range(400):
		sim_day = d
		probe.begin_day(probe.available_for_methods(), true)
		if target in probe.learning_method_pending_ids(method):
			days = d
			break
		for m in Storage.LEARNING_METHODS:
			for id in probe.learning_method_pending_ids(m): probe.mark_learned(str(id), m, "know")
			probe.finish_learning_method(m)
	if days < 0:
		print("[rec] kanji %s never comes up in %s, using the first lesson" % [kanji, method])
		make_new_learner(level, goal)
		return
	# Pass 2 (the real file): live those days so that the last one is today.
	clear_files()
	sim_base = Time.get_unix_time_from_system() - days * 86400.0
	var store = Storage.new(Storage.PATH, func() -> float: return sim_base + sim_day * 86400.0)
	store.configure(level, goal)
	for d in range(days + 1):
		sim_day = d
		store.begin_day(store.available_for_methods(), true)
		for m in Storage.LEARNING_METHODS:
			if store.start_review(m):
				for i in range(300):
					var e: Dictionary = store.ready_entry()
					if e.is_empty(): break
					if not store.submit_review(str(e.id), "know", 3100): break
			if d == days: continue
			for id in store.learning_method_pending_ids(m): store.mark_learned(str(id), m, "know")
			store.finish_learning_method(m)
	for id in store.learning_method_pending_ids(method):
		if str(id) == target: break
		store.mark_learned(str(id), method, "know")
	print("[rec] lesson ready: %s in %s after %d days" % [kanji, method, days])
	quiet(store, true)

func lesson_learner(method: String, fallback_kanji: String) -> void:
	var kanji := arg("kanji", fallback_kanji)
	make_lesson_learner(method, kanji, arg("level", str(Content.by_id(kanji_id(kanji)).get("level", "N5"))), int(arg("goal", "5")))

## No pop-ups over the scene: method intros seen, no flip demo, no reminder
## prompt, today's streak celebration already shown, the "What's new" sheet of
## this version read and every village friend already greeted.
func quiet(store, _history: bool) -> void:
	var next: Dictionary = store.data.duplicate(true)
	next.study_started = true
	next.method_intro_seen = {}
	for method in Storage.LEARNING_METHODS: next.method_intro_seen[method] = true
	next.flip_demo_count = 99
	next.reminder_prompts = 99
	next.reminders_off_by_user = true
	next.celebration_seen = Time.get_date_string_from_system()
	next.progress_seen_at = Time.get_unix_time_from_system()
	store.commit(next)
	var news := FileAccess.open(WhatsNew.STATE_PATH, FileAccess.WRITE)
	if news != null:
		news.store_string(JSON.stringify({"version": WhatsNew.app_version()}))
		news.close()
	for level in Content.LEVELS: Prefs.write("friends_" + str(level), Village.FRIENDS.size())

func open_app() -> void:
	Purchases.debug_skip = true
	main = load("res://scenes/main.tscn").instantiate()
	root.add_child(main)
	await wait(8)
	var close := node("StreakContinue")
	if close != null and close is BaseButton: (close as BaseButton).pressed.emit()
	await wait(4)

func learn(method: String) -> void:
	main.learning_method = method
	main.navigate("Learn")
	await wait(6)

# ---------------------------------------------------------------- scenes

## Onboarding: tap the mountain → how many kanji, how many a day, age and where
## you found the app → "Making your plan" → "Your plan is ready".
func scene_plan() -> void:
	clear_files()
	Purchases.debug_skip = false
	main = load("res://scenes/main.tscn").instantiate()
	root.add_child(main)
	await wait(8)
	mark("start")
	await seconds(0.8)
	await tap(node("Choice_山"), "mountain")
	await seconds(1.4)
	await tap(node("WelcomeContinue"), "continue_mountain")
	await seconds(0.6)
	# The app picks the level from how many kanji the learner knows.
	var known: String = {"N4": "100_500", "N3": "over_500"}.get(arg("level", "N5"), "under_100")
	for answer in [["known", arg("known", known)], ["goal", arg("goal", "5")]]:
		await tap(node("WelcomeOption_" + str(answer[1])), "answer_" + str(answer[0]))
		await seconds(0.6)
		await tap(node("WelcomeContinue"), "continue_" + str(answer[0]))
		await seconds(0.6)
	await tap(node("WelcomeOption_" + arg("age", "25_34")), "answer_age")
	await seconds(0.4)
	await tap(node("WelcomeOption_" + arg("source", "tiktok")), "answer_source")
	await seconds(0.5)
	await tap(node("WelcomeContinue"), "continue_about")
	mark("plan_loading")
	hide_finger()
	await wait_for(func(): return node("PlanGoal") != null, 9.0)
	mark("plan_ready")
	hide_finger()
	await seconds(float(arg("hold", "3.0")))
	# ...and what the plan gives you: day 1 in the app with that plan (Home → Study), so the clip has a result.
	if arg("result", "1") == "1":
		main.queue_free()
		await wait(2)
		make_learner(arg("level", "N5"), int(arg("goal", "5")), 0)
		await open_app()
		main.navigate("Today")
		await wait(6)
		mark("home")
		await seconds(2.2)
		await tap(node("HomePrimaryAction"), "home_button")
		await wait(6)
		mark("study")
		hide_finger()
		await seconds(2.2)

func scene_home() -> void:
	make_learner(arg("level", "N5"), int(arg("goal", "5")), int(arg("days", "12")))
	await open_app()
	main.navigate("Today")
	await wait(6)
	mark("start")
	await seconds(float(arg("hold", "4")))

## The Study page: four methods, each with its own reviews due today.
func scene_study() -> void:
	make_learner(arg("level", "N5"), int(arg("goal", "5")), int(arg("days", "6")))
	await open_app()
	main.navigate("StudyMethod")
	await wait(6)
	mark("start")
	await seconds(float(arg("hold", "3.5")))

## Spaced repetition: the Learn page shows reviews due, a due flashcard comes
## back, the learner flips it and still knows it.
func scene_review() -> void:
	make_learner(arg("level", "N5"), int(arg("goal", "5")), int(arg("days", "6")))
	await open_app()
	main.navigate("StudyMethod")
	await wait(6)
	mark("start")
	await seconds(1.6)
	await tap(node("Learn_flashcard"), "open_review")
	await wait(8)
	mark("card")
	await seconds(1.3)
	await tap(node("Flashcard"), "flip")
	await seconds(3.5)
	await tap(node("Rate_know"), "yes")
	hide_finger()
	await seconds(float(arg("hold", "2.5")))

func scene_flashcard() -> void:
	lesson_learner("flashcard", "山")
	await open_app()
	await learn("flashcard")
	mark("start")
	await seconds(1.4)
	await tap(node("Flashcard"), "flip")
	await seconds(3.5)
	await tap(node("Rate_know"), "yes")
	hide_finger()
	await seconds(float(arg("hold", "2.5")))

func scene_quiz() -> void:
	lesson_learner("quiz", "水")
	await open_app()
	await learn("quiz")
	mark("start")
	await seconds(2.4)
	var right: Node = null
	var answers := node("QuizAnswers")
	if answers != null:
		for button in answers.get_children():
			if bool(button.get_meta("right", false)): right = button
	await tap(right, "answer")
	hide_finger()
	# The app moves on ~0.6 s after a right answer: slow its clock so the viewer can read the result.
	await seconds(0.4)
	Engine.time_scale = 0.001
	await seconds(float(arg("hold", "3.5")))
	Engine.time_scale = 1.0
	await seconds(0.4)

func scene_radicals() -> void:
	lesson_learner("kanji_math", "休")
	await open_app()
	await learn("kanji_math")
	mark("start")
	await seconds(1.4)
	# Each part button carries its place in the kanji (-1 = a wrong part).
	var by_part: Dictionary = {}
	var grid := node("BuildParts")
	if grid != null:
		for button in grid.get_children():
			var index := int(button.get_meta("choice", {}).get("index", -1))
			if index >= 0: by_part[index] = button
	if by_part.is_empty(): print("[rec] tap target missing: parts")
	for index in range(by_part.size()):
		await tap(by_part.get(index), "part_%d" % (index + 1))
		await seconds(0.7)
	mark("built")
	hide_finger()
	await seconds(float(arg("hold", "4")))

func scene_drawing() -> void:
	lesson_learner("drawing", "休")
	await open_app()
	await learn("drawing")
	mark("start")
	var pad := node("DrawingPad")
	await wait_for(func(): return pad != null and bool(pad.active), 12.0)
	mark("trace")
	await trace(pad)
	mark("drawn")
	hide_finger()
	await seconds(float(arg("hold", "3.5")))

func scene_kana() -> void:
	make_new_learner(arg("level", "N5"), int(arg("goal", "5")))
	await open_app()
	main.library_view.open_kana()
	await wait(6)
	mark("start")
	await seconds(1.2)
	await tap(node("Kana_" + arg("kana", "a")), "open")
	await wait(6)
	await tap(node("KanaSound"), "sound")
	await seconds(1.0)
	var pad := node("DrawingPad")
	await wait_for(func(): return pad != null and bool(pad.active), 12.0)
	mark("trace")
	await trace(pad, 0.6)
	mark("traced")
	await seconds(1.0)
	# then from memory: no guide, written again
	var modes := node("KanaMode")                 # [Trace, From memory]
	await tap(modes.get_child(1) if modes != null and modes.get_child_count() > 1 else null, "memory")
	await wait(6)
	pad = node("DrawingPad")
	await wait_for(func(): return pad != null and bool(pad.active), 8.0)
	await trace(pad, 0.55)
	mark("drawn")
	hide_finger()
	await seconds(float(arg("hold", "3")))

## Library: a kanji writes itself; a tap splits it into its parts.
func scene_library() -> void:
	make_learner(arg("level", "N5"), int(arg("goal", "5")), int(arg("days", "3")))
	await open_app()
	var id := arg("id", "")
	if id.is_empty():
		var wanted := arg("kanji", "休")
		for item in Content.all():
			if str(item.kanji) == wanted:
				id = str(item.id)
				break
	main.open_detail(id)
	await wait(6)
	mark("start")
	await seconds(3.0)
	var hero := node("LibraryHeroCard")
	if hero != null: await tap(hero, "split")
	hide_finger()
	await seconds(float(arg("hold", "2.5")))

func scene_progress() -> void:
	make_learner(arg("level", "N5"), int(arg("goal", "5")), int(arg("days", "10")))
	await open_app()
	main.navigate("Streak")                       # the old Progress page became the streak page
	await wait(6)
	mark("start")
	await seconds(float(arg("hold", "4")))

# ---------------------------------------------------------------- main

func _initialize() -> void:
	for item in OS.get_cmdline_user_args():
		var at := str(item).find("=")
		if at > 0: args[str(item).substr(0, at)] = str(item).substr(at + 1)
	process_frame.connect(func(): frame += 1)
	var scene := arg("scene", "flashcard")
	var method := "scene_" + scene
	if not has_method(method):
		printerr("[rec] unknown scene: ", scene)
		quit(2)
		return
	await call(method)
	mark("end")
	var out := arg("out", "user://events.json")
	var file := FileAccess.open(out, FileAccess.WRITE)
	if file != null:
		file.store_string(JSON.stringify({"scene": scene, "args": args, "fps": 30, "start": start_frame, "events": events}, "  "))
		file.close()
	print("[rec] done: ", scene)
	quit(0)
