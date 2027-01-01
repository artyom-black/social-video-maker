"""app_tour: a check-only add-on (agent, 2027-01-02) – records the real app's scenes and shows each one full screen, so the
gate's contact sheets show what the app looks like now (the owner redesigned it) and whether every recorder scene still works.
Never planned (no recipe weight). N5 run: home, study, review · N4: flashcard, quiz, radicals · N3: drawing, kana, plan."""
NAME = "app_tour"
HOOK = {"id": NAME + "#1", "say": "The app, scene by scene.", "screen": [{"text": "APP TOUR", "at": ""}]}
CAPTION = {"tiktok": "app tour", "instagram": "app tour"}
SCENES = {"N5": [("home", None), ("study", None), ("review", None)],
          "N4": [("flashcard", "山"), ("quiz", "水"), ("radicals", "休")],
          "N3": [("drawing", "休"), ("kana", None), ("plan", None)]}


def eligible(kanji, C):
    return True


def lines(v, C, hook_say):
    return {NAME + "_1": "The app, scene by scene."}


def clips(v, C):
    out = {}
    for i, (sc, k) in enumerate(SCENES.get(v.get("level"), SCENES["N5"])):
        spec = {"scene": sc}
        if k: spec["kanji"] = k
        if sc == "kana": spec["kana"] = "a"
        out[f"s{i}"] = spec
    return out


def data(v, C):
    return {"scenes": [s for s, _ in SCENES.get(v.get("level"), SCENES["N5"])]}
