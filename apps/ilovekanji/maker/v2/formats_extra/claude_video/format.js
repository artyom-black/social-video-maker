// claude_video: the real code of each video is the agent's video.js (apps/ilovekanji/videos/<date>/<n>/ in the agent repo).
// The maker loads that file instead of this one. This stand-in only runs if a video has no video.js.
FORMATS["claude_video"] = () => { throw new Error("claude_video: this video has no video.js"); };
