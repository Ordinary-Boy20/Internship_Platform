// Career track questions are written as plain text so they are easy to read and correct:
//
//   @Q Topic            a new question
//   question text       ``` fences keep code exactly as typed
//   - wrong option
//   + right option      a question with no options is an open (interview) question
//   = explanation, or the model answer of an open question
//   ! note shown with the explanation
const crypto = require("crypto");

const hash = (text) => crypto.createHash("sha1").update(text).digest("hex");

function parseBlock(topic, body) {
    const stem = [];
    const options = [];
    const explanation = [];
    const note = [];
    let answer = -1;
    let inCode = false;

    for (const line of body.split("\n")) {
        if (line.startsWith("```")) {
            inCode = !inCode;
            stem.push(line);
        } else if (inCode) stem.push(line);
        else if (/^[-+] /.test(line)) {
            if (line.startsWith("+")) answer = options.length;
            options.push(line.slice(2).trim());
        } else if (line.startsWith("= ")) explanation.push(line.slice(2).trim());
        else if (line.startsWith("! ")) note.push(line.slice(2).trim());
        else stem.push(line);
    }

    const text = stem.join("\n").trim();
    if (!text) throw new Error(`A question under "${topic}" has no text`);
    if (options.length && answer < 0) throw new Error(`No correct option marked: ${text.slice(0, 60)}`);
    return {
        kind: options.length ? "mcq" : "open",
        topic, text, options, answer,
        explanation: explanation.join("\n"),
        note: note.join(" "),
    };
}

// `shuffle` reorders options in a fixed way per question, so the right one is not always in the same place
function parseItems(source, { track, module, shuffle = false }) {
    const parts = source.replace(/\r\n/g, "\n").split(/^@Q[ \t]*(.*)$/m).slice(1);
    const items = [];
    for (let i = 0; i < parts.length; i += 2) {
        const item = parseBlock(parts[i].trim(), parts[i + 1]);
        item.key = `${track}:${module}:${hash(item.text + item.options.join("|")).slice(0, 12)}`;
        if (shuffle && item.options.length) {
            const right = item.options[item.answer];
            item.options = [...item.options].sort((a, b) => hash(item.key + a).localeCompare(hash(item.key + b)));
            item.answer = item.options.indexOf(right);
        }
        items.push({ ...item, track, module, order: items.length });
    }
    return items;
}



// Lessons can be plain text too, so they are easy to read and correct:
//
//   @L id | Title | Topic; Topic      a new lesson; the topics are question topics
//   v videoId | title | channel | language | minutes
//   - Term: explanation               a key point
//   > a line of the worked example    (">" alone is a blank line)
//   t a task      e what to expect from the tasks
//   m a common mistake                a the interview question
//   h Heading for the example         "Worked example" if left out
function parseLessons(source) {
    return source.replace(/\r\n/g, "\n").split(/^@L /m).slice(1).map((block) => {
        const [head, ...lines] = block.split("\n");
        const [id, title, topics] = head.split("|").map((part) => part.trim());
        const lesson = { id, title, topics: (topics || "").split(";").map((t) => t.trim()).filter(Boolean), videos: [], points: [], tasks: [], mistakes: [], expect: "", ask: "" };
        const worked = [];
        let heading = "Worked example";

        for (const line of lines) {
            const mark = line.slice(0, 1);
            const text = line.slice(2);
            if (mark === ">") worked.push(text);
            else if (mark === "v") {
                const [videoId, name, channel, language, minutes] = text.split("|").map((part) => part.trim());
                lesson.videos.push({ id: videoId, title: name, channel, language, minutes: Number(minutes) });
            } else if (mark === "-") {
                const at = text.indexOf(": ");
                lesson.points.push([text.slice(0, at), text.slice(at + 2)]);
            } else if (mark === "t") lesson.tasks.push(text);
            else if (mark === "e") lesson.expect = text;
            else if (mark === "m") lesson.mistakes.push(text);
            else if (mark === "a") lesson.ask = text;
            else if (mark === "h") heading = text;
            else if (line.trim()) throw new Error(`Lesson ${id}: cannot read "${line}"`);
        }

        if (!id || !title || !lesson.topics.length || !lesson.points.length || !lesson.ask) throw new Error(`Lesson ${id || title} is incomplete`);
        lesson.example = { title: heading, code: worked.join("\n") };
        if (!lesson.tasks.length) delete lesson.tasks;
        return lesson;
    });
}

module.exports = { parseItems, hash, parseLessons };
