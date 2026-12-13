# Horde Hunter – video maker

Makes 5 vertical videos a day for **@artyomblackgames** from **real gameplay**: a bot plays the real game (the private
repo `horde-hunter`, read only) and Godot films it. On top comes the edit that is proven for survivor-style games on
TikTok/Reels (Survivor.io's playbook: horde gameplay + meme headline, challenge hooks, contrast, satisfying payoff,
comment bait), the narrator **voice C** (the same voice as I Love Kanji), a song from the agent repo, and a store ending.

```
social-video-agent games/hordehunter/ideas/week.json   35 ideas = 7 days × 5 (or ideas/<date>.json for one day)
        ↓  02:07 Yerevan (Cloudflare timer → hordehunter-daily.yml)
maker/rec/record.gd   the bot plays a shot (hero, gun, pet, chapter, swarms, boss, air strike, max build…)
maker/video_edit.js   the edit: headline, live kill counter / timer / health bar, split screen, quick cuts, ending
maker/daily.py        voice C + music + checks (safe zone, overlap, hook text in frame 1, voice over music)
        ↓
Release hordehunter-videos-<date> / hordehunter-today  →  social-video-poster games/hordehunter (11/15/19/21 Yerevan)
```

## The look
The reel is vertical (1080×1920), and the game is shown **exactly as players see it**: the landscape game screen with
its HUD across the middle (y 626–1234), a blurred copy of it behind. Headline and live counter above the screen, subtitles
below it. Split screens stack two game screens. The ending is the icon, the name and "free on Google Play".

## Files
| File | What it does |
|---|---|
| `maker/daily.py` | the day's run (same outputs as I Love Kanji, so the poster needs nothing special) |
| `maker/video_edit.js` | the video format for the game (runs in the shared engine `apps/ilovekanji/maker/v2/engine`) |
| `maker/rec/record.py` | films one shot: Godot Movie Maker on a virtual screen, the game's own landscape screen 1280×720 with its HUD, 30 fps, game sounds |
| `maker/rec/record.gd` | the bot (copied into the temporary game copy only, never into the game repo) |
| `.github/workflows/hordehunter-daily.yml` | the daily run (Releases) |
| `.github/workflows/hordehunter-test.yml` | a test: push to branch `hh-test` → videos + logs in the agent repo `games/hordehunter/test-output/` |

## An idea
```json
{"id": "hh04", "day": 1, "slot": 4, "format": "boss_reveal", "based_on": "why this format works",
 "hook_text": "HE'S *50X* BIGGER THAN ME",
 "shots": {"a": {"chapter": 5, "hero": "viking", "weapon": "shotgun", "pet": "", "seconds": 14, "warmup": 2,
                 "move": "flee", "actions": [{"t": 0.3, "do": "boss"}, {"t": 6, "do": "skills", "ids": ["power", "multi"], "level": 5}]}},
 "lines": {"hook": "This boss is fifty times bigger than me.", "pay": "Big mistake, buddy.", "cta": "Horde Hunter. Free on Google Play."},
 "edit": [{"type": "clip", "shot": "a", "from": "boss+1.0", "dur": 3.6, "say": "hook", "head": "HE'S *50X* BIGGER THAN ME", "head_from": "video"},
          {"type": "clip", "shot": "a", "from": "powerup-0.8", "dur": 4, "drop": true, "say": "pay", "counter": "kills"},
          {"type": "end", "shot": "a", "from": 2, "dur": 2.6, "say": "cta"}],
 "caption": "…", "hashtags": "#hordehunter …"}
```
Text: `*word*` = yellow, `_word_` = red. One line per text, it shrinks to fit (never leaves the safe zone).

**Shot** (what the bot plays): `hero`, `weapon`, `pet`, `chapter` 1–50 or `"endless": true`, `seconds`, `warmup` (seconds
played before the clip starts), `move` = `circle` (big circle, the horde trails behind) · `flee` (away from the crowd) ·
`zigzag` · `still`, `god` (default on: the hero never dies unless an action turns it off), `hud` (default on: the real game screen).
**Actions** at `t` seconds of the clip: `swarm` (a ring of zombies), `group` (`n`, `times`), `boss`, `nuke` (air strike, `dx`/`dy`
from the hero), `skills` (`ids`, `level` – a max build), `levelup`, `hp` (`frac`, turns god off), `god`, `dash`, `die`,
`move` (`mode`), `speed` (`scale`), `mark` (`name`). Recorded moments: `start`, `boss`, `nuke_drop` (the blast is 1.1 s later),
`skills`, `dash`, `over`, and every `mark`. Skill ids: power, rapid, multi, pierce, explode, blades, lightning, speed,
vitality, regen, magnet, reach, dashcd. Heroes, guns, pets and chapters: the game's `scripts/core/Catalog.gd`.

**Segments** (`edit`, in order): `clip` (one shot full screen: `from` = seconds or `moment±s`, `rate` 0.4 = slow motion,
2 = fast, `zoom`, `counter` kills/timer/hp/enemies, `hpbar`, `label`, `punch` [moments], `freeze` + `freeze_text`) ·
`split` (`top` / `bottom` shots with `label` and `counter`, a VS line) · `cuts` (quick cuts, a `label` each) · `end` (the store
ending). Any segment: `dur`, `say` (a line id; the segment lasts at least the line), `head` (headline, `head_from: "video"` =
from frame 1), `drop: true` (the song's drop lands here). Every idea needs an `end`.

## Test locally (no Godot): stand-in clips
`GAME_DIR=<game copy> AGENT_DIR=<agent>/games/hordehunter FAKE_VOICE=1 REC_FAKE_DIR=<folder of mp4s> ONLY=hh01,hh02 python3 games/hordehunter/maker/daily.py`
