// Plain rules for the student's saved practice videos. No browser storage here, so they can be tested on their own.
export const MAX_VIDEO_BYTES = 300 * 1024 * 1024;
const VIDEO_NAME = /\.(mp4|m4v|mov|webm|mkv|3gp)$/i;

export const sizeText = (bytes) => {
    const mb = (Number(bytes) || 0) / (1024 * 1024);
    if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
    return mb >= 10 ? `${Math.round(mb)} MB` : `${mb < 0.1 && bytes > 0 ? "0.1" : mb.toFixed(1)} MB`;
};

// Why a chosen file cannot be saved, or "" when it can. `free` is the space the browser says is left, if it says.
export const videoProblem = (file, free = Infinity) => {
    if (!file || !file.size) return "That file is empty. Choose another video.";
    if (!(file.type || "").startsWith("video/") && !VIDEO_NAME.test(file.name || "")) return "That is not a video file.";
    if (file.size > MAX_VIDEO_BYTES) return `That video is ${sizeText(file.size)}. The limit is ${sizeText(MAX_VIDEO_BYTES)}: record a shorter one or a lower quality.`;
    if (file.size > free) return "There is not enough space left in this browser. Delete a video below and try again.";
    return "";
};

// A name for the downloaded copy that every operating system accepts
export const videoFileName = (video) => {
    const type = video.type || "";
    const ext = type.includes("webm") ? "webm" : type.includes("quicktime") ? "mov" : type.includes("matroska") ? "mkv" : "mp4";
    const words = String(video.title || "").replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 50).replace(/-+$/, "");
    return `${video.day}-${words || "practice"}.${ext}`;
};

export const newestFirst = (videos) => [...videos].sort((a, b) => b.createdAt - a.createdAt);
