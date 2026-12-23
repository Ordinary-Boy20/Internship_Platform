const fs = require("fs");
const path = require("path");
const { TRACKS } = require("./catalog");
const { parseItems, parseLessons } = require("../../utils/itemFormat");
const { withLectures } = require("./lectures");

const CONTENT = path.join(__dirname, "content");

// Questions that ship with the code, read once at start
const ITEMS = TRACKS.flatMap((track) => track.groups.flatMap((g) => g.modules).flatMap((m) => {
    const file = path.join(CONTENT, `${track.key}-${m.key}.txt`);
    return fs.existsSync(file)
        ? parseItems(fs.readFileSync(file, "utf8"), { track: track.key, module: m.key, shuffle: true })
        : [];
}));

// Lessons exist section by section: lessons/<track>-<module>.js, or .txt in the plain-text format
const textLessons = new Map();
const baseLessons = (track, module) => {
    const file = path.join(__dirname, "lessons", `${track}-${module}`);
    if (fs.existsSync(`${file}.js`)) return require(`${file}.js`);
    if (!textLessons.has(file)) textLessons.set(file, fs.existsSync(`${file}.txt`) ? parseLessons(fs.readFileSync(`${file}.txt`, "utf8")) : []);
    return textLessons.get(file);
};

const lessonsFor = (track, module) => withLectures(track, module, baseLessons(track, module));

// A mentor roadmap is optional per track: roadmaps/<track>.js
const roadmapFor = (track) => {
    const file = path.join(__dirname, "roadmaps", `${track}.js`);
    return TRACKS.some((t) => t.key === track) && fs.existsSync(file) ? require(file) : null;
};

module.exports = { TRACKS, ITEMS, lessonsFor, roadmapFor };
