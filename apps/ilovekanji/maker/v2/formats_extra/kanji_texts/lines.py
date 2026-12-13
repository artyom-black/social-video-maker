"""kanji_texts: a texting story (fake chat drama, the "-A messages" / texting-story trend). A kanji texts you: typing dots,
bubbles, a twist, and the answer arrives as a big kanji "photo" with its native audio. Readable muted, no narration
except the hook. The agent can write its own chat in the daily plan ("script": {"contact": ..., "messages": [...]}).

Placeholders: {K} {A} {B} {M} {AM} {BM} {W} {WR} {WM} {L} (see kanji_toons)."""
import importlib.util, os, random

NAME = "kanji_texts"
_t = importlib.util.spec_from_file_location("kt_lines", os.path.join(os.path.dirname(__file__), "..", "kanji_toons", "lines.py"))
KT = importlib.util.module_from_spec(_t); _t.loader.exec_module(KT)

HOOK = {"id": NAME + "#1", "say": "Point of view: a kanji texts you at 2 AM.",
        "screen": [{"text": "POV: A KANJI", "at": ""}, {"text": "TEXTS YOU AT *2AM*", "at": "texts"}]}
CAPTION = {"tiktok": "a kanji texted me at 2am 💀 {K} = {M} #{level}",
           "instagram": "A kanji texted me at 2 AM 💀\n\n{K} = {AM} + {BM} → “{M}”\n{word} ({word_reading}) = {word_meaning}\n\nWhat would you reply? 👇"}


def eligible(k, C):
    return KT.eligible(k, C)


def _default(v):
    chats = [
        {"contact": "Unknown", "messages": [
            {"from": "them", "text": "u up?"}, {"from": "me", "text": "who is this??"},
            {"from": "them", "text": "you studied me yesterday"}, {"from": "them", "text": "and already forgot me."},
            {"from": "me", "text": "wait... are you {K}?"}, {"from": "them", "text": "{AM} + {BM}. remember now?"},
            {"from": "me", "text": "so you mean... {M}?"}, {"from": "them", "kanji": True},
            {"from": "me", "text": "never forgetting you again"}]},
        {"contact": "-A", "messages": [
            {"from": "them", "text": "I know your secret."}, {"from": "me", "text": "what secret??"},
            {"from": "them", "text": "you still can't read {K}."}, {"from": "me", "text": "how do you know that"},
            {"from": "them", "text": "hint: {AM} + {BM}"}, {"from": "me", "text": "...{M}??"},
            {"from": "them", "kanji": True}, {"from": "them", "text": "kisses, -A"}]},
        {"contact": "my ex ({K})", "messages": [
            {"from": "them", "text": "hey stranger"}, {"from": "me", "text": "we broke up after the test"},
            {"from": "them", "text": "but you still need me."}, {"from": "them", "text": "I'm just {AM} and {BM}"},
            {"from": "me", "text": "ok and what do you mean again"}, {"from": "them", "kanji": True},
            {"from": "me", "text": "fine. I'm saving you this time"}]},
    ]
    return chats[v.get("seed", 0) % len(chats)]


def _chat(v):
    s = v.get("script")
    return s if isinstance(s, dict) and s.get("messages") else _default(v)


def lines(v, C, hook_say):
    return {NAME + "_1": KT.fill(hook_say, KT.vars_of(v, C))}


def data(v, C):
    V = KT.vars_of(v, C); s = _chat(v)
    msgs = [{"from": m.get("from", "them"), **({"kanji": True} if m.get("kanji") else {"text": KT.fill(m.get("text", ""), V)})} for m in s["messages"]]
    return {"vars": V, "contact": KT.fill(s.get("contact", "Unknown"), V), "messages": msgs, "dark": s.get("dark", True)}
