# I Love Kanji – video maker

Makes **5 short videos every day** (TikTok + Instagram Reels, 1080×1920) from the app's own content.

## What it makes (since 2026-12-07: videos promote the app)
Every video shows a learner's **problem** first and then the fix **inside the real app**:
structure **A** story → problem → reason → solution · **B** problem → solution · **C** problem → reason → solution, then the CTA.

| Format | What happens |
|---|---|
| **hook_story** (add-on, **main format since 2026-12-13**) | Animation first, the app as the payoff: an animated question in the first second (scenes countdown · stroke_fail · forget · assemble), an expressive character, word-by-word problem/reason lines, then ~20% real app footage as the answer, landing on the music's drop (the mixer finds each song's drop and lines it up, with a short dip before) → outro |
| app_fix (backup since 2026-12-13) | The reference app video: the problem on a sticker card over kanji tiles floating away ("being forgotten") → the reason on a dark card → the **real app** fills ~80% of the screen (about real phone size) while voice C explains the fix → outro. A character's line becomes a chat bubble. 7 built-in scripts (plan, review, radicals, drawing, kana, flashcard, quiz) when there is no daily plan |
| Agent's new formats | 2 a day when the agent runs: viral looks (skits, chat stories, split screen, game UI, cartoon characters acting out the problem …), always with the real app as the solution |
| Kanji toons · Kanji texts · Kanji press · Was a picture · Drawing · Missing stroke · This or that · Zoom guess · Mirror hunt | The teaching-era formats (weight 0). Their animation tools stay for the agent to reuse in app videos. Was a picture failed its check every day 2–6 Dec (hook too wide) |

**Real app footage** (`maker/v2/app_rec/`): every night the maker runs the app (Godot 4.7, Movie Maker mode on a virtual screen) from the
read-only app copy and records the scenes the videos ask for – a finger dot shows every tap and stroke, the app's own sounds are included,
the paywall is skipped with the app's computer-only test switch. Scenes: `plan` (4 questions → "Your plan is ready" → day 1 Home → Study),
`review`, `flashcard`, `quiz`, `radicals`, `drawing`, `kana` (hear, trace, write from memory), `library`, `home`, `study`, `progress`.
A format asks for clips in `lines.py` (`clips()`) and shows them with `appScreen()` / `appPhone()` in `format.js`; voice lines can be
timed to clip moments (`"at"`), the clip fast-forwards between them. The app repo is never changed.

Add-ons live in `maker/v2/formats_extra/`: the agent adds new ones through the test gate (quality bar in its README) and deletes the losers on
Mondays. Deleted formats: **Lock Screen** (2026-11-02), **Drawing v2** and **True or false** (2026-11-09), **Build from radicals**, **Flashcard**,
**Quiz** and **Literal word** (2026-11-18) (their restore branches stayed in the old private repo social-kanji-maker).

Every video: the **problem is on screen from the first frame**, big outlined captions, **voice C** narrates (characters inside a story
speak with the cast: Jake, Leo, Sofia – `maker/narrate.py` → `CAST`; only the owner adds or removes voices), the voice never describes the screen and names only what
the footage shows, the app is shown big with **no text on or near it**, the app's own sounds + native Japanese audio, music + effects mixed in
(music ducks under the voice), and a **short outro (~2.5 s)**: logo, "I Love Kanji", **"7-DAY FREE TRIAL · LINK IN BIO"**, "+ FOLLOW FOR
DAILY KANJI TIPS" and "Get it on Google Play" while voice C says the closing line. Captions are only the message + hashtags.

Weights now: hook_story 5 (all 5 videos while the agent is off, rotating its scenes), every other format 0 (the daily plan may still pick them). Goal: one video with 100,000 views in 72 h, then 500K, then 1M (the agent judges every video at 72 h).

