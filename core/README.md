# core – shared engine

Code that more than one product uses: the video engine (rendering in headless Chromium), voices (narrator voice C and the
character cast), recording a real Godot app or game, the video checks (safe zone, text never over the app, movement) and
the music/sound mixer.

Today all of it still lives in I Love Kanji's folder (`apps/ilovekanji/maker/`), because it is the only product so far.
Each piece moves here when a second product (the first game) needs it, so it is shaped by two real users instead of guessed.
