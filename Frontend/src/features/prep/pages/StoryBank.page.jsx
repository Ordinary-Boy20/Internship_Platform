import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getPrepCatalogAPI, listStoriesAPI, createStoryAPI, updateStoryAPI, deleteStoryAPI } from "../services/prep.api";
import { getErrorMessage } from "../../services/api";
import "../story.scss";

const EMPTY = { title: "", situation: "", task: "", action: "", result: "", learning: "", tags: [] };

const FIELDS = [
    { key: "situation", label: "Situation", hint: "When and where was this? What was going on?", rows: 2 },
    { key: "task", label: "Task", hint: "What was your role or the goal you had to meet?", rows: 2 },
    { key: "action", label: "Action", hint: "What did you do? Say \"I\", be specific, give 2 or 3 steps.", rows: 3 },
    { key: "result", label: "Result", hint: "What happened in the end? Add a number if you can (time saved, rank, %).", rows: 2 },
    { key: "learning", label: "Learning", hint: "What did you learn, or what do you do differently now?", rows: 2 },
];

const TAG_LABEL = {
    teamwork: "Teamwork", leadership: "Leadership", failure: "Failure", conflict: "Conflict",
    pressure: "Pressure", learning: "Learning fast", initiative: "Initiative", project: "Project",
};

// Gentle checks so each story is ready to tell. These are hints, not rules.
function storyChecks(story) {
    return [
        { ok: story.situation.trim().length > 0, text: "Sets the scene" },
        { ok: story.task.trim().length > 0, text: "States your role or goal" },
        { ok: /\bi\b/i.test(story.action), text: "Action says what you did (uses \"I\")" },
        { ok: /\d/.test(story.result), text: "Result has a number or measurable outcome" },
        { ok: story.learning.trim().length > 0, text: "Ends with what you learned" },
        { ok: story.tags.length > 0, text: "Tagged, so it shows up for matching questions" },
    ];
}

