"""hook_story: ANIMATION first, the app as the PAYOFF (owner, 2026-12-13).

The first ~80% is an animated open loop: frame 1 makes the viewer ask a question in their head (see
agent/research/hook-science.md in the agent repo), a character reacts, the loop closes; the problem and reason follow in a
few words while the scene keeps living. The last ~20% is the payoff: the real app (recorded by app_rec) answers the
question, landing on the music drop. Then the outro.

Script = the app script shape (story/problem/reason/solution, feature, at) plus "scene":
  countdown    "read it before it's gone" – ring timer 3-2-1, the kanji shatters, the answer pops     (any kanji)
  stroke_fail  "will he write it right?" – brushed stroke by stroke, one comes out of order: ✕          (3+ strokes)
  forget       "50 kanji on Monday – how many on Friday?" – a wall of kanji crumbles day by day
  assemble     "2 pieces, 1 kanji – guess?" – the parts orbit, then snap into the kanji                (kanji with parts)
The FIRST beat (story, or problem when there is no story) is the hook: its "screen" is the question on frame 1 and its
"say" is the first thing voice C says. A scene that can't show the video's kanji falls back to countdown."""
import re

NAME = "hook_story"
SCENES = ["countdown", "stroke_fail", "forget", "assemble"]
HOOK = {"id": NAME + "#1", "say": "Can you read this before it's gone?",
        "screen": [{"text": "READ IT BEFORE", "at": ""}, {"text": "IT'S *GONE*", "at": ""}]}
CAPTION = {"tiktok": "can you read it in 3 seconds? 👀", "instagram": "Can you read it before it's gone? 👀\n\n7-day free trial · link in bio"}
FEATURES = ["plan", "review", "flashcard", "quiz", "radicals", "drawing", "kana", "library", "progress", "home", "study"]
DEFAULT_KANJI = {"radicals": "休", "drawing": "休", "library": "休", "flashcard": "山", "quiz": "水"}

DEFAULTS = {
    "countdown": {"scene": "countdown", "structure": "A", "feature": "review",
                  "story": {"screen": "READ IT BEFORE / IT'S *GONE*", "say": "Can you read this before it's gone?"},
                  "problem": {"screen": "STUDIED IT. / *STILL* BLANK?", "say": "Most people can't. Even after studying it."},
                  "reason": {"screen": "YOU SAW IT / *ONCE*", "say": "You saw it once. Never again."},
                  "solution": [{"screen": "IT COMES BACK / *RIGHT BEFORE* YOU FORGET", "say": "I Love Kanji brings it back before you forget."}]},
    "stroke_fail": {"scene": "stroke_fail", "structure": "A", "feature": "drawing",
                    "story": {"screen": "WILL HE WRITE IT / *RIGHT*?", "say": "Watch the strokes. Will he get it right?"},
                    "problem": {"screen": "CAN READ IT. / CAN'T *WRITE* IT", "say": "Reading is easy. Writing is where you slip."},
                    "reason": {"screen": "WATCHING ≠ / *WRITING*", "say": "Because you only ever watched it."},
                    "solution": [{"screen": "WRITE IT YOURSELF / *EVERY STROKE CHECKED*", "say": "Here you write it, and every stroke is checked."}]},
    "forget": {"scene": "forget", "structure": "A", "feature": "review",
               "story": {"screen": "50 KANJI ON MONDAY. / HOW MANY ON *FRIDAY*?", "say": "Fifty kanji on Monday. How many are left by Friday?"},
               "problem": {"screen": "MOST OF THEM? / *GONE*", "say": "Most of them? Gone."},
               "reason": {"screen": "NO REVIEW = / *NO MEMORY*", "say": "Without review, memory fades fast."},
               "solution": [{"screen": "5 MINUTES A DAY. / *THEY STAY.*", "say": "I Love Kanji brings them back on time."}]},
    "assemble": {"scene": "assemble", "structure": "A", "feature": "radicals",
                 "story": {"screen": "2 PIECES. 1 KANJI. / *GUESS IT?*", "say": "Two pieces, one kanji. Can you guess it?"},
                 "problem": {"screen": "KANJI = / *RANDOM LINES?*", "say": "Kanji look like random lines?"},
                 "reason": {"screen": "THEY'RE BUILT / FROM *PIECES*", "say": "Most are built from smaller pieces."},
                 "solution": [{"screen": "BUILD THEM FROM / *REAL RADICALS*", "say": "Here you build each one from real radicals."}]},
}


def eligible(kanji, C):
    return True


def script(v):
    s = v.get("script")
    if isinstance(s, dict) and s.get("problem") and s.get("solution"):
        out = dict(s)
        if out.get("scene") not in SCENES: out["scene"] = "countdown"
        return out
    want = (s or {}).get("scene") if isinstance(s, dict) else None
    keys = sorted(DEFAULTS)
    return DEFAULTS[want] if want in DEFAULTS else DEFAULTS[keys[v.get("seed", 0) % len(keys)]]


def beats(v):
    s = script(v)
    st = str(s.get("structure", "A")).upper()
    order = {"A": ["story", "problem", "reason"], "B": ["problem"], "C": ["problem", "reason"]}.get(st, ["story", "problem", "reason"])
    out = [(k, s[k]) for k in order if isinstance(s.get(k), dict) and s[k].get("say")]
    out += [("solution", x) for x in s.get("solution", [])[:2] if isinstance(x, dict) and x.get("say")]
    return out


def _plain(t):
    return re.sub(r"^\s*\[[a-z]+\]\s*", "", t or "").strip()


def caption(v, plat):
    s = script(v)
    b = beats(v)
    hook = _plain(b[0][1]["say"]) if b else HOOK["say"]
    if plat == "tiktok":
        return f"{hook} 👀"
    rest = [_plain(x["say"]) for k, x in b[1:] if k != "solution"]
    fix = " ".join(_plain(x["say"]) for k, x in b if k == "solution")
    return "\n\n".join(x for x in (f"{hook} 👀", " ".join(rest), fix, "Follow for more · 7-day free trial, link in bio") if x)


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
    return {"scene": s.get("scene", "countdown"), "structure": str(s.get("structure", "A")).upper(), "feature": s.get("feature", "review"),
            "beats": [{"kind": k, "screen": x.get("screen", ""), "at": x.get("at", ""), "id": f"{NAME}_{i}"} for i, (k, x) in enumerate(beats(v), 1)]}
