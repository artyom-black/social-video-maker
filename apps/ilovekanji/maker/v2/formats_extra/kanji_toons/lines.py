"""kanji_toons: every kanji is a cartoon character (face, arms, legs, moods). Short comedy skits, almost no talking:
the parts of a kanji meet, argue, fall in love, fight ... and merge into the kanji. The agent can write its own skit for
any video in the daily plan ("script", see SCRIPT.md); without one, one of the built-in skits below is used.

Placeholders in hooks, captions and scripts: {K} the kanji · {A} {B} its two parts · {M} its meaning · {AM} {BM} the parts'
meanings · {W} {WR} {WM} its example word, reading, meaning · {L} its level."""
import random, re

NAME = "kanji_toons"
HOOK = {"id": NAME + "#1", "say": "What happens when these two meet?",
        "screen": [{"text": "{AM} + {BM} = ?", "at": ""}]}
CAPTION = {"tiktok": "{AM} + {BM} = {K} ({M}) 😭 Follow for tomorrow's episode #{level}",
           "instagram": "{AM} + {BM} = {K} (“{M}”) 😭\n\n{word} ({word_reading}) = {word_meaning}\n\nWhich kanji should meet next? 👇"}

ACTIONS = {"caption", "enter", "move", "exit", "jump", "shake", "spin", "fall", "grow", "face", "say", "emote", "merge",
           "glow", "dim", "voice", "native", "reveal", "wait", "look", "bg"}
MOODS = {"neutral", "happy", "sad", "shock", "angry", "smug", "love", "sleepy", "cry", "cool"}
FX = {"sweat", "sparkle", "anger", "hearts", "zzz", "question", "exclaim", "tears", "fire"}


def _parts(k, C):
    if k not in C.db()["parts"]: return []
    return C.parts(k)


def _clean(w):
    w = re.sub(r"[^A-Za-z' -]", "", str(w or "")).strip()
    return w


def eligible(k, C):
    ps = _parts(k, C)
    if len(ps) != 2: return False
    ms = [_clean(p["meaning"]) for p in ps]
    m = C.short_meaning(C.E(k))
    return all(2 <= len(x) <= 11 for x in ms) and ms[0].lower() != ms[1].lower() and len(m) <= 13 \
        and all(len(p["glyph"]) == 1 for p in ps)


def vars_of(v, C):
    k = v["kanji"]; e = C.E(k); w = C.word_of(e); ps = _parts(k, C)
    a = ps[0] if ps else {"glyph": k, "meaning": ""}; b = ps[1] if len(ps) > 1 else {"glyph": k, "meaning": ""}
    return {"K": k, "A": a["glyph"], "B": b["glyph"], "M": C.short_meaning(e).lower(), "AM": _clean(a["meaning"]).lower(),
            "BM": _clean(b["meaning"]).lower(), "W": w["jp"], "WR": w["reading"], "WM": w["meaning"], "L": v["level"]}


def fill(s, V):
    return re.sub(r"\{(K|A|B|M|AM|BM|W|WR|WM|L)\}", lambda m: str(V[m.group(1)]), str(s))