const StoryBank = () => {
    const [stories, setStories] = useState([]);
    const [tags, setTags] = useState([]);
    const [form, setForm] = useState(EMPTY);
    const [editingId, setEditingId] = useState(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        Promise.all([listStoriesAPI(), getPrepCatalogAPI()])
            .then(([list, catalog]) => {
                setStories(list);
                setTags(catalog.storyTags || []);
            })
            .catch((err) => setError(getErrorMessage(err, "Could not load your stories")));
    }, []);

    const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
    const toggleTag = (tag) => setForm((prev) => ({
        ...prev,
        tags: prev.tags.includes(tag) ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag],
    }));

    const startEdit = (story) => {
        setEditingId(story._id);
        setForm({ ...EMPTY, ...story, tags: story.tags || [] });
        setMessage("");
        setError("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const resetForm = () => {
        setEditingId(null);
        setForm(EMPTY);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage("");
        setError("");
        const payload = { title: form.title, situation: form.situation, task: form.task, action: form.action, result: form.result, learning: form.learning, tags: form.tags };
        try {
            if (editingId) {
                const saved = await updateStoryAPI(editingId, payload);
                setStories((prev) => prev.map((s) => (s._id === editingId ? saved : s)));
                setMessage("Story updated");
            } else {
                const saved = await createStoryAPI(payload);
                setStories((prev) => [saved, ...prev]);
                setMessage("Story saved");
            }
            resetForm();
        } catch (err) {
            setError(getErrorMessage(err, "Could not save the story"));
        } finally {
            setBusy(false);
        }
    };

    const handleDelete = async (story) => {
        if (!window.confirm(`Delete the story "${story.title}"? This cannot be undone.`)) return;
        setError("");
        try {
            await deleteStoryAPI(story._id);
            setStories((prev) => prev.filter((s) => s._id !== story._id));
            if (editingId === story._id) resetForm();
            setMessage("Story deleted");
        } catch (err) {
            setError(getErrorMessage(err, "Could not delete the story"));
        }
    };

    const checks = storyChecks(form);
    const usedTags = new Set(stories.flatMap((s) => s.tags || []));
    const missingTags = tags.filter((t) => !usedTags.has(t));

    return (
        <main className="story-page">
            <header className="story-header">
                <div>
                    <h1>My story bank</h1>
                    <p className="muted">
                        Write 6 to 8 real stories once, in STAR form. Behavioural questions such as "Tell me about a failure" show the stories that fit, so you never start from zero.
                    </p>
                </div>
                <Link to="/student/prep" className="story-link">Back to practice</Link>
            </header>

            {message && <p className="alert alert--success">{message}</p>}
            {error && <p className="alert alert--error">{error}</p>}

            <div className="story-layout">
                <form className="story-card story-form" onSubmit={handleSubmit}>
                    <h2>{editingId ? "Edit story" : "Add a story"}</h2>
                    <label>
                        Title
                        <input type="text" value={form.title} maxLength={100} onChange={(e) => setField("title", e.target.value)}
                            placeholder="Short name, e.g. Power supply failed before the demo" />
                    </label>
                    {FIELDS.map((field) => (
                        <label key={field.key}>
                            {field.label}
                            <span className="story-hint">{field.hint}</span>
                            <textarea rows={field.rows} value={form[field.key]} maxLength={field.key === "action" ? 1500 : 1000}
                                onChange={(e) => setField(field.key, e.target.value)} />
                        </label>
                    ))}
                    <fieldset className="story-tags">
                        <legend>What kind of story is it?</legend>
                        {tags.map((tag) => (
                            <button key={tag} type="button" aria-pressed={form.tags.includes(tag)}
                                className={`story-tag ${form.tags.includes(tag) ? "is-on" : ""}`} onClick={() => toggleTag(tag)}>
                                {TAG_LABEL[tag] || tag}
                            </button>
                        ))}
                    </fieldset>

                    <ul className="story-checks" aria-label="Story checklist">
                        {checks.map((c) => (
                            <li key={c.text} className={c.ok ? "is-ok" : ""}>
                                <span aria-hidden="true">{c.ok ? "✓" : "○"}</span> {c.text}
                            </li>
                        ))}
                    </ul>

                    <div className="story-actions">
                        <button type="submit" className="story-primary" disabled={busy || !form.title.trim()}>
                            {busy ? "Saving..." : editingId ? "Save changes" : "Save story"}
                        </button>
                        {editingId && <button type="button" className="story-secondary" onClick={resetForm}>Cancel</button>}
                    </div>
                </form>

                <section className="story-list" aria-label="Saved stories">
                    <h2>Saved stories ({stories.length})</h2>
                    {stories.length > 0 && missingTags.length > 0 && (
                        <p className="muted small">No story yet for: {missingTags.map((t) => TAG_LABEL[t] || t).join(", ")}.</p>
                    )}
                    {stories.length === 0 && (
                        <p className="muted">
                            No stories yet. Start with one project, one failure, one team experience and one time you led something.
                        </p>
                    )}
                    {stories.map((story) => (
                        <article key={story._id} className="story-card story-item">
                            <div className="story-item__head">
                                <h3>{story.title}</h3>
                                <div className="story-item__buttons">
                                    <button type="button" className="story-secondary" onClick={() => startEdit(story)}>Edit</button>
                                    <button type="button" className="story-danger" onClick={() => handleDelete(story)}>Delete</button>
                                </div>
                            </div>
                            {story.tags?.length > 0 && (
                                <p className="story-item__tags">{story.tags.map((t) => TAG_LABEL[t] || t).join(" · ")}</p>
                            )}
                            <details>
                                <summary>Read the story</summary>
                                <dl>
                                    {FIELDS.filter((f) => story[f.key]).map((f) => (
                                        <div key={f.key}><dt>{f.label}</dt><dd>{story[f.key]}</dd></div>
                                    ))}
                                </dl>
                            </details>
                        </article>
                    ))}
                </section>
            </div>
        </main>
    );
};

export default StoryBank;
