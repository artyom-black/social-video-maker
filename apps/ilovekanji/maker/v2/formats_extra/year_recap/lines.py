"""year_recap: the "I feel like I haven't done much this year" month-by-month camera-roll recap (Dec 2026 trend),
turned into a learner's year: 12 polaroids flick past (January: new textbook … December: still on 一), then the
reason, then the fix in the REAL app (footage recorded from the app itself) and the outro.

Structures (owner, 2026-12-06): A story → problem → reason → solution · B problem → solution · C problem → reason → solution.
The montage plays under the story/problem beats (the first beat is on screen from frame 1). Voice C narrates; a story
line may be a character ("[sofia] ..."). The voice never describes the screen. The plan's script may add
"months": [["JAN", "glyph", "caption"], ...] (12 entries, captions ≤ 18 characters)."""
NAME = "year_recap"

HOOK = {"id": NAME + "#1", "say": "I swear I studied kanji all year.",
        "screen": [{"text": "MY KANJI YEAR", "at": ""}]}
CAPTION = {"tiktok": "my 2026 kanji recap 😭 #learnjapanese",
           "instagram": "My kanji year, month by month 😭\n\nBe honest – which month are you?\n\nFollow for more · 7-day free trial, link in bio"}

FEATURES = ["plan", "review", "flashcard", "quiz", "radicals", "drawing", "kana", "library", "progress", "home", "study"]
DEFAULT_KANJI = {"radicals": "休", "drawing": "休", "library": "休", "flashcard": "山", "quiz": "水"}

MONTHS = [["JAN", "本", "new year, new me"], ["FEB", "山", "300 flashcards"], ["MAR", "?", "forgot 280"],
          ["APR", "一", "starting over"], ["MAY", "火", "3-day streak!"], ["JUN", "忙", "too busy"],
          ["JUL", "一", "starting over"], ["AUG", "力", "so motivated"], ["SEP", "?", "forgot again"],
          ["OCT", "一", "starting over"], ["NOV", "寝", "tomorrow…"], ["DEC", "一", "still on 一"]]

DEFAULTS = {
    "review": {"structure": "A", "feature": "review",
               "story": {"screen": "MY KANJI YEAR / *2026*", "say": "[sofia] I swear I studied kanji all year."},
               "problem": {"screen": "12 MONTHS. / STILL ON *一*.", "say": "And every month it was gone again."},
               "reason": {"screen": "YOU KEPT / *STARTING OVER*", "say": "Nothing told you when to review, so it all slipped away."},
               "solution": [{"screen": "IT COMES BACK / *RIGHT BEFORE* YOU FORGET", "say": "I Love Kanji brings each kanji back right before you'd forget it.", "at": "card"},
                            {"screen": "SO NEXT YEAR *STICKS*", "say": "Five minutes a day. Next year, they stay.", "at": "yes"}]},
    "plan": {"structure": "C", "feature": "plan",
             "problem": {"screen": "MY KANJI YEAR / *2026*", "say": "Another year of starting Japanese, and never really starting?"},
             "reason": {"screen": "NO PLAN = / *NO PROGRESS*", "say": "You never knew what to learn next."},
             "solution": [{"screen": "4 QUICK QUESTIONS", "say": "Answer four quick questions."},
                          {"screen": "ALL OF N5 IN / *ABOUT 16 DAYS*", "say": "You get your plan, and the day you'll finish N5.", "at": "plan_ready"},
                          {"screen": "DAY 1 STARTS *TODAY*", "say": "Then it tells you what to do today.", "at": "home"}]},
}


def eligible(kanji, C):
    return True


def script(v):
    s = v.get("script")
    if isinstance(s, dict) and s.get("solution") and (s.get("problem") or s.get("story")):
        return s
    feat = (s or {}).get("feature") if isinstance(s, dict) else None
    keys = sorted(DEFAULTS)
    return DEFAULTS[feat] if feat in DEFAULTS else DEFAULTS[keys[v.get("seed", 0) % len(keys)]]


def beats(v):
    s = script(v)
    st = str(s.get("structure", "A")).upper()
    order = {"A": ["story", "problem", "reason"], "B": ["problem"], "C": ["problem", "reason"]}.get(st, ["story", "problem", "reason"])
    out = [(k, s[k]) for k in order if isinstance(s.get(k), dict) and s[k].get("say")]
    out += [("solution", x) for x in s.get("solution", []) if isinstance(x, dict) and x.get("say")]
    return out


def _plain(t):
    import re
    return re.sub(r"^\s*\[[a-z]+\]\s*", "", t or "").strip()


def caption(v, plat):
    s = script(v)
    first = _plain((s.get("story") or {}).get("say", "")) or _plain((s.get("problem") or {}).get("say", ""))
    why = _plain((s.get("reason") or {}).get("say", ""))
    fix = " ".join(_plain(x.get("say", "")) for x in s.get("solution", []) if isinstance(x, dict) and x.get("say"))
    if plat == "tiktok":
        return f"{first} 😭 my kanji year, month by month"
    return "\n\n".join(x for x in (f"{first} 😭", "Which month are you? 👇", why, fix, "Follow for more · 7-day free trial, link in bio") if x)


def lines(v, C, hook_say):
    out = {f"{NAME}_{i}": x["say"] for i, (k, x) in enumerate(beats(v), 1)}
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
    s = script(v)
    m = s.get("months")
    if not (isinstance(m, list) and len(m) == 12 and all(isinstance(x, list) and len(x) == 3 for x in m)):
        m = MONTHS
    return {"beats": [{"kind": k, "screen": x.get("screen", ""), "at": x.get("at", ""), "id": f"{NAME}_{i}"} for i, (k, x) in enumerate(beats(v), 1)],
            "structure": str(s.get("structure", "A")).upper(), "feature": s.get("feature", "review"),
            "months": [[str(a)[:3].upper(), str(b)[:2], str(c)[:20]] for a, b, c in m]}
