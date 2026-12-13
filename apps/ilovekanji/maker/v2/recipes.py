"""The agent's recipes: what the agent may change in the videos without touching code.

The agent (social-video-agent (apps/ilovekanji)) keeps one file per format in agent/recipes/<format>.json and one agent/recipes/settings.json.
Every night the maker reads them, checks every field, and uses the built-in default for anything missing or invalid
(the reason goes into the run log, so the agent sees it next run). Nothing the agent writes can break a video.

<format>.json
  weight        how often this format is made, relative to the others (0 = off). The day always has 5 videos.
  hooks         1–6 hook variants, rotated day by day:
                  id      unique, e.g. "drawing#2" (logged with every video, so its stats can be compared)
                  say     what voice C says first (max 90 chars); add-ons may define their own placeholders.
                  screen  1–4 big on-screen words in order: {"text": "CAN'T *READ*", "at": "can"}
                          text max 22 chars, *word* = red; "at" = the spoken word it appears on ("" = at the start)
                  test    true = an experiment: used every other day for this format, the normal hooks on the other days
  caption       {"tiktok": [...], "instagram": [...]} templates, rotated; placeholders below
  hashtags      {"tiktok": [...], "instagram": [...]} max 8 each, each starting with #
settings.json
  cta           {"cta": "...", "cta_2": ..., ...} the closing lines (1–5, max 110 chars); must contain "I Love Kanji" and
                "Google Play" or "link in bio"
  formats_per_day_note  (ignored; the day always has 5 videos and 2× N5, 2× N4, 1× N3 – owner rule)

Caption placeholders: {kanji} {meaning} {level} {reading} {word} {word_reading} {word_meaning} {parts} {tip} {cards}
"""
import copy, json, os, re

FORMATS = ["drawing"]       # built in; add-ons come from extras.py (kanji_math, flashcard, quiz deleted 2026-11-18: weakest on IG for 4 weeks)
SAY_IDS = {"drawing": "draw_1"}
PLACEHOLDERS = {"kanji", "meaning", "level", "reading", "word", "word_reading", "word_meaning", "parts", "tip", "cards",
                "K", "M", "A", "B", "AM", "BM", "W", "WR", "WM", "L"}
# "free" (owner, 2026-11-29): NOTHING in the app is free (hard paywall). New users get a free TRIAL (Yearly 7 days,
# Monthly 3 days; Lifetime none). "free" is allowed only as that trial: "7-day free trial", "try it free for 7 days".
# Never "free app", "N5 is free", "first 10 kanji free", "learn for free" ...
_FREE_BAD = re.compile(r"free\s+(app|download|to download|forever|kanji|level|lesson)|app\s+(is|for)\s+free|\bfor\s+free\b|"
                       r"start\s+(for\s+)?free|100\s*%\s*free|totally\s+free|completely\s+free|N[1-5]\s+(is\s+)?(completely\s+)?free|"
                       r"first\s+(10|ten)\s+kanji|(everything|all\s+(kanji|levels))\s+(is\s+|are\s+)?free", re.I)
_FREE_OK = re.compile(r"free\s+trial|trial\b|free\s+for\s+(7|seven|3|three)\s+days|(7|seven|3|three)[- ]days?\s+free", re.I)


def misleading_free(s):
    """True when a line says 'free' without meaning the free trial (7 days on Yearly, 3 on Monthly), or calls the app or any content free."""
    if not re.search(r"\bfree\b", s or "", re.I): return False
    return bool(_FREE_BAD.search(s)) or not _FREE_OK.search(s)


class _Forbidden:
    def search(self, s): return misleading_free(s)


FORBIDDEN = _Forbidden()
TT = ["#learnjapanese", "#kanji", "#japanese", "#nihongo", "#jlpt"]
IG = ["#learnjapanese", "#kanji", "#japanese", "#nihongo", "#studyjapanese", "#jlpt"]
IG_END = "\n\nFollow for a new kanji every day 🔔\nI Love Kanji · 7-day free trial, link in bio"

