# claude_video – the studio for videos Claude writes from scratch

Since 2026-12-13 I Love Kanji's videos are not made from templates. Every evening the agent researches real viral videos
and writes 5 brand-new videos as code in the agent repo (`apps/ilovekanji/videos/<date>/<1..5>/`: `video.js`,
`script.json`, `notes.md`). At 01:07 the maker renders them: the real voices, the real app clip, the song at matched
loudness, and every check (safe zone, text on the app, text over text / over the main picture, hook on frame 1, movement,
voice above the music). A video that fails a check is not published. No folders for the day → no videos that day.
See `lines.py` for `script.json` and `../../../../VIDEOS.md` for how to write `video.js`.
