"""Example add-on (folders starting with "_" are never used). Copy it to formats_extra/<your_name>/ and rename NAME."""
import random

NAME = "_example_true_false"
HOOK = {"id": NAME + "#1", "say": "True or false? This kanji means {guess}.",
        "screen": [{"text": "TRUE OR *FALSE*?", "at": ""}]}
CAPTION = {"tiktok": "True or false: {kanji} means …? Answer: {meaning} #{level}",
           "instagram": "{kanji} means “{meaning}” · {word} ({word_reading}) = {word_meaning}.\n\nDid you get it right? 👇"}


def eligible(k, C):
    e = C.E(k)
    return len(C.short_meaning(e).split()) <= 2


def lines(v, C, hook_say):
    k = v["kanji"]; e = C.E(k); m = C.short_meaning(e).lower()
    wrong = random.Random(k).choice([C.short_meaning(x).lower() for x in C.db()["items"] if x["level"] == v["level"] and x["kanji"] != k][:50])
    guess = m if random.Random(k + "tf").random() < .5 else wrong
    return {NAME + "_1": hook_say.replace("{guess}", guess),
            NAME + "_2": ("True! " if guess == m else "False! ") + f"It means {m}."}
