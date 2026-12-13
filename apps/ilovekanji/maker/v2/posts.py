"""Post captions (TikTok + Instagram) from the agent's caption templates, filled with the app content."""
import re
import content as C


def values(v):
    k = v["kanji"]; e = C.E(k); w = C.word_of(e)
    return {"kanji": k, "meaning": C.short_meaning(e).lower(), "level": v["level"], "reading": e.get("spoken", ""),
            "word": w["jp"], "word_reading": w["reading"], "word_meaning": w["meaning"],
            "parts": " + ".join(f"{p['glyph']} {p['word']}" for p in C.parts(k)) if C.db()["parts"].get(k) else k,
            "tip": C.why(k), "cards": " ".join(v.get("cards", [k])[:5]), **_short(v, k, e, w)}


def _short(v, k, e, w):
    """The short placeholders of the skits ({K} {M} {A} {B} {AM} {BM} {W} {WR} {WM} {L}), also usable in captions."""
    ps = C.parts(k) if C.db()["parts"].get(k) else []
    a = ps[0] if ps else {"glyph": k, "meaning": ""}; b = ps[1] if len(ps) > 1 else {"glyph": k, "meaning": ""}
    return {"K": k, "M": C.short_meaning(e).lower(), "A": a["glyph"], "B": b["glyph"], "AM": a["meaning"], "BM": b["meaning"],
            "W": w["jp"], "WR": w["reading"], "WM": w["meaning"], "L": v["level"]}


# Audio credit line for the app's Japanese recordings – NOT added to captions (owner, 2026-12-07: captions are only the
# message + hashtags). Kept here in case it is wanted on a credits page.
AUDIO_CREDIT = "🔊 Japanese audio: Tofugu & WaniKani (CC BY-SA 4.0) · Kanji alive (CC BY 4.0) · VOICEVOX:四国めたん · Lingua Libre (CC BY 4.0)"


def captions(v, R, n=0, seen=None):
    """[(platform name, caption, hashtags)].
    Order: the agent's own caption for this video > the format's caption(v, plat) built from the video's script >
    the recipe's templates (rotating with n). `seen` = captions already used today: a caption is never used twice in
    one day (the poster treats a repeated caption as "already posted" and would skip the video)."""
    import extras
    r, vals = R[v["format"]], values(v)
    mod = extras.discover().get(v["format"])
    out = []
    for plat, name in (("tiktok", "TikTok"), ("instagram", "Instagram")):
        own = (v.get("caption") or {}).get(plat)          # the agent's daily plan: this video's own caption
        if not own and mod is not None and hasattr(mod, "caption"):
            try: own = mod.caption(v, plat)
            except Exception: own = None
        tl = [own] if own else r["caption"][plat]
        fill = lambda t: re.sub(r"\{(\w+)\}", lambda m: str(vals.get(m.group(1), m.group(0))), t)
        cap = fill(tl[n % len(tl)])
        if seen is not None:
            k = 1
            while cap.strip() in seen and k < len(tl):            # another template first
                cap = fill(tl[(n + k) % len(tl)]); k += 1
            if cap.strip() in seen:                                 # last resort: name this video's kanji
                cap = cap.rstrip() + f"\n\nToday's kanji: {vals['kanji']} ({vals['meaning']})"
            seen.add(cap.strip())
        tags = (v.get("hashtags") or {}).get(plat) or r["hashtags"][plat]
        out.append((name, cap, " ".join(tags)))
    return out
