"""app_fix: a learner's PROBLEM first, then the fix shown in the REAL app (footage recorded from the app itself).

Structures (owner, 2026-12-06):
  A  story → problem → reason → solution in the app → CTA
  B  problem → solution in the app → CTA            (short, fast)
  C  problem → reason → solution in the app → CTA
The problem (or the story) is the hook: on screen from frame 1. Voice C is the narrator; a story line can be a
character ("[sofia] ...", see maker/narrate.py CAST). The voice never describes the screen or explains the video.

The agent writes the whole thing in the daily plan as "script" (see README.md); without one a built-in script per
app feature is used. Features (= which real app scene is recorded): plan, review, flashcard, quiz, radicals, drawing,
kana, library, progress, home, study."""
NAME = "app_fix"

HOOK = {"id": NAME + "#1", "say": "You learn kanji, and a week later they're gone?",
        "screen": [{"text": "LEARNED IT MONDAY.", "at": ""}, {"text": "*GONE* BY FRIDAY?", "at": "week"}]}
CAPTION = {"tiktok": "the reason you keep forgetting kanji 😩 #{level} #learnjapanese",
           "instagram": "Forgetting kanji a week after you learn them? 😩\n\nIt's not you – it's when you review.\n\nI Love Kanji · 7-day free trial, link in bio"}

FEATURES = ["plan", "review", "flashcard", "quiz", "radicals", "drawing", "kana", "library", "progress", "home", "study"]
# The kanji each feature shows when the script does not pick one (must be in the app; radicals/drawing: built from parts).
DEFAULT_KANJI = {"radicals": "休", "drawing": "休", "library": "休", "flashcard": "山", "quiz": "水"}

# Built-in scripts (used when the plan has none). Every one follows the voice rules: no describing the screen,
# no explaining the format, short lines a real person would say.
DEFAULTS = {
    "review": {"structure": "C", "feature": "review",
               "problem": {"screen": "LEARNED IT / MONDAY. / *GONE* BY FRIDAY?", "say": "You learn kanji, and a week later they're gone?"},
               "reason": {"screen": "YOU REVIEW / *TOO LATE*", "say": "That's not your memory. You just review them too late."},
               "solution": [{"screen": "IT BRINGS EACH KANJI BACK / *RIGHT BEFORE* YOU FORGET", "say": "I Love Kanji brings every kanji back right before you'd forget it."},
                            {"screen": "", "say": "Five minutes a day, and they actually stay."}]},
    "plan": {"structure": "B", "feature": "plan",
             "problem": {"screen": "NO IDEA / WHERE TO / *START?*", "say": "No idea where to start with kanji?"},
             "solution": [{"screen": "4 QUICK QUESTIONS", "say": "Answer four quick questions."},
                          {"screen": "ALL OF N5 IN / *ABOUT 16 DAYS*", "say": "It builds your plan, and tells you when you'll finish N5.", "at": "plan_ready"},
                          {"screen": "DAY 1: / *5 NEW KANJI*", "say": "Then it just tells you what to do today.", "at": "home"}]},
    "radicals": {"structure": "A", "feature": "radicals",
                 "story": {"screen": "", "say": "[sofia] Every kanji looks like random lines to me."},
                 "problem": {"screen": "KANJI = / *RANDOM* / LINES?", "say": "Same. Until I saw they're built from pieces."},
                 "reason": {"screen": "人 + 木 = *休*", "say": "A person leaning on a tree. That's rest."},
                 "solution": [{"screen": "BUILD EVERY KANJI / FROM *REAL RADICALS*", "say": "In I Love Kanji you build them from real radicals, so every new one is just parts you know."}]},
    "drawing": {"structure": "C", "feature": "drawing",
                "problem": {"screen": "CAN READ IT. / CAN'T / *WRITE* IT?", "say": "You can read it, but you can't write it?"},
                "reason": {"screen": "WATCHING ≠ / *WRITING*", "say": "Because you only ever watched it."},
                "solution": [{"screen": "WRITE IT WITH YOUR FINGER / *EVERY STROKE CHECKED*", "say": "Here you write it yourself, and every stroke gets checked."}]},
    "kana": {"structure": "B", "feature": "kana",
             "problem": {"screen": "CAN'T READ / *HIRAGANA* / YET?", "say": "Can't read hiragana yet?"},
             "solution": [{"screen": "HEAR IT.", "say": "Hear it.", "at": "sound"},
                          {"screen": "TRACE IT.", "say": "Trace it.", "at": "trace"},
                          {"screen": "WRITE IT / *FROM MEMORY*", "say": "Then write it from memory. That's how it sticks.", "at": "memory"}]},
    "flashcard": {"structure": "C", "feature": "flashcard",
                  "problem": {"screen": "FLASHCARDS / *NOT* / WORKING?", "say": "Flashcards not working for you?"},
                  "reason": {"screen": "YOU GUESS / FROM THE / *ENGLISH*", "say": "Most decks let you guess from the English."},
                  "solution": [{"screen": "KANJI ONLY. RECALL, / THEN *FLIP*", "say": "Here it's just the kanji. You recall it, then flip and hear the real word."}]},
    "quiz": {"structure": "B", "feature": "quiz",
             "problem": {"screen": "KNOW IT… / CAN'T / *SAY* IT?", "say": "You know what it means, but not how to say it?"},
             "solution": [{"screen": "PICK THE READING / *HEAR THE WORD*", "say": "Pick the reading, then hear a native speaker say the word."}]},
}


