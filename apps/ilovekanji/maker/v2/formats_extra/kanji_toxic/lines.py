"""kanji_toxic: the "Toxic vs Normal" relationship trend (relationships niche, 2026: 99 videos, 41.8M views, top @mariahandbill
10M). Two cartoon glasses with faces – TOXIC and NORMAL. Five habits of "you and {K}" appear one by one; each card is dropped
into a glass (splash, the glass reacts, verdict stamp). The NORMAL glass overflows at the end = meaning + native word.
Almost no talking (voice C: the hook only).

Placeholders: {K} {A} {B} {M} {AM} {BM} {W} {WR} {WM} {L} (see kanji_toons); {S} (stroke count) is filled in format.js."""
import importlib.util, os

NAME = "kanji_toxic"
_t = importlib.util.spec_from_file_location("kx_lines", os.path.join(os.path.dirname(__file__), "..", "kanji_toons", "lines.py"))
KT = importlib.util.module_from_spec(_t); _t.loader.exec_module(KT)

HOOK = {"id": NAME + "#1", "say": "You and this kanji. Toxic or normal?", "screen": [{"text": "YOU & {K}:", "at": ""}, {"text": "*TOXIC* OR NORMAL?", "at": "toxic"}]}
CAPTION = {"tiktok": "you & {K}: toxic or normal? ☠️💗 {AM} + {BM} = {M} #{level} #kanji",
           "instagram": "You & {K}: toxic or normal? ☠️💗\n\n{AM} + {BM} = “{M}”\n{word} ({word_reading}) = {word_meaning}\n\nWhich one do YOU do? Be honest 👇"}


def eligible(k, C):
    return KT.eligible(k, C)


def lines(v, C, hook_say):
    return {NAME + "_1": KT.fill(hook_say, KT.vars_of(v, C))}


def data(v, C):
    return {"vars": KT.vars_of(v, C)}
