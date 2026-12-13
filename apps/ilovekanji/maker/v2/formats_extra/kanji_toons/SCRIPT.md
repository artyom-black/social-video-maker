# Writing kanji_toons skits (for the agent's daily plan)

`kanji_toons` (owner's choice, 2026-11-29): every kanji is a **cartoon character** – a coloured body with the kanji on it, a face,
arms and legs. Videos are **short comedy skits with almost no talking**: speech bubbles, big captions, the native Japanese word and
one short voice line. Comedy and challenges go viral about twice as often as tutorials, and videos with little speech do much
better than narrated ones – so the skit is the show, the kanji is the punchline.

Put a skit in a plan entry (`agent/plan/<date>.json`):
```json
{"format": "kanji_toons", "kanji": "休",
 "hook": {"id": "plan-2026-12-01-1", "say": "Two ways to learn this kanji.", "screen": [{"text": "2 WAYS TO LEARN {K}", "at": ""}]},
 "script": {
   "bg": ["#141e30", "#243b55"],
   "cast": {"a": {"glyph": "{K}", "label": "MEMORIZER"}, "b": {"glyph": "{K}", "label": "UNDERSTANDER"}},
   "steps": [
     {"do": "enter", "who": "a", "x": 280, "from": "stage"}, {"do": "enter", "who": "b", "x": 800, "from": "stage", "with": true},
     {"do": "voice", "text": "@hook", "with": true},
     {"do": "face", "who": "a", "mood": "sleepy"}, {"do": "emote", "who": "a", "fx": "zzz", "with": true},
     {"do": "say", "who": "a", "text": "{K}... {K}... {K}..."},
     {"do": "say", "who": "b", "text": "Wait. {A} is a {AM}..."},
     {"do": "say", "who": "b", "text": "...leaning on a {BM}?!"},
     {"do": "caption", "text": "{AM} + {BM} = {M}", "with": true},
     {"do": "dim", "who": "a"}, {"do": "glow", "who": "b", "with": true},
     {"do": "native"}, {"do": "reveal", "who": "b", "with": true},
     {"do": "say", "who": "a", "text": "...I forgot it again"}
   ]}}
```
Without a script the format plays one of its 3 built-in skits (meet-cute, fight, lonely) – fine as a fallback, but **write a new skit
for every video**.

## Placeholders (filled for the video's kanji)
`{K}` the kanji · `{A}` `{B}` its two parts · `{M}` meaning · `{AM}` `{BM}` the parts' meanings · `{W}` `{WR}` `{WM}` example word,
reading, meaning · `{L}` level. Also usable in hooks and captions. Pin the kanji with `"kanji"` (must have the video's level and two
parts); otherwise the maker picks one, so write skits with placeholders.

## Cast (1–5 characters)
`"id": {"glyph": "{K}" | "{A}" | "{B}" | one kanji/kana, "label": "max 16 chars" (shown under the feet), "color": "#rrggbb"?}`.
Ids: lowercase letters/digits (`a`, `b`, `boss`). A character appears only after `enter` (or as the result of `merge`).

## Steps (3–40; run one after another; `"with": true` = at the same time as the previous step)
| do | fields | what happens |
|---|---|---|
| `enter` | `who`, `x` (200–880), `from`: `stage` (already there) / `left` / `right` | appears or walks in |
| `move` / `exit` | `who`, `x` / `to`: `left`·`right` | walks |
| `jump` `shake` `spin` `fall` `wave` | `who` (`fall`: `dir` 1/-1) | body action with sound |
| `grow` | `who`, `s` (0.5–1.8) | changes size |
| `face` | `who`, `mood`: neutral happy sad shock angry smug love sleepy cry cool | expression |
| `look` | `who`, `at` | eyes turn to another character |
| `emote` | `who`, `fx`: sweat sparkle anger hearts zzz question exclaim tears fire | effect over the head |
| `say` | `who`, `text` (max 44 chars) | speech bubble, the mouth talks (no voice) |
| `voice` | `text` (max 90) or `"@hook"` | voice C says it (keep it to the hook + at most one punchline) |
| `caption` | `text` (max 22), `pos`: `top`/`bottom` | big outlined text; stays until the next caption |
| `merge` | `who`: [ids], `into`: id | they jump together – poof – the new character appears (music drops in) |
| `glow` / `dim` | `who` | winner turns gold with rays + arms up / loser turns grey and sad |
| `native` | – | the app's native Japanese word is spoken |
| `reveal` | `who` | card "休 = REST · 休む やすむ to rest" |
| `wait` | `s` (0.1–3) | pause |

## What makes a skit work (checked by eye before you plan it)
- **Frame 1:** the hook caption + characters already on stage (`from: stage`). The hook caption is the plan hook's `screen`.
- **A conflict or contrast people already feel** (memorizer vs understander, Monday vs Friday, you vs the kanji you forgot,
  two parts in love / at war), a **twist**, a **payoff** (merge, glow, reveal) in the last 3 s, and a last joke line.
- **8–15 s** before the outro; a new beat every 1–2 s; bubbles short (≤ 6 words).
- **Recurring cast and series** ("Part 2 tomorrow", the same two characters every day) so people follow.
- Real meanings only – never invent what a kanji means.
- **Say it the way people talk.** Some app meanings sound stiff in English ({M} = "fond" for 好). Read {M} and {WM} for the
  video's kanji first; if {M} sounds odd in a line, use the everyday word meaning instead ({WM} = "like": "I'm 好. I mean LIKE.").