def eligible(kanji, C):
    return True


def script(v):
    s = v.get("script")
    if isinstance(s, dict) and s.get("problem") and s.get("solution"):
        return s
    feat = (s or {}).get("feature") if isinstance(s, dict) else None
    keys = sorted(DEFAULTS)
    return DEFAULTS[feat] if feat in DEFAULTS else DEFAULTS[keys[v.get("seed", 0) % len(keys)]]


def beats(v):
    """[(kind, {"screen", "say"})] in the order of the script's structure."""
    s = script(v)
    st = str(s.get("structure", "C")).upper()
    order = {"A": ["story", "problem", "reason"], "B": ["problem"], "C": ["problem", "reason"]}.get(st, ["problem", "reason"])
    out = [(k, s[k]) for k in order if isinstance(s.get(k), dict) and s[k].get("say")]
    out += [("solution", x) for x in s.get("solution", []) if isinstance(x, dict) and x.get("say")]
    return out


def _plain(t):
    """Spoken line without the [name] voice tag."""
    import re
    return re.sub(r"^\s*\[[a-z]+\]\s*", "", t or "").strip()


def caption(v, plat):
    """This video's own caption, written from its script (so no two videos with different scripts share one).
    Only the message: posts.py adds the hashtags."""
    s = script(v)
    st = str(s.get("structure", "C")).upper()
    first = _plain((s.get("story") or {}).get("say", "")) if st == "A" else ""
    prob = _plain((s.get("problem") or {}).get("say", ""))
    why = _plain((s.get("reason") or {}).get("say", "")) if st in ("A", "C") else ""
    fix = " ".join(_plain(x.get("say", "")) for x in s.get("solution", []) if isinstance(x, dict) and x.get("say"))
    hook = first or prob
    if plat == "tiktok":
        return f"{hook} 👀"
    return "\n\n".join(x for x in (f"{hook} 😩", prob if first else "", why, fix, "Follow for more · 7-day free trial, link in bio") if x)


def lines(v, C, hook_say):
    b = beats(v)
    out = {}
    for i, (kind, x) in enumerate(b, 1):
        out[f"{NAME}_{i}"] = x["say"]
    # the plan's hook voice line (if any) replaces the first line only when the script has none of its own
    if not isinstance(v.get("script"), dict) and hook_say and hook_say != HOOK["say"]:
        out[f"{NAME}_1"] = hook_say
    return out


def clips(v, C):
    s = script(v)
    feat = s.get("feature", "review")
    if feat not in FEATURES: feat = "review"
    spec = {"scene": feat}
    k = s.get("kanji") or DEFAULT_KANJI.get(feat)
    if k: spec["kanji"] = k
    for key in ("level", "goal", "days", "kana", "age", "known"):
        if s.get(key) not in (None, ""): spec[key] = s[key]
    return {"app": spec}


def data(v, C):
    b = beats(v)
    return {"beats": [{"kind": k, "screen": x.get("screen", ""), "at": x.get("at", ""), "id": f"{NAME}_{i}"} for i, (k, x) in enumerate(b, 1)],
            "structure": str(script(v).get("structure", "C")).upper(), "feature": script(v).get("feature", "review")}
