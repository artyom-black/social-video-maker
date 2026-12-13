"""Add-on formats written by the agent: maker/v2/formats_extra/<name>/ = format.js + lines.py (+ README.md).

They are added only through the test gate (.github/workflows/gate.yml): a new folder on an agent/... branch is rendered
on 3 kanji (N5, N4, N3) and checked; only if every check passes it is merged into main. A broken add-on never stops the
daily run: it is skipped and the reason is logged. An add-on is made only when the agent's recipe gives it a weight > 0.

lines.py must define:
  NAME     = "<name>"                      (the folder name)
  HOOK     = {"id": "<name>#1", "say": "...", "screen": [{"text": "...", "at": ""}, ...]}   default hook
  CAPTION  = {"tiktok": "...", "instagram": "..."}                                          default captions
  def eligible(kanji, C) -> bool           C = maker/v2/content.py (C.E(k), C.short_meaning(e), C.word_of(e), C.parts(k), C.why(k), ...)
  def lines(v, C, hook_say) -> dict        voice lines: ids start with "<name>_"; "<name>_1" is the hook line (use hook_say)
  def caption(v, plat) -> str              optional: this video's own caption (plat "tiktok"/"instagram"), message only, no
                                           hashtags. Every caption must be different on the same day: the poster takes a
                                           repeated caption for "already posted" (daily.py adds the kanji as a last resort).
format.js must define FORMATS["<name>"] = () => { ...; const tFinal = endSegment(tEnd0); return { dur: tFinal, drop: <t>, cam: t => ({ s: 1, r: 0 }) }; }
using the engine's helpers (say, captions, slam, hookWords, screenHook, wordTime, hit, whip, zoomCut, ev, add, mk, T, Slam, Glyph, tag, marquee, ...).
"""
import importlib.util, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, "formats_extra")
NAME_RE = re.compile(r"^[a-z][a-z0-9_]{2,30}$")
_cache, ERRORS = None, {}


def discover():
    """{name: module} of every add-on that loads; ERRORS keeps why the others were skipped."""
    global _cache
    if _cache is not None: return _cache
    _cache = {}
    if not os.path.isdir(DIR): return _cache
    for name in sorted(os.listdir(DIR)):
        d = os.path.join(DIR, name)
        if not os.path.isdir(d) or name.startswith(("_", ".")): continue
        try:
            if not NAME_RE.match(name): raise ValueError("bad folder name")
            for f in ("format.js", "lines.py"):
                if not os.path.exists(os.path.join(d, f)): raise ValueError(f"{f} missing")
            spec = importlib.util.spec_from_file_location(f"extra_{name}", os.path.join(d, "lines.py"))
            m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
            if getattr(m, "NAME", None) != name: raise ValueError("NAME must equal the folder name")
            for attr in ("HOOK", "CAPTION", "eligible", "lines"):
                if not hasattr(m, attr): raise ValueError(f"{attr} missing in lines.py")
            m.JS = open(os.path.join(d, "format.js"), encoding="utf-8").read()
            if f'FORMATS["{name}"]' not in m.JS and f"FORMATS['{name}']" not in m.JS and f"FORMATS.{name}" not in m.JS:
                raise ValueError(f'format.js must define FORMATS["{name}"]')
            _cache[name] = m
        except Exception as ex:
            ERRORS[name] = f"add-on {name} skipped: {ex}"
    return _cache


def js_for(fmt):
    """The script the engine loads for this video (empty unless it is an add-on). A broken add-on fails alone."""
    m = discover().get(fmt)
    if not m: return ""
    import json
    return f"try {{ (0, eval)({json.dumps(m.JS)}); }} catch (e) {{ console.error('add-on {fmt}: ' + e); }}\n"
