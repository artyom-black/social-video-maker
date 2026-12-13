"""was_a_picture: an ink drawing of what a kanji once pictured (mountain, moon, fish ...) draws itself on old paper,
then turns into the real kanji, stroke by stroke. Only kanji whose origin really is a picture (pictographs)."""

NAME = "was_a_picture"
HOOK = {"id": NAME + "#1", "say": "Three thousand years ago, this was a picture. Guess the kanji.",
        "screen": [{"text": "3,000 YEARS AGO", "at": ""}, {"text": "THIS WAS A *PICTURE*", "at": "this"}, {"text": "GUESS THE *KANJI*", "at": "guess"}]}
CAPTION = {"tiktok": "3,000 years ago {kanji} was a picture 🖌️ Did you guess it? It means {meaning} #{level}",
           "instagram": "Before it was a kanji, {kanji} was a picture 🖌️\n\n{kanji} means “{meaning}” · {word} ({word_reading}) = {word_meaning}.\n\nWhich kanji should we draw next? 👇"}

# What each kanji pictured (its real origin, kept simple). The drawings live in format.js under the same keys.
PICTURE = {
    "山": "Three mountain peaks", "川": "Water flowing in a river", "木": "A tree, with branches and roots",
    "日": "The sun", "月": "A crescent moon", "火": "Flames rising up", "水": "Flowing water, with drops on each side",
    "人": "A person, seen from the side", "口": "An open mouth", "雨": "Rain falling from the sky",
    "子": "A baby, with its arms open", "車": "A cart, seen from above",
    "目": "An eye, turned on its side", "田": "A rice field, cut into plots", "手": "A hand, with its fingers",
    "魚": "A fish, head to tail", "鳥": "A bird, with its tail feathers", "牛": "A cow's head, with two horns",
    "心": "A heart",
    "耳": "An ear", "馬": "A horse, with its mane and four legs", "米": "Grains of rice around a stalk",
}


def eligible(k, C):
    return k in PICTURE and k in C.db()["strokes"]


def lines(v, C, hook_say):
    k = v["kanji"]; m = C.short_meaning(C.E(k)).lower()
    return {NAME + "_1": hook_say,
            NAME + "_2": PICTURE[k] + "... became this.",
            NAME + "_3": f"It means {m}.",
            NAME + "_4": "Now you'll never forget it. Which one should I draw next?"}
