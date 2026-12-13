"""kanji_kitchen: a cooking show (food niche – "show the finished bite before any prep": open on the plated dish, then rewind and
cook it). The finished kanji sits glowing on a plate, ◀◀ REWIND, then a kitchen: recipe card (1 × part A, 1 × part B), both
ingredients drop into a bubbling pot, the spoon stirs, the timer DINGs, the kanji jumps out onto the plate = meaning + native word.
Almost no talking (voice C says only the hook).

Placeholders: {K} {A} {B} {M} {AM} {BM} {W} {WR} {WM} {L} (see kanji_toons)."""
import importlib.util, os

NAME = "kanji_kitchen"
_t = importlib.util.spec_from_file_location("kk_lines", os.path.join(os.path.dirname(__file__), "..", "kanji_toons", "lines.py"))
KT = importlib.util.module_from_spec(_t); _t.loader.exec_module(KT)

HOOK = {"id": NAME + "#1", "say": "The recipe for this kanji has only two ingredients.",
        "screen": [{"text": "RECIPE FOR {K}", "at": ""}, {"text": "ONLY *2* INGREDIENTS", "at": "only"}]}
CAPTION = {"tiktok": "recipe for {K} 🍳 {AM} + {BM} = {M} #{level}",
           "instagram": "Recipe for {K} 🍳\n\n1 × {AM} + 1 × {BM} = “{M}”\n{word} ({word_reading}) = {word_meaning}\n\nWhat should we cook next? 👇 Follow for a new recipe every day"}


def eligible(k, C):
    return KT.eligible(k, C)


def lines(v, C, hook_say):
    return {NAME + "_1": KT.fill(hook_say, KT.vars_of(v, C))}


def data(v, C):
    return {"vars": KT.vars_of(v, C)}
