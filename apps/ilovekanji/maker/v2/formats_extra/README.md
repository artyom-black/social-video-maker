# Add-on formats (written by the agent)

Each folder `<name>/` is one video format: `format.js` (the animation, using the engine's helpers) + `lines.py`
(which kanji fit, the voice lines, the default hook and captions) + `README.md`. Folders starting with `_` are examples
and never used. See `_example_true_false/` and the top of `../extras.py` for the exact rules.

## Since 2026-12-06: promote the APP – a problem, solved in the real app
Every new format carries **problem → solution in the app** (structures A/B/C, beats from the plan's `script`; see
`social-video-agent (apps/ilovekanji)/agent/AGENT.md`). The look is free – take it from what is viral now (animation, skits, POV, texting, game UI,
before/after, ...) – but the solution part shows **real footage of the app**: define `clips(v, C)` in `lines.py`
(`{"app": {"scene": "review"}}`, scenes in `../app_rec/record.gd`) and use `appPhone()` / `appScreen()` / `clipMoment()` in `format.js`.
Reference: `app_fix/`. Voice C narrates; characters speak with `[sofia]`-style tags (`D.speakers[id]` says who); the voice never describes
the screen or explains the format. Old kanji-teaching formats (kanji_toons, was_a_picture, ...) stay usable but are no longer the goal.
An add-on may define `data(v, C)` in `lines.py`: whatever it returns reaches `format.js` as `D.extra`.

## The quality bar (owner, 2026-11-29: "make people watch, then install")
Our Reels stall at Instagram's first test audience (~150 or ~1,200 views). A new format must beat that, so before pushing, render it
and check every point by eye:
1. **Frame 1 grabs.** The hook text is readable at 0.0 s (start it with `screenHook(..., h0 = .05, ...)`: the engine shows hooks that
   start in the first 0.15 s on frame 0 – the gate fails a video with no text on its first frame) and something already moves.
2. **Big subject.** The kanji / picture / puzzle fills at least half the screen width. No small object floating in empty space.
3. **Something changes every 1–2 s** (a cut, zoom, reveal, new element). No dead air; the gate fails 3 s without movement.
4. **A payoff people want to see** – a reveal, an answer, an "aha" – placed late enough to keep them watching, early enough to rewatch.
5. **Readable muted.** Hook words ≥ 100 px, captions via `captions()` (big, outlined), pills ≤ 680 px wide (wider ones are shrunk).
6. **Modern, not a template.** Its own look and camera; no slideshow, no plain quiz card, no static text screens.
7. **12–20 s** plus the outro. End with `endSegment(tEnd0)`: the shared ~2.5 s outro (logo, "7-DAY FREE TRIAL · LINK IN BIO",
   follow ask, Google Play) – don't build your own long ending.
8. **Honest and ours.** Real app content and real app footage (only features the app has), voice C (+ the cast), no clips or audio
   from other people's videos. "free" only as the free trial ("7-day free trial") – nothing in the app is free.

## How new ones get in (the agent builds 2 new formats every day, from 2 different viral niches)
1. Push ONE new folder `apps/ilovekanji/maker/v2/formats_extra/<name>/` on its own new branch `agent/ilovekanji/<YYYY-MM-DD>-<name>` (never to main, never any other file).
   Push a second branch only after the first gate result (the gate's merges can collide).
2. The gate (`.github/workflows/gate.yml`, ~15 min) renders it on one N5, one N4 and one N3 kanji and checks: it loads, finds kanji,
   writes valid lines (the "free" rule), no page errors, 8–40 s, hook text on the first frame, all text inside the TikTok/Reels safe zone,
   something moves at least every 3 s.
3. The result (PASS/FAIL + 3 contact sheets) lands in `social-video-agent/apps/ilovekanji/maker-output/logs/proposals/`. PASS = merged into main.
4. A merged add-on is made when the agent's daily plan (`agent/plan/<date>.json`) picks it, or when its recipe `agent/recipes/<name>.json`
   gives it `"weight"` > 0. Every Monday the agent keeps the winners and **deletes the losers** (folder + recipe; a restore branch
   `last-good-<date>` is saved first).
A broken add-on never stops the daily run: it is skipped and the reason is in the run log.
A rework of a winning format may also be done directly in its code (tested first).

## Pictures, sounds, music, fonts
This repo is **public**, so it holds code only (media files are ignored by `.gitignore` and can't be committed). A format that
needs a new picture or sound: commit the file to the private `social-video-agent` repo at
`apps/ilovekanji/brand/maker/v2/engine/<file>` (music: `brand/maker/v2/music/`); the workflows copy `brand/` into
`apps/ilovekanji/` before every run, so the code finds it at `maker/v2/engine/<file>` as before.
