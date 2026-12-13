# kanji_toons – kanji as cartoon characters (main format since 2026-11-30)

Every kanji is a character: a coloured body with the kanji on it, a face with 10 moods, arms and legs, effects (hearts, sparkles,
anger, sweat, zzz, ?, !, tears, fire), speech bubbles. A skit is a list of steps (enter, say, jump, merge, glow, reveal …) played
on a bold gradient stage with turning cartoon rays. Almost no talking: voice C says the hook (and at most one punchline), the app's
native audio says the Japanese word, bubbles and captions carry the rest. Then the shared ~2.5 s outro.

- `lines.py` – which kanji fit (two parts with short meanings), placeholders, 3 built-in skits (meet-cute, fight, lonely), voice lines,
  and `data()` which hands the filled-in skit to the page.
- `format.js` – characters, effects, bubbles, captions, merge puff, reveal card, timeline.
- `SCRIPT.md` – how the agent writes a new skit for every video (daily plan `script`).
