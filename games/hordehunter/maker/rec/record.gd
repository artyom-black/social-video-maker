extends SceneTree
## Records ONE gameplay shot of Horde Hunter for the social videos.
## It runs only inside the maker's temporary copy of the game (record.py copies it to res://tools/_hh_rec.gd);
## it is never part of the game repo or a release.
##
##   xvfb-run godot --path GAME --resolution 1920x1080 --fixed-fps 30 \
##     --write-movie WORK/f.png --script res://tools/_hh_rec.gd -- params=WORK/params.json out=WORK/events.json
##
## A bot plays: it moves the hero (the gun fires by itself), picks upgrades, and runs the shot's script
## ("actions": swarms, the boss, an air strike, a max build, low health, slow motion…).
## The game's own landscape screen is filmed (1920x1080, HUD on); the video shows it whole inside the vertical reel.

var P: Dictionary = {}
var args: Dictionary = {}
var events: Array = []
var series: Array = []
var frame: int = 0
var start_frame: int = -1
var game: Node = null
var god := true
var god_floor := -1.0     # god mode keeps the health from dropping below this (-1 = full health)
var move := "circle"
var pick_after := 1.2
var _pick_wait := -1.0
var _stuck := 0.0
var _last_pos := Vector2.ZERO
var _turn := 1.0
var _ang := 0.0

func arg(key: String, fallback: String = "") -> String:
	return str(args.get(key, fallback))

func wait(frames: int = 1) -> void:
	for i in range(frames): await process_frame

func mark(name: String) -> void:
	if name == "start":
		if start_frame >= 0: return
		start_frame = frame
	events.append({"name": name, "frame": frame})
	print("[hh-rec] %s at frame %d" % [name, frame])

func t_now() -> float:
	return float(frame - start_frame) / 30.0 if start_frame >= 0 else 0.0

# ---------------------------------------------------------------- the save the match starts from

func prepare_save() -> void:
	var s: Dictionary = SaveData.load_data()
	var owned: Array = []
	for h in Catalog.HEROES: owned.append(String(h["id"]))
	for w in Catalog.WEAPONS: owned.append(String(w["id"]))
	for p in Catalog.PETS: owned.append(String(p["id"]))
	s["owned"] = owned
	s["hero"] = String(P.get("hero", "ranger"))
	s["weapon"] = String(P.get("weapon", "blaster"))
	s["pet"] = String(P.get("pet", ""))
	s["chapter"] = int(P.get("chapter", 1))
	s["unlocked"] = Catalog.CHAPTER_COUNT
	s["tutorial_done"] = true
	s["coach"] = {"dash": true, "strike": true, "grenade": true, "gas": true}
	s["music"] = bool(P.get("game_music", false))     # our own song is mixed in later; the game's sounds stay
	s["sound"] = true
	s["vibrate"] = false
	s["quality"] = "high"
	s["no_ads"] = true
	s["rated"] = true
	s["trials"] = {}
	s["grenades"] = 99
	s["smokes"] = 99
	var lv := int(P.get("item_level", 1))
	s["levels"] = {String(s["hero"]): lv, String(s["weapon"]): lv}
	if String(s["pet"]) != "": s["levels"][String(s["pet"])] = lv
	SaveData.save_data(s)
	SaveData.next_mode = "endless" if bool(P.get("endless", false)) else ""

# ---------------------------------------------------------------- the bot

func bot(_d: float) -> void:
	if game == null or game.player == null: return
	var pl = game.player
	if god and not pl.dead:
		pl.hp = pl.max_hp if god_floor < 0.0 else maxf(pl.hp, god_floor)
		if god_floor >= 0.0: pl.invuln_t = maxf(pl.invuln_t, 0.3)    # low health but safe: no bite can finish him
	var stick := Vector2.ZERO
	var t := t_now()
	match move:
		"still":
			stick = Vector2.ZERO
		"circle":      # a wide circle: the horde follows in a long trail (the classic satisfying kite)
			_ang += _turn * 0.55 / 30.0
			stick = Vector2(cos(_ang), sin(_ang))
		"zigzag":
			stick = Vector2(sign(sin(t * 1.3)), 0.6 * cos(t * 0.7)).normalized()
		"flee":        # away from the crowd, sliding around it (close calls)
			var c := Vector2.ZERO
			var n := 0
			for e in game.enemies.list:
				if e.pos.distance_to(pl.pos2) < 9.0:
					c += e.pos
					n += 1
			if n > 0:
				var away: Vector2 = (pl.pos2 - c / float(n)).normalized()
				stick = (away + away.orthogonal() * 0.6 * _turn).normalized()
			else:
				_ang += 0.4 / 30.0
				stick = Vector2(cos(_ang), sin(_ang))
	# stuck on a wall: turn the other way
	if pl.pos2.distance_to(_last_pos) < 0.01 and stick.length() > 0.1:
		_stuck += 1.0 / 30.0
		if _stuck > 0.4:
			_turn = -_turn
			_ang += PI * 0.6
			_stuck = 0.0
	else:
		_stuck = 0.0
	_last_pos = pl.pos2
	game.hud.joystick.output = stick
	# a level-up card row is open: wait a moment (viewers see the choice), then pick
	if paused and game.hud._cards.get_child_count() > 0:
		if _pick_wait < 0.0:
			_pick_wait = pick_after
			mark("levelup_open")
		_pick_wait -= 1.0 / 30.0
		if _pick_wait <= 0.0:
			var want := String(P.get("pick", ""))
			var chosen = null
			var cid := ""
			for col in game.hud._cards.get_children():
				if col.get_child_count() == 0: continue
				var ic = col.get_child(0)
				if not ("skill_id" in ic) or not ic.enabled: continue
				if chosen == null or String(ic.skill_id) == want:
					chosen = ic
					cid = String(ic.skill_id)
			if chosen != null:
				game.hud._pick(chosen, cid)
				mark("picked_" + cid)
			_pick_wait = 0.6
	elif not paused:
		_pick_wait = -1.0
	# the numbers the video shows live (kills, health, level)
	if start_frame >= 0 and frame % 6 == 0:
		series.append([snappedf(t, 0.01), int(game.kills), snappedf(pl.hp / maxf(1.0, pl.max_hp), 0.01), int(game.level), game.enemies.count()])

