const fs = require("fs");
const path = require("path");
const { TRACKS } = require("./catalog");
const { parseItems } = require("../../utils/itemFormat");

const CONTENT = path.join(__dirname, "content");

// Questions that ship with the code, read once at start
const ITEMS = TRACKS.flatMap((track) => track.groups.flatMap((g) => g.modules).flatMap((m) => {
    const file = path.join(CONTENT, `${track.key}-${m.key}.txt`);
    return fs.existsSync(file)
        ? parseItems(fs.readFileSync(file, "utf8"), { track: track.key, module: m.key, shuffle: true })
        : [];
}));

module.exports = { TRACKS, ITEMS };
