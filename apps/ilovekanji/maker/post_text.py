"""Release page layout for one video (no dependencies)."""


def post_block(n, file, caps, sug, backup):
    """One video: a copy box (caption + hashtags) per platform, then the sound."""
    out = [f"## Video {n}", f"`{file}`", ""]
    for name, cap, tags in caps:
        out += [f"**{name}**", "```text", cap, "", tags, "```", ""]
    out += [f"🎵 Sound: {sug}  ", f"Backup: {backup}", ""]
    return "\n".join(out)
