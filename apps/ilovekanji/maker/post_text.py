"""Release page layout for one video (no dependencies)."""


def post_block(n, file, caps, sug, backup, length=None):
    """One video: (its length, to find it in the phone's gallery) a copy box (caption + hashtags) per platform, then the sound."""
    out = [f"## Video {n}", f"`{file}`", ""]
    if length: out += [f"### ⏱ {length}", ""]
    for name, cap, tags in caps:
        out += [f"**{name}**", "```text", cap, "", tags, "```", ""]
    out += [f"🎵 Sound: {sug}  ", f"Backup: {backup}", ""]
    return "\n".join(out)
