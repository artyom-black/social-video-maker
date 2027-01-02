"""app_tour2: a check-only add-on (2027-01-02) – records every scene of app_rec/record.gd and shows it full screen, so the
gate's contact sheets show whether each one still works on the redesigned app. Never planned (no recipe weight).
N5 run: review, radicals, kana (2 frames each) · N4: home, study, flashcard, quiz, drawing, plan · N3: library, progress, plan."""
NAME = "app_tour2"
HOOK = {"id": NAME + "#1", "say": "The app, scene by scene.", "screen": [{"text": "APP TOUR", "at": ""}]}
CAPTION = {"tiktok": "app tour", "instagram": "app tour"}
SCENES = {"N5": [("review", None), ("radicals", "休"), ("kana", None)],
          "N4": [("home", None), ("study", None), ("flashcard", "山"), ("quiz", "水"), ("drawing", "休"), ("plan", None)],
          "N3": [("library", "休"), ("progress", None), ("plan", None)]}


def eligible(kanji, C):
    return True


def lines(v, C, hook_say):
    return {NAME + "_1": "The app, scene by scene."}


def clips(v, C):
    out = {}
    for i, (sc, k) in enumerate(SCENES.get(v.get("level"), SCENES["N5"])):
        spec = {"scene": sc}
        if k: spec["kanji"] = k
        out[f"s{i}"] = spec
    return out


def data(v, C):
    return {"slots": [f"s{i}" for i in range(len(SCENES.get(v.get("level"), SCENES["N5"])))]}
