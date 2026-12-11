import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    getPrepCatalogAPI, extractExperienceAPI, saveExperienceAPI, listExperiencesAPI, getExperienceAPI, deleteExperienceAPI,
} from "../services/prep.api";
import { getErrorMessage } from "../../services/api";
import "../experiences.scss";

const TRACK_LABEL = { core: "Core", tech: "Tech", hr: "HR" };
const SOURCES = ["My own interview", "A senior", "Reddit", "GeeksforGeeks", "LinkedIn", "Glassdoor", "Other"];
const EMPTY_FORM = { company: "", role: "", year: String(new Date().getFullYear()), source: "A senior", text: "" };
const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED = /\.(pdf|jpe?g|png|webp|bmp)$/i;
const formatSize = (bytes) => (bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`);
let nextKey = 1;
const withKey = (q) => ({ key: nextKey++, keep: true, notes: "", ...q, topic: q.topic || "" });

const Experiences = () => {
    const [topicsByTrack, setTopicsByTrack] = useState({ core: [], tech: [], hr: [] });
    const [form, setForm] = useState(EMPTY_FORM);
    const [found, setFound] = useState(null);
    const [saved, setSaved] = useState([]);
    const [open, setOpen] = useState({});
    const [files, setFiles] = useState([]);
    const [dragging, setDragging] = useState(false);
    const [fileNotes, setFileNotes] = useState([]);
    const fileInputRef = useRef(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        getPrepCatalogAPI().then((c) => setTopicsByTrack(c.topicsByTrack)).catch(() => {});
        listExperiencesAPI().then(setSaved).catch(() => {});
    }, []);

    const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

    // Adds dropped or picked files, skipping unsupported, oversized and duplicate ones
    const addFiles = (list) => {
        const next = [...files];
        const problems = [];
        Array.from(list || []).forEach((file) => {
            if (!ACCEPTED.test(file.name)) problems.push(`${file.name}: only PDF and image files can be read`);
            else if (file.size > MAX_FILE_BYTES) problems.push(`${file.name}: larger than 5 MB`);
            else if (next.some((f) => f.name === file.name && f.size === file.size)) return;
            else if (next.length >= MAX_FILES) problems.push(`${file.name}: up to ${MAX_FILES} files at a time`);
            else next.push(file);
        });
        setFiles(next);
        setError(problems.join(". "));
    };
    const removeFile = (index) => setFiles((prev) => prev.filter((_, i) => i !== index));

    const onDrop = (e) => {
        e.preventDefault();
        setDragging(false);
        addFiles(e.dataTransfer.files);
    };
    const updateQuestion = (key, patch) => setFound((prev) => prev.map((q) => (q.key === key ? { ...q, ...patch } : q)));

    const handleFind = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        setMessage("");
        try {
            const data = await extractExperienceAPI(form.text, form.company, files);
            // The text read from files joins the pasted text, so it is kept with the experience
            setField("text", data.text);
            setFiles([]);
            setFileNotes(data.files || []);
            setFound(data.questions.map(withKey));
            if (data.questions.length === 0) setError("No questions were found. Add them by hand below, one per box.");
        } catch (err) {
            setError(getErrorMessage(err, "Could not read the experience"));
        } finally {
            setBusy(false);
        }
    };

    const kept = (found || []).filter((q) => q.keep);
    const missingTopic = kept.some((q) => !q.topic || !q.text.trim());

    const handleSave = async () => {
        setBusy(true);
        setError("");
        setMessage("");
        try {
            const data = await saveExperienceAPI({
                company: form.company,
                role: form.role,
                year: form.year,
                source: form.source,
                text: form.text,
                questions: kept.map((q) => ({ text: q.text.trim(), track: q.track, topic: q.topic, notes: q.notes })),
            });
            setMessage(`Added ${data.added} question(s) to your practice${data.skipped ? `, skipped ${data.skipped} you already had` : ""}.`);
            setSaved((prev) => [data.experience, ...prev]);
            setFound(null);
            setFileNotes([]);
            setForm(EMPTY_FORM);
        } catch (err) {
            setError(getErrorMessage(err, "Could not save the experience"));
        } finally {
            setBusy(false);
        }
    };

    const toggleOpen = async (exp) => {
        if (open[exp._id]) {
            setOpen((prev) => ({ ...prev, [exp._id]: null }));
            return;
        }
        try {
            const data = await getExperienceAPI(exp._id);
            setOpen((prev) => ({ ...prev, [exp._id]: data.questions }));
        } catch (err) {
            setError(getErrorMessage(err, "Could not open the experience"));
        }
    };

    const handleDelete = async (exp) => {
        if (!window.confirm(`Delete the ${exp.company} experience? Its ${exp.questionCount} question(s) and your answers to them will be removed. This cannot be undone.`)) return;
        setError("");
        try {
            await deleteExperienceAPI(exp._id);
            setSaved((prev) => prev.filter((x) => x._id !== exp._id));
            setMessage("Experience deleted");
        } catch (err) {
            setError(getErrorMessage(err, "Could not delete the experience"));
        }
    };

    return (
        <main className="exp-page">
            <header className="exp-header">
                <div>
                    <h1>Interview experiences</h1>
                    <p className="muted">
                        Paste a real interview write-up: your own notes, a senior's account, or a post from Reddit, GeeksforGeeks or LinkedIn. The questions are pulled out, you check them, and they join your practice and mock interviews.
                    </p>
                </div>
                <Link to="/student/prep" className="exp-link">Back to practice</Link>
            </header>

            {message && <p className="alert alert--success">{message}</p>}
            {error && <p className="alert alert--error">{error}</p>}

            {!found && (
                <form className="exp-card exp-form" onSubmit={handleFind}>
                    <div className="exp-row">
                        <label>Company<input type="text" value={form.company} maxLength={100} onChange={(e) => setField("company", e.target.value)} placeholder="e.g. Tata Power" required /></label>
                        <label>Role<input type="text" value={form.role} maxLength={100} onChange={(e) => setField("role", e.target.value)} placeholder="e.g. Graduate Engineer Trainee" /></label>
                        <label>Year<input type="number" min={2000} max={2100} value={form.year} onChange={(e) => setField("year", e.target.value)} /></label>
                        <label>Source
                            <select value={form.source} onChange={(e) => setField("source", e.target.value)}>
                                {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </label>
                    </div>
                    <div
                        className={`exp-drop ${dragging ? "is-dragging" : ""}`}
                        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={onDrop}
                    >
                        <p><strong>Drop PDFs or photos here</strong></p>
                        <p className="exp-hint">Screenshots of posts, photos of handwritten notes, or a PDF of a write-up. Up to {MAX_FILES} files, 5 MB each. Read on the server and not stored.</p>
                        <button type="button" className="exp-secondary" onClick={() => fileInputRef.current?.click()}>Choose files</button>
                        <input ref={fileInputRef} type="file" multiple hidden accept=".pdf,.jpg,.jpeg,.png,.webp,.bmp,application/pdf,image/*"
                            onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                    </div>
                    {files.length > 0 && (
                        <ul className="exp-files" aria-label="Files to read">
                            {files.map((file, i) => (
                                <li key={`${file.name}-${file.size}`}>
                                    <span className="exp-file-kind">{/\.pdf$/i.test(file.name) ? "PDF" : "Photo"}</span>
                                    <span className="exp-file-name">{file.name}</span>
                                    <span className="muted small">{formatSize(file.size)}</span>
                                    <button type="button" className="exp-remove" onClick={() => removeFile(i)} aria-label={`Remove ${file.name}`}>Remove</button>
                                </li>
                            ))}
                        </ul>
                    )}
                    <label>
                        Or paste the text
                        <span className="exp-hint">Lines with questions, numbered lists and "they asked me about..." are picked up. Leave out other people's names and contact details.</span>
                        <textarea rows={8} value={form.text} maxLength={20000} onChange={(e) => setField("text", e.target.value)} />
                    </label>
                    <button type="submit" className="exp-primary" disabled={busy || !form.company.trim() || (files.length === 0 && form.text.trim().length < 40)}>
                        {busy ? (files.length ? "Reading files..." : "Reading...") : "Find questions"}
                    </button>
                    {busy && files.some((f) => !/\.pdf$/i.test(f.name)) && <p className="muted small">Reading text from photos takes a few seconds each.</p>}
                </form>
            )}

            {found && (
                <section className="exp-card">
                    <div className="exp-review-head">
                        <h2>Check the questions ({kept.length} kept)</h2>
                        <button type="button" className="exp-secondary" onClick={() => setFound(null)}>Back to the text</button>
                    </div>
                    <p className="muted small">Fix the wording, untick anything that is not a question, and pick a topic where it is empty. Add notes on what the interviewer expected if you know.</p>
                    {fileNotes.length > 0 && (
                        <ul className="exp-file-notes">
                            {fileNotes.map((f) => (
                                <li key={f.name} className={f.warning ? "has-warning" : ""}>
                                    {f.name}: {f.warning || `read ${f.characters} characters`}
                                </li>
                            ))}
                        </ul>
                    )}
                    {form.text && (
                        <details className="exp-read-text">
                            <summary>Show all the text that was read</summary>
                            <pre>{form.text}</pre>
                        </details>
                    )}
                    <ol className="exp-questions">
                        {found.map((q) => (
                            <li key={q.key} className={q.keep ? "" : "is-off"}>
                                <label className="exp-keep"><input type="checkbox" checked={q.keep} onChange={(e) => updateQuestion(q.key, { keep: e.target.checked })} /> Keep</label>
                                <input type="text" className="exp-qtext" value={q.text} maxLength={300} aria-label="Question" onChange={(e) => updateQuestion(q.key, { text: e.target.value })} />
                                <div className="exp-qmeta">
                                    <select value={q.track} aria-label="Track" onChange={(e) => updateQuestion(q.key, { track: e.target.value, topic: "" })}>
                                        {Object.keys(TRACK_LABEL).map((t) => <option key={t} value={t}>{TRACK_LABEL[t]}</option>)}
                                    </select>
                                    <select value={q.topic} aria-label="Topic" className={q.keep && !q.topic ? "is-missing" : ""} onChange={(e) => updateQuestion(q.key, { topic: e.target.value })}>
                                        <option value="">Choose a topic</option>
                                        {(topicsByTrack[q.track] || []).map((t) => <option key={t} value={t}>{t}</option>)}
                                    </select>
                                </div>
                                <details>
                                    <summary>{q.notes ? "Notes added" : "Add notes (optional)"}</summary>
                                    <textarea rows={2} value={q.notes} maxLength={1500} placeholder="What the interviewer expected, or a hint for your answer"
                                        onChange={(e) => updateQuestion(q.key, { notes: e.target.value })} />
                                </details>
                            </li>
                        ))}
                    </ol>
                    <button type="button" className="exp-secondary" onClick={() => setFound((prev) => [...prev, withKey({ text: "", track: "core", topic: "" })])}>Add a question</button>
                    {missingTopic && <p className="exp-warn">Every kept question needs text and a topic.</p>}
                    <button type="button" className="exp-primary" onClick={handleSave} disabled={busy || kept.length === 0 || missingTopic}>
                        {busy ? "Saving..." : `Add ${kept.length} question(s) to my practice`}
                    </button>
                </section>
            )}

            <section className="exp-card">
                <h2>Saved experiences ({saved.length})</h2>
                {saved.length === 0 && <p className="muted small">None yet. Ask seniors who interviewed at your target companies, or search "[company] interview experience" on GeeksforGeeks and Reddit.</p>}
                <ul className="exp-list">
                    {saved.map((exp) => (
                        <li key={exp._id}>
                            <div className="exp-list__head">
                                <div>
                                    <strong>{exp.company}</strong>{exp.role ? ` · ${exp.role}` : ""}{exp.year ? ` · ${exp.year}` : ""}
                                    <p className="muted small">{exp.source || "Source not given"} · {exp.questionCount} question(s) · added {new Date(exp.createdAt).toLocaleDateString()}</p>
                                </div>
                                <div className="exp-list__buttons">
                                    {exp.companySlug && <Link className="exp-secondary" to={`/student/prep?company=${exp.companySlug}`}>Practise</Link>}
                                    <button type="button" className="exp-secondary" onClick={() => toggleOpen(exp)}>{open[exp._id] ? "Hide" : "Questions"}</button>
                                    <button type="button" className="exp-danger" onClick={() => handleDelete(exp)}>Delete</button>
                                </div>
                            </div>
                            {open[exp._id] && (
                                <ul className="exp-saved-questions">
                                    {open[exp._id].map((q) => <li key={q._id}>{q.text} <span className="muted small">({TRACK_LABEL[q.track]} · {q.topic})</span></li>)}
                                </ul>
                            )}
                        </li>
                    ))}
                </ul>
                <p className="muted small">Your questions show up under their topic on the Practice page, marked "yours", and can come up in mock interviews. Only you can see them.</p>
            </section>
        </main>
    );
};

export default Experiences;