DEFAULTS = {
    "settings": {"cta": {
        "cta": "Get I Love Kanji on Google Play. Link in bio.",
        "cta_2": "Start a 7-day free trial of I Love Kanji. Link in bio.",
        "cta_3": "Follow for tomorrow's kanji. I Love Kanji, link in bio.",
        "cta_4": "Two thousand more in I Love Kanji. Link in bio.",
        "cta_5": "Try I Love Kanji free for 7 days. Link in bio."}},
    "drawing": {"weight": 1, "hooks": [
        {"id": "drawing#1", "say": "You're probably writing this kanji wrong.",
         "screen": [{"text": "YOU'RE WRITING", "at": ""}, {"text": "THIS KANJI", "at": "this"}, {"text": "*WRONG*", "at": "wrong"}]}],
        "caption": {"tiktok": ["You're probably writing {kanji} wrong ✍️ Real stroke order for “{meaning}” #{level}"],
                    "instagram": ["The real stroke order for {kanji} (“{meaning}”).\n\n{tip}\n\nSave it and practice once today ✍️" + IG_END]},
        "hashtags": {"tiktok": TT, "instagram": IG}},
}


def cta_ok(s):
    """A closing line names the app and where to get it (Google Play, or the link in the bio)."""
    return "I Love Kanji" in s and ("Google Play" in s or re.search(r"link in (the )?bio", s, re.I) is not None)


def _check_text(s, maxlen, what, errs):
    if not isinstance(s, str) or not s.strip(): errs.append(f"{what}: must be text"); return False
    if len(s) > maxlen: errs.append(f"{what}: longer than {maxlen} characters"); return False
    if FORBIDDEN.search(s): errs.append(f"{what}: 'free' only as the free trial ('7-day free trial', 'try it free for 7 days') – nothing in the app is free"); return False
    return True


def _hook(h, fmt, i, errs):
    w = f"{fmt}.json hooks[{i}]"
    if not isinstance(h, dict): errs.append(f"{w}: must be an object"); return None
    if not re.fullmatch(r"[a-z0-9_]+#\w+|(exp|plan)-[\w-]+", str(h.get("id", ""))): errs.append(f"{w}: id like '{fmt}#2', 'exp-name' or 'plan-name'"); return None
    if not _check_text(h.get("say"), 90, f"{w}.say", errs): return None
    scr = h.get("screen")
    if not isinstance(scr, list) or not 1 <= len(scr) <= 4: errs.append(f"{w}.screen: 1–4 items"); return None
    said = h["say"].lower()
    for j, s in enumerate(scr):
        if not isinstance(s, dict) or not _check_text(s.get("text"), 22, f"{w}.screen[{j}].text", errs): return None
        at = s.get("at", "")
        if at and at.lower() not in said: errs.append(f"{w}.screen[{j}].at: '{at}' is not in the spoken line"); return None
    return {"id": h["id"], "say": h["say"], "screen": [{"text": s["text"], "at": s.get("at", "")} for s in scr], "test": bool(h.get("test"))}


def _templates(lst, what, errs):
    out = []
    for i, t in enumerate(lst if isinstance(lst, list) else []):
        if not _check_text(t, 1500, f"{what}[{i}]", errs): continue
        bad = set(re.findall(r"\{(\w+)\}", t)) - PLACEHOLDERS
        if bad: errs.append(f"{what}[{i}]: unknown placeholder {sorted(bad)}"); continue
        out.append(t)
    return out


def all_formats():
    import extras
    return FORMATS + [n for n in extras.discover() if n not in FORMATS]


