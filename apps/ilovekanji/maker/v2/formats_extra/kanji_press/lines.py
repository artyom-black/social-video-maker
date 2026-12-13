"""kanji_press: the satisfying hydraulic-press format. A kanji block sits under a press, the pressure gauge climbs, the
block squashes and cracks – BOOM – it bursts into its two parts, which land with their names, then snap back together into
the kanji (= meaning + native word). Almost no talking.

Placeholders: {K} {A} {B} {M} {AM} {BM} {W} {WR} {WM} {L} (see kanji_toons)."""
import importlib.util, os

NAME = "kanji_press"
_t = importlib.util.spec_from_file_location("kp_lines", os.path.join(os.path.dirname(__file__), "..", "kanji_toons", "lines.py"))
KT = importlib.util.module_from_spec(_t); _t.loader.exec_module(KT)

HOOK = {"id": NAME + "#1", "say": "What's inside this kanji?", "screen": [{"text": "WHAT'S INSIDE {K}?", "at": ""}]}
CAPTION = {"tiktok": "what's inside {K}? 🔨 {AM} + {BM} = {M} #{level}",
           "instagram": "What's inside {K}? 🔨\n\n{AM} + {BM} = “{M}”\n{word} ({word_reading}) = {word_meaning}\n\nWhich kanji goes in the press next? 👇"}


def eligible(k, C):
    return KT.eligible(k, C)


def lines(v, C, hook_say):
    return {NAME + "_1": KT.fill(hook_say, KT.vars_of(v, C))}


def data(v, C):
    return {"vars": KT.vars_of(v, C)}
