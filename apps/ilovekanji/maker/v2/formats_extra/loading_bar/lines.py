"""loading_bar: the "0 to 100 percent loading" transformation trend (Virlo, Dec 2026) + the stacked desktop
error-popup meme. A learner's Japanese is a progress bar that crawls, glitches and gets stuck (the problem), error
windows pile up (the reason), then the fix in the REAL app (footage recorded from the app itself) fills it to 100 %.

Structures (owner, 2026-12-06): A story → problem → reason → solution · B problem → solution · C problem → reason → solution.
The first beat is on screen from frame 1. Voice C narrates; a story line may be a character ("[jake] ..."). The voice
never describes the screen. The plan's script may add "label" (the loading bar's title, ≤ 20 characters, e.g.
"JAPANESE.EXE") and "stuck" (the % where it gets stuck, 0–40)."""
NAME = "loading_bar"

HOOK = {"id": NAME + "#1", "say": "Been learning Japanese for a year, and it still feels like zero?",
        "screen": [{"text": "JAPANESE: 3%", "at": ""}]}
CAPTION = {"tiktok": "my japanese has been loading since 2024 💀 #learnjapanese",
           "instagram": "Japanese: loading… 3% 💀\n\nWhat % are you at? Be honest 👇\n\nFollow for more · 7-day free trial, link in bio"}

FEATURES = ["plan", "review", "flashcard", "quiz", "radicals", "drawing", "kana", "library", "progress", "home", "study"]
DEFAULT_KANJI = {"radicals": "休", "drawing": "休", "library": "休", "flashcard": "山", "quiz": "水"}

DEFAULTS = {
    "plan": {"structure": "C", "feature": "plan", "label": "JAPANESE.EXE", "stuck": 3,
             "problem": {"screen": "LEARNING / JAPANESE… / *STUCK AT 3%*", "say": "Been learning Japanese for a year, and it still feels like zero?"},
             "reason": {"screen": "ERROR: / *NO PLAN* / FOUND", "say": "You keep jumping between apps, and nothing tells you what's next."},
             "solution": [{"screen": "4 QUICK QUESTIONS", "say": "Answer four quick questions."},
                          {"screen": "ALL OF N5 IN *ABOUT 16 DAYS*", "say": "Now you know exactly when you'll finish N5.", "at": "plan_ready"},
                          {"screen": "DAY 1: *TODAY*", "say": "And what to do today.", "at": "home"}]},
    "drawing": {"structure": "C", "feature": "drawing", "label": "WRITING.EXE", "stuck": 12,
                "problem": {"screen": "WRITING / KANJI… / *STUCK AT 12%*", "say": "You can read kanji, but writing them? Nothing."},
                "reason": {"screen": "ERROR: / YOU ONLY / *WATCHED*", "say": "Because you only ever watched someone else write them."},
                "solution": [{"screen": "WRITE IT. *EVERY STROKE CHECKED*", "say": "Here you write it yourself, and every stroke gets checked.", "at": "trace"},
                             {"screen": "*100%* YOURS", "say": "Now it's yours.", "at": "drawn"}]},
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
    st = str(s.get("structure", "C")).upper()
    order = {"A": ["story", "problem", "reason"], "B": ["problem"], "C": ["problem", "reason"]}.get(st, ["problem", "reason"])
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
        return f"{first} 💀 what % are you at?"
    return "\n\n".join(x for x in (f"{first} 💀", "What % are you at? 👇", why, fix, "Follow for more · 7-day free trial, link in bio") if x)


def lines(v, C, hook_say):
    out = {f"{NAME}_{i}": x["say"] for i, (k, x) in enumerate(beats(v), 1)}
    if not isinstance(v.get("script"), dict) and hook_say and hook_say != HOOK["say"]:
        out[f"{NAME}_1"] = hook_say
    return out


def clips(v, C):
    s = script(v)
    feat = s.get("feature", "plan")
    if feat not in FEATURES: feat = "plan"
    spec = {"scene": feat}
    k = s.get("kanji") or DEFAULT_KANJI.get(feat)
    if k: spec["kanji"] = k
    for key in ("level", "goal", "days", "kana", "age", "known"):
        if s.get(key) not in (None, ""): spec[key] = s[key]
    return {"app": spec}


def data(v, C):
    s = script(v)
    try: stuck = max(0, min(40, int(s.get("stuck", 3))))
    except (TypeError, ValueError): stuck = 3
    return {"beats": [{"kind": k, "screen": x.get("screen", ""), "at": x.get("at", ""), "id": f"{NAME}_{i}"} for i, (k, x) in enumerate(beats(v), 1)],
            "structure": str(s.get("structure", "C")).upper(), "feature": s.get("feature", "plan"),
            "label": str(s.get("label") or "JAPANESE.EXE")[:20].upper(), "stuck": stuck}
