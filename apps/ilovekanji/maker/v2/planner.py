"""Daily plan for the v2 videos.

- 5 videos a day, levels always 2x N5 + 2x N4 + 1x N3 (owner rule).
- Which formats: the agent's recipe weights (agent/recipes/<format>.json "weight"); with equal weights it is one of each.
  The level pattern rotates over the day's slots, so every format gets every level (N3 is not always the same format).
- Kanji: from the history of made videos (maker-output/logs/made_v2.csv). A kanji is not used again until every kanji of its
  level that fits the format has been used; then the one used longest ago comes first.
- Posting order inside a day: N5, N4, N3, N5, N4 – easy, harder, hardest, easy again.
- Hook variant, music, ending style, CTA line and logo animation rotate so nothing repeats back to back.
- The agent's daily plan (agent/plan/<date>.json, see recipes.load_plan) gives each video its own format, hook, caption and
  closing line; anything it leaves out comes from the recipes. Levels stay 2x N5 + 2x N4 + 1x N3.
"""
import csv, datetime as dt, os, random, re
import content as C
import recipes as RC

START = dt.date(2026, 10, 27)
import extras
PATTERN = ["N5", "N5", "N4", "N4", "N3"]
POST_ORDER = ["N5", "N4", "N3", "N5", "N4"]
ENDINGS = ["counter", "cards", "streak", "phone3d", "switcher"]
LOGOS = ["slam", "flip", "rise"]
AVOID = ["death", "die", "dead", "corpse", "kill", "murder", "rape", "suicide", "depress", "gloom", "disease", "illness",
         "sick", "crime", "prostitut", "adulter", "sex", "slave", "blood", "war", "weapon", "bomb", "grave", "funeral", "poison",
         "curse", "excrement", "urine", "penis", "vagina", "breast", "naked", "victim", "prison", "punish", "torture", "drug", "guilt"]


def tracks():
    # every song the owner puts in brand/maker/v2/music/ (mp3, wav, m4a, ogg, flac)
    return sorted(f for f in os.listdir(C.MUSIC) if f.lower().endswith((".mp3", ".wav", ".m4a", ".ogg", ".flac")))


def clean(k):
    e = C.E(k); txt = " ".join([C.short_meaning(e), C.word_of(e)["meaning"], C.why(k)]).lower()
    return not any(re.search(r"\b" + a, txt) for a in AVOID)


def eligible(fmt, k):
    d = C.db(); e = d["by"][k]
    if k not in d["strokes"] or not e.get("anchor_audio_file") or not clean(k): return False
    if fmt == "drawing": return 1 <= len(d["parts"].get(k, [])) <= 3 and bool(C.why(k))
    m = extras.discover().get(fmt)
    if m:
        try: return bool(m.eligible(k, C))
        except Exception: return False
    return True


def read_history(path):
    """{kanji: last date used} from made_v2.csv (only videos that were really made)."""
    last = {}
    if path and os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            for r in csv.DictReader(f):
                if r.get("status") == "ok" and r.get("kanji"):
                    last[r["kanji"]] = max(last.get(r["kanji"], ""), r.get("date", ""))
    return last


def level_pool(L):
    pool = sorted(e["kanji"] for e in C.db()["items"] if e["level"] == L)
    random.Random(f"{L}-order").shuffle(pool)
    return pool


def pick_kanji(fmt, L, last, taken):
    """A kanji of level L for this format: never used before first, else the one used longest ago."""
    cands = [k for k in level_pool(L) if k not in taken and eligible(fmt, k)]
    fresh = [k for k in cands if k not in last]
    return fresh[0] if fresh else min(cands, key=lambda x: last.get(x, ""))


def replace_kanji(v, history_path, taken):
    """Same video with another kanji (used when a video failed its checks)."""
    k = pick_kanji(v["format"], v["level"], read_history(history_path), taken)
    return dict(v, kanji=k)