# ---------------------------------------------------------------- the shot's script

func act(a: Dictionary) -> void:
	var what := String(a.get("do", ""))
	match what:
		"god":           # on again after "hp": the hero stays alive at the health he has now (a real "1 HP left")
			god = bool(a.get("on", true))
			god_floor = maxf(1.0, game.player.hp) if bool(a.get("keep", true)) else -1.0
		"move": move = String(a.get("mode", "circle"))
		"swarm": game._swarm(float(a.get("hp", 1.0)))
		"group":
			for i in int(a.get("times", 1)):
				game._spawn_group(int(a.get("n", 12)), float(a.get("hp", 1.0)))
		"boss":
			game._spawn_boss()
			mark("boss")
		"nuke":
			var off := Vector2(float(a.get("dx", 0.0)), float(a.get("dy", -2.0)))
			game._big_bomb(game.player.pos2 + off)
			mark("nuke_drop")
		"skills":          # n stars on each listed skill at once (a max build: level 5 everywhere)
			var ids: Array = a.get("ids", ["power", "rapid", "multi", "pierce", "explode", "blades", "lightning"])
			for id in ids:
				for k in int(a.get("level", 5)):
					if int(game.skill_levels.get(id, 0)) >= 5: break
					game._pending_levelups += 1
					game._on_skill_chosen(String(id))
			mark("skills")
		"levelup":
			game._pending_levelups += 1
			game._open_levelup()
		"hp":
			god = false
			game.player.hp = game.player.max_hp * float(a.get("frac", 0.2))
		"dash":
			game.dash_cd = 0.0
			game.try_dash()
			mark("dash")
		"hud": game.hud.visible = bool(a.get("on", true))
		"speed": Engine.time_scale = float(a.get("scale", 1.0))
		"mark": mark(String(a.get("name", "moment")))
		"die":
			god = false
			game.player.hp = 0.1
	print("[hh-rec] t=%.2f %s" % [t_now(), what])

# ---------------------------------------------------------------- run

## The game's autoloads (Sfx, AdManager, Billing, Analytics, AppUpdate): Godot adds them for --script runs too; if a
## version does not, they are added here, in the project's order, before the match starts.
func ensure_autoloads() -> void:
	for p in ProjectSettings.get_property_list():
		var key := String(p["name"])
		if not key.begins_with("autoload/"): continue
		var nm := key.substr(9)
		if root.has_node(nm): continue
		var path := String(ProjectSettings.get_setting(key)).trim_prefix("*")
		var res = load(path)
		var n: Node = null
		if res is PackedScene: n = res.instantiate()
		elif res is Script:
			n = res.new()
		if n != null:
			n.name = nm
			root.add_child(n)
			print("[hh-rec] added autoload ", nm)
	await wait(2)

func shot() -> void:
	await ensure_autoloads()
	prepare_save()
	change_scene_to_file("res://scenes/game/Game.tscn")
	for i in range(240):
		await wait()
		var cs = current_scene
		if cs != null and "player" in cs and cs.player != null and cs.hud != null and cs.enemies != null:
			game = cs
			break
	if game == null:
		printerr("[hh-rec] the match never started")
		return
	game.hud.visible = bool(P.get("hud", true))      # the real game screen, HUD included
	await wait(int(float(P.get("warmup", 2.0)) * 30.0))      # zombies start coming; the clip starts after this
	mark("start")
	var acts: Array = (P.get("actions", []) as Array).duplicate()
	acts.sort_custom(func(x, y): return float(x.get("t", 0.0)) < float(y.get("t", 0.0)))
	var secs := float(P.get("seconds", 12.0))
	while t_now() < secs:
		while acts.size() > 0 and float(acts[0].get("t", 0.0)) <= t_now():
			act(acts.pop_front())
		if bool(P.get("stop_on_death", true)) and game.over:
			mark("over")
			await wait(int(float(P.get("after_death", 2.5)) * 30.0))
			break
		await wait()
	Engine.time_scale = 1.0

func _initialize() -> void:
	for item in OS.get_cmdline_user_args():
		var at := str(item).find("=")
		if at > 0: args[str(item).substr(0, at)] = str(item).substr(at + 1)
	process_frame.connect(func():
		frame += 1
		bot(1.0 / 30.0))
	var pf := arg("params", "")
	if pf != "" and FileAccess.file_exists(pf):
		var parsed = JSON.parse_string(FileAccess.get_file_as_string(pf))
		if parsed is Dictionary: P = parsed
	move = String(P.get("move", "circle"))
	pick_after = float(P.get("pick_after", 0.7 if bool(P.get("hud", true)) else 0.0))   # no cards on screen: pick at once (no frozen frames)
	god = bool(P.get("god", true))
	await shot()
	mark("end")
	var out := arg("out", "user://hh_events.json")
	var file := FileAccess.open(out, FileAccess.WRITE)
	if file != null:
		file.store_string(JSON.stringify({"params": P, "fps": 30, "start": start_frame, "events": events, "series": series}, "  "))
		file.close()
	print("[hh-rec] done")
	quit(0)
