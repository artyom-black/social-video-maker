"""kanji_glowup: the "Day 1 vs later" transformation format (lifestyle/fitness glow-up niche: labelled stages of the same scene,
each more exaggerated). How you SEE one kanji on Day 1 (blurry scribble, "???"), Day 30 (it splits into its two parts, named)
and Day 365 (golden, the word, reading and native audio – you just read it). A tear-off calendar rips through the days; the
whole world levels up with you (grey rain → blue → gold rays). Voice C says only the hook.

Placeholders: {K} {A} {B} {M} {AM} {BM} {W} {WR} {WM} {L} (see kanji_toons)."""
import importlib.util, os

NAME = "kanji_glowup"
_t = importlib.util.spec_from_file_location("kg_lines", os.path.join(os.path.dirname(__file__), "..", "kanji_toons", "lines.py"))
KT = importlib.util.module_from_spec(_t); _t.loader.exec_module(KT)

HOOK = {"id": NAME + "#1", "say": "How you see this kanji on day one versus day three hundred sixty five.",
        "screen": [{"text": "DAY 1 VS DAY *365*", "at": ""}]}
CAPTION = {"tiktok": "day 1 vs day 365 with {K} 😭 which day are you on? #{level}",
           "instagram": "Day 1 vs Day 365 with {K} 😭\n\n{AM} + {BM} = “{M}”\n{word} ({word_reading}) = {word_meaning}\n\nWhich day are you on? Comment your number 👇 · follow and get to Day 365 with us"}


def eligible(k, C):
    return KT.eligible(k, C)


def lines(v, C, hook_say):
    return {NAME + "_1": KT.fill(hook_say, KT.vars_of(v, C))}


def data(v, C):
    return {"vars": KT.vars_of(v, C)}