def day_formats(R, d):
    """The 5 formats of day d from the recipe weights (smooth weighted round robin, the same every time for a day)."""
    FORMATS = RC.all_formats()
    W = {f: float(R[f]["weight"]) for f in FORMATS if f in R and R[f]["weight"] > 0}
    tot, got, seq = sum(W.values()), {f: 0.0 for f in W}, []
    cur = {f: 0.0 for f in W}
    for _ in range((d + 1) * 5):
        for f in W: cur[f] += W[f]
        best = max(W, key=lambda f: (cur[f], -FORMATS.index(f)))
        cur[best] -= tot; seq.append(best)
    return seq[d * 5:(d + 1) * 5]


def for_date(date, R=None, history_path=None):
    R = R or RC.load(None)[0]
    d = max(0, (date - START).days)
    last = read_history(history_path)
    taken = set()
    T = tracks(); ctas = sorted(R["settings"]["cta"])
    fmts = day_formats(R, d)
    order_seen = {}
    vids = []
    for i, fmt in enumerate(fmts):
        L = PATTERN[(i - d) % 5]
        pool = level_pool(L)
        k = pick_kanji(fmt, L, last, taken)
        taken.add(k)
        n = order_seen.get(fmt, 0); order_seen[fmt] = n + 1
        hook = RC.pick_hook(R, fmt, d + n)   # odd/even alternates by day, so a test hook runs every other day even for a once-a-day format
        v = {"format": fmt, "level": L, "kanji": k, "track": T[(d * 5 + i) % len(T)], "ending": ENDINGS[(i + d) % 5],
             "cta": ctas[(i + 3 * d) % len(ctas)], "logo": LOGOS[(i + d) % 3], "seed": d * 5 + i, "hook": hook}
        vids.append(v)
    order, left = [], vids[:]
    for L in POST_ORDER:
        v = next(x for x in left if x["level"] == L); left.remove(v); order.append(v)
    # The agent's daily plan (agent/plan/<date>.json): a new angle for every video – its own format, hook, caption, closing line.
    entries, perr = RC.load_plan(R, date)
    R["_plan_errors"] = perr
    for j, p in enumerate(entries[:len(order)]):
        v = order[j]
        if p.get("format") and p["format"] != v["format"]:
            fmt = p["format"]
            if any(eligible(fmt, k) for k in level_pool(v["level"])):
                taken.discard(v["kanji"]); k = pick_kanji(fmt, v["level"], last, taken); taken.add(k)
                v.update(format=fmt, kanji=k, hook=RC.pick_hook(R, fmt, d))
            else:
                perr.append(f"plan videos[{j}]: {fmt} has no {v['level']} kanji – kept {v['format']}")
        if p.get("kanji"):          # a pinned kanji: only if it has this video's level, fits the format and isn't used today
            k = p["kanji"]
            if k in C.db()["by"] and C.E(k)["level"] == v["level"] and eligible(v["format"], k) and k not in taken - {v["kanji"]}:
                taken.discard(v["kanji"]); taken.add(k); v["kanji"] = k
            else:
                perr.append(f"plan videos[{j}]: kanji {k} doesn't fit ({v['level']}, {v['format']}) – using {v['kanji']}")
        if p.get("hook"): v["hook"] = p["hook"]
        if p.get("track"):
            if p["track"] in tracks(): v["track"] = p["track"]
            else: perr.append(f"plan videos[{j}]: track '{p['track']}' is not in the music folder – using {v['track']}")
        for key in ("caption", "hashtags", "cta_text", "script"):
            if p.get(key): v[key] = p[key]
        v["planned"] = True
    return order


if __name__ == "__main__":
    # python3 planner.py <agent dir> [days] [first date]: the plan from today (or the first date) on, with recipe and plan problems
    import sys
    agent = sys.argv[1] if len(sys.argv) > 1 else None
    R, errs = RC.load(agent)
    for e in errs: print("recipe:", e)
    hist = os.path.join(agent, "maker-output", "logs", "made_v2.csv") if agent else None
    first = dt.date.fromisoformat(sys.argv[3]) if len(sys.argv) > 3 else dt.date.today()
    for n in range(int(sys.argv[2]) if len(sys.argv) > 2 else 7):
        day = first + dt.timedelta(n)
        vids = for_date(day, R, hist)
        for e in R.get("_plan_errors", []): print("plan:", e)
        print(day, " | ".join(f'{v["level"]} {v["format"]:<11} {v["kanji"]} {v["hook"]["id"]}' for v in vids))