def load(agent_dir):
    """Returns (recipes, errors). recipes = defaults overridden by every valid field of the agent's files."""
    import extras
    R, errs = copy.deepcopy(DEFAULTS), list(extras.ERRORS.values()) if extras.discover() is not None else []
    for n, m in extras.discover().items():      # add-on formats: off (weight 0) until the agent's recipe turns them on
        cap = m.CAPTION if isinstance(m.CAPTION, dict) else {}
        R[n] = {"weight": 0, "hooks": [{**m.HOOK, "test": False}],
                "caption": {"tiktok": [cap.get("tiktok") or "{kanji} = {meaning} #{level}"],
                            "instagram": [(cap.get("instagram") or "{kanji} means “{meaning}”.") + IG_END]},
                "hashtags": {"tiktok": TT, "instagram": IG}}
    R["_agent_dir"] = agent_dir or ""
    folder = os.path.join(agent_dir or "", "agent", "recipes")
    if not agent_dir or not os.path.isdir(folder):
        return R, ["no agent/recipes folder: using the built-in defaults"]
    for name in ["settings"] + all_formats():
        p = os.path.join(folder, name + ".json")
        if not os.path.exists(p): continue
        try:
            d = json.load(open(p, encoding="utf-8"))
        except Exception as ex:
            errs.append(f"{name}.json is not valid JSON ({ex}): using the default"); continue
        if name == "settings":
            cta = d.get("cta")
            if isinstance(cta, dict):
                good = {k: v for k, v in cta.items() if re.fullmatch(r"cta(_[2-5])?", k)
                        and _check_text(v, 110, f"settings.json cta.{k}", errs) and cta_ok(v)}
                if len(good) < len(cta): errs.append("settings.json: every cta line must contain 'I Love Kanji' and 'Google Play' or 'link in bio' (ids cta, cta_2 … cta_5)")
                if good: R["settings"]["cta"] = good
            continue
        r = R[name]
        if "weight" in d:
            if isinstance(d["weight"], (int, float)) and 0 <= d["weight"] <= 5: r["weight"] = d["weight"]
            else: errs.append(f"{name}.json weight: 0–5")
        if "hooks" in d:
            hs = [x for x in (_hook(h, name, i, errs) for i, h in enumerate(d["hooks"] if isinstance(d["hooks"], list) else [])) if x]
            ids = [h["id"] for h in hs]
            if len(set(ids)) < len(ids): errs.append(f"{name}.json: hook ids must be unique"); hs = []
            if [h for h in hs if not h["test"]] and len(hs) <= 6: r["hooks"] = hs
            elif d["hooks"]: errs.append(f"{name}.json hooks: need 1–6 valid hooks with at least one normal (non-test) hook – using the default")
        for key in ("caption", "hashtags"):
            if key in d:
                for plat in ("tiktok", "instagram"):
                    v = (d[key] or {}).get(plat)
                    if v is None: continue
                    if key == "caption":
                        t = _templates(v, f"{name}.json caption.{plat}", errs)
                        if t: r["caption"][plat] = t
                    else:
                        if isinstance(v, list) and 1 <= len(v) <= 8 and all(isinstance(x, str) and re.fullmatch(r"#\w+", x) for x in v): r["hashtags"][plat] = v
                        else: errs.append(f"{name}.json hashtags.{plat}: 1–8 tags like '#kanji'")
    if not any(R[f]["weight"] > 0 for f in all_formats()):
        errs.append("all weights are 0: using weight 1 for every format")
        for f in FORMATS: R[f]["weight"] = 1
    return R, errs


