# social-video-maker

Makes short vertical videos (Instagram Reels / TikTok) for my apps and games every night: the real app or game is recorded
on a virtual screen, the video is rendered in headless Chromium with a narrator voice, music and on-screen text, checked,
and published as a GitHub Release. Posting happens elsewhere.

| Folder | What |
|---|---|
| `core/` | shared engine (filled as soon as a second product uses a piece) |
| `apps/ilovekanji/` | I Love Kanji (Japanese kanji app): formats, app recorder scenes, recipes → [README](apps/ilovekanji/README.md) |
| `games/hordehunter/` | Horde Hunter (zombie survivor game): a bot plays the real game and films it, 35 proven video formats → [README](games/hordehunter/README.md) |

Each product has its own workflows (`.github/workflows/<product>-daily.yml`, `<product>-gate.yml`) and its own Releases
(`<product>-today`, `<product>-videos-<date>`).

This repo holds **code only**. The products' pictures, sounds, music and fonts are private and are copied in before each run;
the apps and games themselves are private repos read with a read-only token.

**Secrets** (Settings → Secrets and variables → Actions): `PRODUCTS_READ_TOKEN` (read-only: the original app and game repos – i-love-kanji, horde-hunter, tintora-sort),
`AGENT_WRITE_TOKEN` (read and write: the private agent repo – plans in, logs out, private assets).