## The daily plan (`maker/v2/planner.py`)
- 5 videos a day; slots get the levels N5, N4, N3, N5, N4 – that only picks the kanji for kanji-based formats (app videos choose their scene).
- **The agent's daily plan** (`social-video-agent (apps/ilovekanji)/agent/plan/<date>.json`, written the evening before) gives **every video its own angle**:
  format, script (structure A/B/C, app feature, beats with voice lines and screen text), hook, caption, hashtags, closing line.
  Anything it leaves out comes from the recipes
  (`social-video-agent (apps/ilovekanji)/agent/recipes/<format>.json`: `weight`, hooks, captions, hashtags; `settings.json`: closing lines).
  Plan problems are logged as "plan:" lines in the run log.
- No kanji repeats until its whole level is used (N5 ≈ 40 days, N4 ≈ 80 days, N3 ≈ 1 year), then a new shuffle.
- Music, closing line and logo animation rotate.

## Every day (what you do)
1. github.com → **social-video-maker** → **Releases** → **I Love Kanji – Today**.
2. Download the zip: 5 videos + `covers/`. The page has a TikTok and an Instagram caption for each video.
3. Post to **TikTok** with the video's own sound. Instagram is posted automatically by `social-video-poster`.

## When it runs
- Every night at **01:07** Yerevan, started by the **Cloudflare timer** (worker `social-video-timer`), with a backup
  try at **03:07** that stops in seconds if **I Love Kanji – Today** already has today's videos.
- Run now: **Actions** → **Daily videos** → **Run workflow**.
- Each video is checked before it is published: all text inside the TikTok/Reels safe zone, **no text on or within 24 px of the app**,
  hook text on frame 1, no page errors, enough movement. A failed video is remade with another kanji, then in a dependable format
  (hook_story, then app_fix), so the day keeps 5 videos; if fewer than 5 are made the run turns red and GitHub emails you. About 25 minutes for 5 videos. Logs:
  `social-video-agent/apps/ilovekanji/maker-output/logs/runs/<date>.md`.

## Files
- `maker/daily.py` – the daily run · `maker/v2/` – planner, voice lines, engine (HTML/JS), sound mix, music
- `maker/v2/app_rec/` – the app recorder (`record.gd` scenes, `record.py`), `samples.py` (sample videos with the real voices)
- `maker/narrate.py` + `tts_worker.py` + `kokoro_say.py` – voice C (Chatterbox-Turbo) + the character cast; voice C is never replaced
- `maker/v2/formats_extra/` – add-on formats (rules in its README) · `.github/workflows/gate.yml` – the test gate for new formats

## Who changes this repo
- You + Claude when you ask.
- The agent (Claude scheduled task, `social-video-agent (apps/ilovekanji)`; paused until the owner turns it on), **every day**:
  - researches what is going viral now in any niche and builds **2 brand-new app video formats every day** (totally different from each
    other) through the gate (quality bar in `maker/v2/formats_extra/README.md`); tomorrow's plan uses both;
  - **owns the video quality**: when the maker can't make a style it needs (animation, characters, sound, a new app scene), it builds that
    into the maker, tests it and pushes it to main;
  - every Monday **deletes losing formats** (code + recipe) and may rework winning ones; before any deletion or rework it saves a restore branch
    `last-good-<date>` (tag pushes are refused), test-renders every remaining format and pushes to main only if all checks pass;
  - fixes clear bugs on any run.
- Never changed by the agent: `.github/workflows`, voice C, 5 videos a day, at least 4 active formats.
- Finished work lands on **main**; branches only where testing needs them (a format's gate branch, a fix branch when main refuses a push,
  Monday's restore branch).

## The "free" rule (changed 2026-11-29)
**Nothing in the app is free** (hard paywall). New users get a **free trial**: Yearly 7 days, Monthly 3 days; Lifetime has no trial.
"free" may only mean that trial ("7-day free trial", "try it free for 7 days"). Never "free app", "N5 is free", "first 10 kanji free",
"for free". `recipes.misleading_free()` checks every recipe, plan and add-on line.