# ------------------------------------------------------------------ built-in skits (the agent writes new ones every day)
def _default(v):
    cast = {"a": {"glyph": "{A}", "label": "{AM}"}, "b": {"glyph": "{B}", "label": "{BM}"}, "k": {"glyph": "{K}", "label": "{M}"}}
    skits = [
        [  # meet-cute
            {"do": "enter", "who": "a", "x": 300, "from": "stage"}, {"do": "enter", "who": "b", "x": 780, "from": "stage", "with": True},
            {"do": "voice", "text": "@hook", "with": True}, {"do": "look", "who": "a", "at": "b", "with": True},
            {"do": "face", "who": "a", "mood": "love", "with": True}, {"do": "emote", "who": "a", "fx": "hearts", "with": True},
            {"do": "say", "who": "a", "text": "Hey {BM}... you look cute today"},
            {"do": "face", "who": "b", "mood": "shock"}, {"do": "emote", "who": "b", "fx": "exclaim", "with": True},
            {"do": "say", "who": "b", "text": "W-what?!"},
            {"do": "move", "who": "a", "x": 560},
            {"do": "merge", "who": ["a", "b"], "into": "k"},
            {"do": "caption", "text": "= {M}", "pos": "top", "with": True},
            {"do": "face", "who": "k", "mood": "happy", "with": True}, {"do": "emote", "who": "k", "fx": "sparkle", "with": True},
            {"do": "native"}, {"do": "reveal", "who": "k", "with": True},
            {"do": "say", "who": "k", "text": "Tag someone who needs to see this"}],
        [  # fight
            {"do": "enter", "who": "a", "x": 300, "from": "stage"}, {"do": "enter", "who": "b", "x": 780, "from": "stage", "with": True},
            {"do": "voice", "text": "@hook", "with": True}, {"do": "face", "who": "a", "mood": "angry", "with": True},
            {"do": "face", "who": "b", "mood": "angry", "with": True},
            {"do": "say", "who": "a", "text": "This kanji is MINE"}, {"do": "emote", "who": "a", "fx": "anger", "with": True},
            {"do": "say", "who": "b", "text": "No. MINE."}, {"do": "shake", "who": "b", "with": True},
            {"do": "jump", "who": "a"}, {"do": "jump", "who": "b", "with": True},
            {"do": "merge", "who": ["a", "b"], "into": "k"},
            {"do": "caption", "text": "= {M}", "pos": "top", "with": True},
            {"do": "face", "who": "k", "mood": "smug", "with": True}, {"do": "emote", "who": "k", "fx": "sparkle", "with": True},
            {"do": "native"}, {"do": "reveal", "who": "k", "with": True},
            {"do": "say", "who": "k", "text": "Problem solved."}],
        [  # lonely
            {"do": "enter", "who": "a", "x": 360, "from": "stage"}, {"do": "voice", "text": "@hook", "with": True},
            {"do": "face", "who": "a", "mood": "sad", "with": True}, {"do": "emote", "who": "a", "fx": "tears", "with": True},
            {"do": "say", "who": "a", "text": "Nobody wants a {AM}..."},
            {"do": "enter", "who": "b", "x": 780, "from": "right"},
            {"do": "say", "who": "b", "text": "I do."}, {"do": "face", "who": "a", "mood": "shock", "with": True},
            {"do": "face", "who": "a", "mood": "love"}, {"do": "emote", "who": "a", "fx": "hearts", "with": True}, {"do": "jump", "who": "a", "with": True},
            {"do": "merge", "who": ["a", "b"], "into": "k"},
            {"do": "caption", "text": "= {M}", "pos": "top", "with": True},
            {"do": "face", "who": "k", "mood": "happy", "with": True}, {"do": "emote", "who": "k", "fx": "sparkle", "with": True},
            {"do": "native"}, {"do": "reveal", "who": "k", "with": True},
            {"do": "say", "who": "k", "text": "Follow for part 2"}],
    ]
    return {"cast": cast, "steps": skits[v.get("seed", 0) % len(skits)]}


def script_of(v, C):
    s = v.get("script")
    if not isinstance(s, dict) or not s.get("steps"): s = _default(v)
    return s


def lines(v, C, hook_say):
    V = vars_of(v, C); s = script_of(v, C)
    out = {NAME + "_1": fill(hook_say, V)}
    n = 1
    for st in s["steps"]:
        if st.get("do") == "voice" and st.get("text") != "@hook":
            n += 1; out[f"{NAME}_{n}"] = fill(st["text"], V)
    return out


def data(v, C):
    """Everything format.js needs: the skit with placeholders filled in, and which voice line each voice step plays."""
    V = vars_of(v, C); s = script_of(v, C)
    pal = ["#ffd23f", "#7bdff2", "#ff8fab", "#b8f2a0", "#c3a6ff", "#ffb86b", "#9ad0ff"]
    rng = random.Random(v["kanji"] + str(v.get("seed", 0)))
    cast = {}
    for i, (cid, c) in enumerate((s.get("cast") or {}).items()):
        c = c if isinstance(c, dict) else {"glyph": c}
        cast[cid] = {"glyph": fill(c.get("glyph", "{K}"), V), "label": fill(c.get("label", ""), V).upper(),
                     "color": c.get("color") or pal[(i + rng.randrange(7)) % len(pal)]}
    steps, n = [], 1
    for st in s["steps"]:
        st = dict(st)
        for key in ("text",):
            if key in st and st[key] != "@hook": st[key] = fill(st[key], V)
        if st.get("do") == "voice":
            if st.get("text") == "@hook": st["id"] = NAME + "_1"
            else: n += 1; st["id"] = f"{NAME}_{n}"
        steps.append(st)
    bgs = [["#ff5f6d", "#ffc371"], ["#4568dc", "#b06ab3"], ["#11998e", "#38ef7d"], ["#fc5c7d", "#6a82fb"], ["#f7971e", "#ffd200"], ["#2b5876", "#4e4376"]]
    return {"vars": V, "cast": cast, "steps": steps, "bg": s.get("bg") or bgs[rng.randrange(len(bgs))]}
