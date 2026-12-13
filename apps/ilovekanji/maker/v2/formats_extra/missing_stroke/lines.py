"""missing_stroke: the kanji with one stroke left out; 3 seconds to spot it; the missing stroke is drawn in red."""

NAME = "missing_stroke"
HOOK = {"id": NAME + "#1", "say": "One stroke is missing. Can you spot it?",
        "screen": [{"text": "ONE STROKE", "at": ""}, {"text": "IS *MISSING*", "at": "missing"}]}
CAPTION = {"tiktok": "One stroke is missing from {kanji} 👀 Did you spot it in 3 seconds? Comment yes or no 👇 #{level}",
           "instagram": "One stroke is missing – did you spot it? 👀\n\n{kanji} means “{meaning}” · {word} ({word_reading}) = {word_meaning}.\n\nComment yes or no 👇"}


def eligible(k, C):
    e = C.E(k)
    n = len(C.db()["strokes"].get(k, []))
    return 4 <= n <= 14 and len(C.short_meaning(e).split()) <= 2


def lines(v, C, hook_say):
    e = C.E(v["kanji"]); m = C.short_meaning(e).lower()
    return {NAME + "_1": hook_say,
            NAME + "_2": f"This one! It means {m}.",
            NAME + "_3": "Did you spot it? Comment yes or no."}