def pick_hook(R, fmt, day_index):
    """Normal hooks rotate day by day; a test hook (if any) is used every other day."""
    hs = R[fmt]["hooks"]; normal = [h for h in hs if not h.get("test")] or hs; tests = [h for h in hs if h.get("test")]
    if tests and day_index % 2 == 1: return tests[(day_index // 2) % len(tests)]
    return normal[(day_index // (2 if tests else 1)) % len(normal)]


# ------------------------------------------------------------------ skits for kanji_toons (agent/plan → "script", rules in formats_extra/kanji_toons/SCRIPT.md)
_ACTIONS = {"caption", "enter", "move", "exit", "jump", "shake", "spin", "fall", "grow", "face", "say", "emote", "merge",
            "glow", "dim", "voice", "native", "reveal", "wait", "look", "wave"}
_MOODS = {"neutral", "happy", "sad", "shock", "angry", "smug", "love", "sleepy", "cry", "cool"}
_FX = {"sweat", "sparkle", "anger", "hearts", "zzz", "question", "exclaim", "tears", "fire"}


def _script(sc, w, errs):
    """A checked skit {cast: {id: {glyph, label?, color?}}, steps: [...], bg?} or None (the reason goes to errs)."""
    if not isinstance(sc, dict): errs.append(f"{w}.script: must be an object"); return None
    if "problem" in sc or "solution" in sc:      # problem → solution in the real app (app_fix and the agent's app formats)
        return _app_script(sc, w, errs)
    if "messages" in sc:                         # kanji_texts: {"contact": "...", "messages": [{"from": "them"|"me", "text": "..."} | {"from": "them", "kanji": true}]}
        msgs, out = sc.get("messages"), []
        if not isinstance(msgs, list) or not 3 <= len(msgs) <= 14: errs.append(f"{w}.script.messages: 3–14 messages"); return None
        for i, m in enumerate(msgs):
            if not isinstance(m, dict) or m.get("from") not in ("me", "them"): errs.append(f"{w}.script.messages[{i}]: from 'me' or 'them'"); return None
            if m.get("kanji"): out.append({"from": m["from"], "kanji": True}); continue
            if not _check_text(m.get("text"), 60, f"{w}.script.messages[{i}].text", errs): return None
            out.append({"from": m["from"], "text": m["text"]})
        if not any(m.get("kanji") for m in out): errs.append(f"{w}.script.messages: one message must be the kanji ({{\"from\": \"them\", \"kanji\": true}})"); return None
        c = str(sc.get("contact", "Unknown"))
        if len(c) > 20 or misleading_free(c): errs.append(f"{w}.script.contact: max 20 characters"); return None
        return {"contact": c, "messages": out}
    cast = sc.get("cast")
    if not isinstance(cast, dict) or not 1 <= len(cast) <= 5: errs.append(f"{w}.script.cast: 1–5 characters"); return None
    out_cast = {}
    for cid, c in cast.items():
        c = c if isinstance(c, dict) else {"glyph": c}
        g = str(c.get("glyph", ""))
        if not re.fullmatch(r"[a-z][a-z0-9]{0,7}", str(cid)) or not (g in ("{K}", "{A}", "{B}") or 1 <= len(g) <= 2):
            errs.append(f"{w}.script.cast.{cid}: id like 'a', glyph = one kanji/kana or {{K}} {{A}} {{B}}"); return None
        lab = str(c.get("label", ""))
        if len(lab) > 16 or misleading_free(lab): errs.append(f"{w}.script.cast.{cid}.label: max 16 characters"); return None
        col = c.get("color")
        out_cast[cid] = {"glyph": g, "label": lab, **({"color": col} if isinstance(col, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", col) else {})}
    steps = sc.get("steps")
    if not isinstance(steps, list) or not 3 <= len(steps) <= 40: errs.append(f"{w}.script.steps: 3–40 steps"); return None
    out = []
    for i, st in enumerate(steps):
        ww = f"{w}.script.steps[{i}]"
        if not isinstance(st, dict) or st.get("do") not in _ACTIONS: errs.append(f"{ww}: unknown action {st.get('do') if isinstance(st, dict) else st}"); return None
        who = st.get("who")
        whos = who if isinstance(who, list) else [who] if who is not None else []
        if any(x not in out_cast for x in whos) or (st["do"] == "merge" and st.get("into") not in out_cast):
            errs.append(f"{ww}: 'who'/'into' must be in the cast"); return None
        if "text" in st:
            lim = 22 if st["do"] == "caption" else 90 if st["do"] == "voice" else 44
            if not _check_text(st["text"], lim, f"{ww}.text", errs): return None
        if st["do"] == "face" and st.get("mood") not in _MOODS: errs.append(f"{ww}.mood: one of {sorted(_MOODS)}"); return None
        if st["do"] == "emote" and st.get("fx") not in _FX: errs.append(f"{ww}.fx: one of {sorted(_FX)}"); return None
        keep = {k: st[k] for k in ("do", "who", "into", "text", "pos", "x", "from", "to", "mood", "fx", "at", "s", "with", "dir") if k in st}
        out.append(keep)
    bg = sc.get("bg")
    res = {"cast": out_cast, "steps": out}
    if isinstance(bg, list) and len(bg) == 2 and all(isinstance(x, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", x) for x in bg): res["bg"] = bg
    return res


APP_FEATURES = {"plan", "home", "study", "review", "flashcard", "quiz", "radicals", "drawing", "kana", "library", "progress"}


def _app_script(sc, w, errs):
    """{structure: A|B|C, feature, story?, problem, reason?, solution: [..], kanji?, ...} – beats {screen, say}.
    Extra keys (scene parameters, a new format's own fields) pass through unchanged."""
    st = str(sc.get("structure", "C")).upper()
    if st not in ("A", "B", "C"): errs.append(f"{w}.script.structure: A, B or C"); return None
    if sc.get("feature", "review") not in APP_FEATURES: errs.append(f"{w}.script.feature: one of {sorted(APP_FEATURES)}"); return None
    def beat(b, ww):
        if not isinstance(b, dict) or not isinstance(b.get("say"), str) or not b["say"].strip(): errs.append(f"{ww}: needs \"say\""); return None
        if not _check_text(b["say"], 140, f"{ww}.say", errs): return None
        scr = b.get("screen", "")
        if not isinstance(scr, str) or len(scr) > 80 or misleading_free(scr): errs.append(f"{ww}.screen: text, max 80 characters"); return None
        out_b = {"say": b["say"], "screen": scr}
        if isinstance(b.get("at"), str) and re.fullmatch(r"[a-z_0-9]{1,24}", b["at"]): out_b["at"] = b["at"]   # a clip moment
        return out_b
    out = {k: v for k, v in sc.items() if k not in ("story", "problem", "reason", "solution")}
    out["structure"] = st
    if not isinstance(sc.get("problem"), dict): errs.append(f"{w}.script.problem: needed"); return None
    for k in ("story", "problem", "reason"):
        if k in sc:
            b = beat(sc[k], f"{w}.script.{k}")
            if b is None: return None
            out[k] = b
    sol = sc.get("solution")
    if not isinstance(sol, list) or not 1 <= len(sol) <= 3: errs.append(f"{w}.script.solution: 1–3 beats"); return None
    out["solution"] = []
    for i, b in enumerate(sol):
        b = beat(b, f"{w}.script.solution[{i}]")
        if b is None: return None
        out["solution"].append(b)
    return out


# ------------------------------------------------------------------ the agent's daily plan (owner, 2026-11-29)
# agent/plan/<YYYY-MM-DD>.json – one new angle for EVERY video of that day (written by the agent the evening before):
#   {"videos": [ {"format": "<format>"?, "hook": {"id": "plan-<date>-<n>", "say": "...", "screen": [...]}?,
#                 "caption": {"tiktok": "...", "instagram": "..."}?, "hashtags": {"tiktok": [...], "instagram": [...]}?,
#                 "cta": "<closing line>"?, "kanji": "<one kanji>"?, "script": {<kanji_toons skit>}? }, ... up to 5 ]}
# Entry n is the n-th video in posting order (levels N5, N4, N3, N5, N4). Every field is optional and checked like the
# recipes; anything missing or invalid falls back to the recipes (the reason goes into the run log).
def load_plan(R, date):
    """Returns (entries, errors) for date (a datetime.date). entries = list of up to 5 dicts with only the valid fields."""
    folder = R.get("_agent_dir")
    if not folder: return [], []
    p = os.path.join(folder, "agent", "plan", f"{date}.json")
    if not os.path.exists(p): return [], [f"no daily plan agent/plan/{date}.json: using the recipes"]
    try:
        d = json.load(open(p, encoding="utf-8"))
    except Exception as ex:
        return [], [f"plan {date}.json is not valid JSON ({ex}): using the recipes"]
    vids = d.get("videos") if isinstance(d, dict) else None
    if not isinstance(vids, list): return [], [f"plan {date}.json: needs a 'videos' list"]
    errs, out = [], []
    fmts = all_formats()
    for n, v in enumerate(vids[:5]):
        w, e = f"plan {date}.json videos[{n}]", {}
        if not isinstance(v, dict): errs.append(f"{w}: must be an object"); out.append(e); continue
        if "format" in v:
            if v["format"] in fmts: e["format"] = v["format"]
            else: errs.append(f"{w}.format: unknown format '{v['format']}'")
        fmt = e.get("format") or "plan"
        if "hook" in v:
            h = _hook(v["hook"], fmt, n, errs)
            if h: e["hook"] = dict(h, test=False)
        if "caption" in v:
            c = {}
            for plat in ("tiktok", "instagram"):
                t = (v["caption"] or {}).get(plat) if isinstance(v["caption"], dict) else None
                if t is None: continue
                ok = _templates([t], f"{w}.caption.{plat}", errs)
                if ok: c[plat] = ok[0] + (IG_END if plat == "instagram" and "I Love Kanji" not in ok[0] else "")
            if c: e["caption"] = c
        if "hashtags" in v and isinstance(v["hashtags"], dict):
            hs = {}
            for plat in ("tiktok", "instagram"):
                x = v["hashtags"].get(plat)
                if x is None: continue
                if isinstance(x, list) and 1 <= len(x) <= 8 and all(isinstance(y, str) and re.fullmatch(r"#\w+", y) for y in x): hs[plat] = x
                else: errs.append(f"{w}.hashtags.{plat}: 1–8 tags like '#kanji'")
            if hs: e["hashtags"] = hs
        if "kanji" in v:
            if isinstance(v["kanji"], str) and len(v["kanji"]) == 1: e["kanji"] = v["kanji"]
            else: errs.append(f"{w}.kanji: one kanji")
        if "script" in v:
            sc = _script(v["script"], w, errs)
            if sc: e["script"] = sc
        if "track" in v:          # a song from the music folder (owner's songs in brand/maker/v2/music/), exact file name
            if isinstance(v["track"], str) and "/" not in v["track"] and len(v["track"]) <= 120: e["track"] = v["track"]
            else: errs.append(f"{w}.track: a file name from the music folder")
        if "cta" in v:
            if _check_text(v["cta"], 110, f"{w}.cta", errs) and cta_ok(v["cta"]): e["cta_text"] = v["cta"]
            elif isinstance(v["cta"], str) and not cta_ok(v["cta"]): errs.append(f"{w}.cta: must contain 'I Love Kanji' and 'Google Play' or 'link in bio'")
        out.append(e)
    return out, errs
