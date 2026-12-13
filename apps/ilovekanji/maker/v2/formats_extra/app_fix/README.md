# app_fix – problem first, the fix in the real app (reference format, 2026-12-06)

**Beats** (from the plan's `script`, else a built-in script per feature – see `lines.py` → `DEFAULTS`):
- story / problem / reason: a big tilted sticker card (white = story/problem, dark = reason) over kanji tiles that float up and blur
  away (being forgotten). A character's line without screen text becomes a chat bubble with name + avatar.
- solution: a whip, then the **real app recording** rises as a big bare screen (80% of the video width, top at y 400 – about real
  phone size for the viewer; `clips()` → `D.clips.app`, scene = `script.feature`) with its own sounds; each solution line has ONE
  headline line above it, never text on or near the app. Lines with `"at"` are synced to clip moments (the clip fast-forwards up
  to 2.5× between them); without anchors a long clip is sped up to fit the voice.
- outro: the shared `endSegment()`.

**Structures:** A story → problem → reason → solution · B problem → solution · C problem → reason → solution.
**Screen text:** `"LINE / LINE *RED*"`, about 10 characters per line for the hook. Japanese is set in the app's Japanese font.

## Captions

Each video gets its own caption from its script (`caption(v, plat)` in lines.py): the hook line (story or problem), the reason, the fix, then the follow/free-trial line. Hashtags come from the recipe. Two videos on the same day never share a caption (2026-12-07: five identical captions made the poster skip videos 2 and 3).
