"""claude_video – a video written by Claude (the agent) from scratch, one folder per video (owner, 2026-12-13).

The maker is only the STUDIO for these: it renders the agent's own code, adds the real voices, records the real app
for the payoff, mixes the music at matched loudness and checks every frame. Nothing here decides how a video looks.

The agent writes, every evening, in the AGENT repo:  apps/ilovekanji/videos/<YYYY-MM-DD>/<1..5>/
  video.js     FORMATS["claude_video"] = () => { ... return { dur, drop, cam }; }   (the whole video: look, story, timing)
  script.json  see SCRIPT below
  notes.md     the viral source it copies (link + views), the frame-1 question, the checklist (not used by the maker)
"""
import re

NAME = "claude_video"
HOOK = {"id": "claude_video#1", "say": "", "screen": []}
CAPTION = {"tiktok": "👀", "instagram": "👀\n\n7-day free trial · link in bio"}

# script.json:
# {
#   "id": "cv-2026-12-15-1",                     unique, never reused (= the hook id in the logs)
#   "lines": {"claude_video_1": "[sofia] I studied kanji for three months…", "claude_video_2": "…"},   voice lines (ids start
#             with "claude_video_"); voice C unless tagged with a cast name; say(t, "claude_video_1") in video.js
#   "cta": "Try I Love Kanji free for 7 days. Link in bio.",   the closing line (endSegment says it) – must name I Love Kanji
#   "app": {"scene": "review", "kanji": "休"},     the real app clip for the payoff (D.clips.app); or {"app": {...}, "app2": {...}}
#   "track": "Song.mp3",                          a song from brand/maker/v2/music/ (its range from music.json)
#   "kanji": "休",                                optional: D.kanji / D.word / D.strokes / D.parts for this kanji
#   "data": {...},                                optional: anything video.js wants as D.extra
#   "caption": {"tiktok": "…", "instagram": "…"}, "hashtags": {"tiktok": [...], "instagram": [...]},
#   "question": "Will he remember it after a week?",   the frame-1 question (logged)
#   "source": {"url": "https://…", "views": 2400000, "what": "animated storytime"}     the viral original (logged)
# }


def _s(v):
    return v.get("video") or {}


def eligible(kanji, C):
    return True


def lines(v, C, hook_say):
    L = {k: t for k, t in (_s(v).get("lines") or {}).items() if isinstance(t, str) and t.strip() and k.startswith(NAME + "_")}
    if not L:
        raise ValueError("script.json has no voice lines (ids must start with 'claude_video_')")
    return L


def caption(v, plat):
    c = (_s(v).get("caption") or {}).get(plat)
    return c if isinstance(c, str) and c.strip() else None


def clips(v, C):
    a = _s(v).get("app") or {}
    if not isinstance(a, dict) or not a: return {}
    return {"app": a} if "scene" in a else {k: x for k, x in a.items() if isinstance(x, dict) and "scene" in x}


def data(v, C):
    d = _s(v).get("data")
    return d if isinstance(d, dict) else {}


def script(v):
    s = _s(v)
    return {"scene": (s.get("source") or {}).get("what", "")[:40]}
