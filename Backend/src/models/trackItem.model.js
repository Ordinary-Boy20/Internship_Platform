const mongoose = require("mongoose");

// Career track questions that cannot live in the public repository, such as company papers.
// They are loaded from Backend/private with `npm run tracks:load`.
const trackItemSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    track: { type: String, required: true },
    module: { type: String, required: true },
    kind: { type: String, enum: ["mcq", "open", "sql", "code"], required: true },
    topic: String,
    text: { type: String, required: true },
    options: [String],
    answer: { type: Number, default: -1 },
    explanation: String,
    note: String,
    solution: String,
    // SQL questions: { setup, ordered, columns }
    sql: mongoose.Schema.Types.Mixed,
    order: { type: Number, default: 0 },
});

trackItemSchema.index({ track: 1, module: 1, order: 1 });

module.exports = mongoose.model("TrackItem", trackItemSchema);
