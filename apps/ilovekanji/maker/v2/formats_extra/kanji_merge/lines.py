"""kanji_merge: the "Ding Ding Ding" merge-game trend (gaming / match-3 niche, Nov 2026: 106M+ views in 5 days, Duolingo used it).
A glossy game board of part tiles; they shuffle into lines of three, and on every DING three equal tiles merge into a bigger
one: 3x part A -> big A, 3x part B -> big B, then A + B -> the LEGENDARY kanji (gold) = meaning + native word. No talking
except the hook.

Placeholders: {K} {A} {B} {M} {AM} {BM} {W} {WR} {WM} {L} (see kanji_toons)."""
import importlib.util, os

NAME = "kanji_merge"
_t = importlib.util.spec_from_file_location("km_lines", os.path.join(os.path.dirname(__file__), "..", "kanji_toons", "lines.py"))
KT = importlib.util.module_from_spec(_t); _t.loader.exec_module(KT)

HOOK = {"id": NAME + "#1", "say": "Merge them until one kanji is left.", "screen": [{"text": "MERGE TILL ONE IS LEFT", "at": ""}]}
CAPTION = {"tiktok": "ding ding ding 🔔 {AM} + {BM} = {K} ({M}) #{level} #kanji",
           "instagram": "Ding ding ding 🔔 {AM} + {BM} = {K} (“{M}”)\n\n{word} ({word_reading}) = {word_meaning}\n\nWhich kanji should we merge next? 👇"}


def eligible(k, C):
    return KT.eligible(k, C)


def lines(v, C, hook_say):
    return {NAME + "_1": KT.fill(hook_say, KT.vars_of(v, C))}


def data(v, C):
    return {"vars": KT.vars_of(v, C)}
