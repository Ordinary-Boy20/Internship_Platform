import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    importResumeAPI, listResumesAPI, getResumeAPI, createResumeAPI, updateResumeAPI, deleteResumeAPI, renderResumeAPI,
    aiResumeBulletsAPI,
} from "../services/prep.api";
import { getAiStatus } from "../../ai/services/ai.api";
import { getErrorMessage } from "../../services/api";
import "../resume.scss";

const SECTION_TYPES = [
    { type: "text", label: "Paragraph (summary, coursework)", title: "Professional Summary" },
    { type: "education", label: "Education", title: "Education" },
    { type: "experience", label: "Experience / leadership", title: "Experience" },
    { type: "projects", label: "Projects", title: "Projects" },
    { type: "skills", label: "Skills (label: values)", title: "Technical Skills" },
    { type: "list", label: "Bullet list (achievements, certifications)", title: "Achievements" },
];
const TYPE_LABEL = Object.fromEntries(SECTION_TYPES.map((t) => [t.type, t.label.split(" (")[0]]));

const NEW_ENTRY = {
    education: () => ({ institution: "", location: "", degree: "", score: "", dates: "" }),
    experience: () => ({ org: "", location: "", role: "", dates: "", bullets: [""] }),
    projects: () => ({ name: "", tech: "", dates: "", links: [{ label: "GitHub", url: "" }], bullets: [""] }),
    skills: () => ({ label: "", value: "" }),
};

function newSection(type) {
    const def = SECTION_TYPES.find((t) => t.type === type);
    if (type === "text") return { type, title: def.title, text: "" };
    if (type === "list") return { type, title: def.title, items: [""] };
    return { type, title: def.title, entries: [NEW_ENTRY[type]()] };
}

const BLANK = {
    title: "My resume",
    header: { name: "", headline: "", phone: "", email: "", location: "", links: [{ label: "LinkedIn", url: "" }, { label: "GitHub", url: "" }] },
    sections: ["text", "education", "projects", "skills", "experience", "list"].map(newSection),
};

const move = (arr, i, d) => {
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
};

const download = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Errors for blob requests arrive as a Blob; read the JSON message out of it
async function blobError(err, fallback) {
    const data = err?.response?.data;
    if (data instanceof Blob) {
        try { return JSON.parse(await data.text()).message || fallback; } catch { return fallback; }
    }
    return getErrorMessage(err, fallback);
}

// Opens the LaTeX source as a new Overleaf project (Overleaf's documented "open in Overleaf" form)
function openInOverleaf(tex, name) {
    const form = document.createElement("form");
    form.method = "post";
    form.action = "https://www.overleaf.com/docs";
    form.target = "_blank";
    const add = (key, value) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = value;
        form.appendChild(input);
    };
    add("encoded_snip", encodeURIComponent(tex));
    add("snip_name", name);
    add("engine", "pdflatex");
    document.body.appendChild(form);
    form.submit();
    form.remove();
}

const Field = ({ label, value, onChange, placeholder, wide, maxLength = 160 }) => (
    <label className={`rb-field ${wide ? "is-wide" : ""}`}>
        <span>{label}</span>
        <input value={value || ""} placeholder={placeholder} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
    </label>
);

const MoveButtons = ({ onUp, onDown, onRemove, label }) => (
    <span className="rb-move">
        <button type="button" onClick={onUp} aria-label={`Move ${label} up`} title="Move up">↑</button>
        <button type="button" onClick={onDown} aria-label={`Move ${label} down`} title="Move down">↓</button>
        <button type="button" className="rb-x" onClick={onRemove} aria-label={`Remove ${label}`} title="Remove">✕</button>
    </span>
);

// Editable list of single-line bullets
const Bullets = ({ items, onChange, label = "Bullet points", hint }) => (
    <div className="rb-bullets">
        <span className="rb-sub">{label}</span>
        {hint && <span className="rb-hint">{hint}</span>}
        {items.map((b, i) => (
            <div className="rb-bullet" key={i}>
                <span aria-hidden="true">•</span>
                <textarea rows={2} value={b} maxLength={400} aria-label={`${label} ${i + 1}`} onChange={(e) => {
                    const next = [...items]; next[i] = e.target.value; onChange(next);
                }} />
                <MoveButtons label={`point ${i + 1}`}
                    onUp={() => { const n = [...items]; move(n, i, -1); onChange(n); }}
                    onDown={() => { const n = [...items]; move(n, i, 1); onChange(n); }}
                    onRemove={() => onChange(items.filter((_, k) => k !== i))} />
            </div>
        ))}
        {items.length < (label === "Items" ? 12 : 8) && (
            <button type="button" className="rb-add" onClick={() => onChange([...items, ""])}>+ Add point</button>
        )}
    </div>
);

// Is AI switched on? Asked once per page load and shared by every entry.
let aiStatusPromise = null;
const useAiEnabled = () => {
    const [enabled, setEnabled] = useState(false);
    useEffect(() => {
        aiStatusPromise = aiStatusPromise || getAiStatus().catch(() => ({ enabled: false }));
        aiStatusPromise.then((s) => setEnabled(Boolean(s.enabled)));
    }, []);
    return enabled;
};

// Asks the AI for stronger wording of the points above it. Nothing changes until the student presses Use.
const AiBullets = ({ entry, name, onChange }) => {
    const enabled = useAiEnabled();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState(null);
    const bullets = entry.bullets.map((b) => b.trim()).filter(Boolean);
    if (!enabled) return null;

    const ask = async () => {
        setBusy(true); setError(""); setResult(null);
        try {
            setResult(await aiResumeBulletsAPI({ name, tech: entry.tech || "", bullets }));
        } catch (err) {
            setError(getErrorMessage(err, "The AI could not help right now"));
        } finally {
            setBusy(false);
        }
    };
    // Points may hold **bold** markers the server stripped before sending, so compare without them
    const plain = (text) => text.replace(/\*\*/g, "").trim();
    const use = (original, improved) => onChange(entry.bullets.map((b) => (plain(b) === original ? improved : b)));
    const useful = result?.points.filter((p) => p.improved) || [];

    return (
        <div className="rb-ai">
            <button type="button" className="rb-add" disabled={busy || bullets.length === 0} onClick={ask}>
                {busy ? "Thinking..." : "✨ Improve these points with AI"}
            </button>
            {error && <span className="rb-ai__err" role="alert">{error}</span>}
            {result && useful.length === 0 && <span className="rb-hint">The AI had no safe improvement. Your points are already clear, or it would have needed facts you did not write.</span>}
            {useful.map((p) => (
                <div className="rb-ai__item" key={p.original}>
                    <span className="rb-hint">Now: {p.original}</span>
                    <span className="rb-ai__new">Suggested: {p.improved}</span>
                    {p.hasPlaceholder && <span className="rb-hint">Replace the [brackets] with your real numbers, or delete them.</span>}
                    <button type="button" className="rb-add" onClick={() => use(p.original, p.improved)}>Use this</button>
                </div>
            ))}
            {result && useful.length > 0 && <span className="rb-hint">Written by AI ({result.model}). Check every point is true before you keep it.</span>}
        </div>
    );
};

const LinksEditor = ({ links, onChange, max }) => (
    <div className="rb-links">
        {links.map((l, i) => (
            <div className="rb-link" key={i}>
                <input value={l.label} placeholder="Label (GitHub)" maxLength={30} aria-label={`Link ${i + 1} label`}
                    onChange={(e) => { const n = links.map((x) => ({ ...x })); n[i].label = e.target.value; onChange(n); }} />
                <input value={l.url} placeholder="https://github.com/your-name" maxLength={300} aria-label={`Link ${i + 1} address`}
                    onChange={(e) => { const n = links.map((x) => ({ ...x })); n[i].url = e.target.value; onChange(n); }} />
                <button type="button" className="rb-x" onClick={() => onChange(links.filter((_, k) => k !== i))} aria-label={`Remove link ${i + 1}`}>✕</button>
            </div>
        ))}
        {links.length < max && (
            <button type="button" className="rb-add" onClick={() => onChange([...links, { label: "", url: "" }])}>+ Add link</button>
        )}
    </div>
);

function EntryFields({ type, entry, set }) {
    if (type === "education") {
        return (
            <div className="rb-grid">
                <Field label="Institution" value={entry.institution} onChange={(v) => set({ institution: v })} placeholder="National Institute of Technology Agartala" />
                <Field label="Location" value={entry.location} onChange={(v) => set({ location: v })} placeholder="Agartala, India" />
                <Field label="Degree / class" value={entry.degree} onChange={(v) => set({ degree: v })} placeholder="B.Tech, Electrical Engineering" />
                <Field label="Score" value={entry.score} onChange={(v) => set({ score: v })} placeholder="CGPA: 8.1" maxLength={40} />
                <Field label="Dates" value={entry.dates} onChange={(v) => set({ dates: v })} placeholder="Aug 2024 – Present" maxLength={40} />
            </div>
        );
    }
    if (type === "experience") {
        return (
            <>
                <div className="rb-grid">
                    <Field label="Organisation" value={entry.org} onChange={(v) => set({ org: v })} placeholder="Company, club or lab" />
                    <Field label="Location" value={entry.location} onChange={(v) => set({ location: v })} />
                    <Field label="Role" value={entry.role} onChange={(v) => set({ role: v })} placeholder="Summer Intern – Protection" />
                    <Field label="Dates" value={entry.dates} onChange={(v) => set({ dates: v })} placeholder="May 2026 – Jul 2026" maxLength={40} />
                </div>
                <Bullets items={entry.bullets} onChange={(bullets) => set({ bullets })} />
                <AiBullets entry={entry} name={entry.role} onChange={(bullets) => set({ bullets })} />
            </>
        );
    }
    if (type === "projects") {
        return (
            <>
                <div className="rb-grid">
                    <Field label="Project name" value={entry.name} onChange={(v) => set({ name: v })} />
                    <Field label="Dates (optional)" value={entry.dates} onChange={(v) => set({ dates: v })} maxLength={40} />
                    <Field label="Tools and tech" value={entry.tech} onChange={(v) => set({ tech: v })} placeholder="MATLAB/Simulink, ESP32" wide maxLength={200} />
                </div>
                <span className="rb-sub">Links</span>
                <LinksEditor links={entry.links} onChange={(links) => set({ links })} max={3} />
                <Bullets items={entry.bullets} onChange={(bullets) => set({ bullets })} />
                <AiBullets entry={entry} name={entry.name} onChange={(bullets) => set({ bullets })} />
            </>
        );
    }
    return (
        <div className="rb-skill">
            <input value={entry.label} placeholder="Category (Embedded Systems)" maxLength={60} aria-label="Skill category" onChange={(e) => set({ label: e.target.value })} />
            <input value={entry.value} placeholder="ESP32, Embedded C, ADC, PWM" maxLength={400} aria-label="Skills" onChange={(e) => set({ value: e.target.value })} />
        </div>
    );
}

const ENTRY_NAME = { education: "school", experience: "role", projects: "project", skills: "skill row" };
const ENTRY_MAX = { education: 6, experience: 8, projects: 8, skills: 10 };

function SectionEditor({ section, onChange, onMove, onRemove, index, total }) {
    const set = (fields) => onChange({ ...section, ...fields });
    const setEntry = (i, fields) => set({ entries: section.entries.map((e, k) => (k === i ? { ...e, ...fields } : e)) });
    const entryLabel = (e) => e.institution || e.org || e.name || e.label || `New ${ENTRY_NAME[section.type]}`;

    return (
        <section className="rb-card rb-section">
            <div className="rb-section__head">
                <input className="rb-section__title" value={section.title} maxLength={60} aria-label="Section title"
                    onChange={(e) => set({ title: e.target.value })} />
                <span className="rb-type">{TYPE_LABEL[section.type]}</span>
                <span className="rb-move">
                    <button type="button" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${section.title} up`} title="Move section up">↑</button>
                    <button type="button" disabled={index === total - 1} onClick={() => onMove(1)} aria-label={`Move ${section.title} down`} title="Move section down">↓</button>
                    <button type="button" className="rb-x" onClick={onRemove} aria-label={`Remove ${section.title}`} title="Remove section">✕</button>
                </span>
            </div>

            {section.type === "text" && (
                <textarea rows={4} value={section.text} maxLength={1500} aria-label={`${section.title} text`} onChange={(e) => set({ text: e.target.value })} />
            )}
            {section.type === "list" && (
                <Bullets items={section.items} label="Items" hint={'Text before a ":" shows in bold.'} onChange={(items) => set({ items })} />
            )}
            {section.entries && (
                <div className="rb-entries">
                    {section.entries.map((entry, i) => (
                        section.type === "skills" ? (
                            <div className="rb-entry rb-entry--flat" key={i}>
                                <EntryFields type="skills" entry={entry} set={(f) => setEntry(i, f)} />
                                <MoveButtons label={entryLabel(entry)}
                                    onUp={() => { const n = [...section.entries]; move(n, i, -1); set({ entries: n }); }}
                                    onDown={() => { const n = [...section.entries]; move(n, i, 1); set({ entries: n }); }}
                                    onRemove={() => set({ entries: section.entries.filter((_, k) => k !== i) })} />
                            </div>
                        ) : (
                            <details className="rb-entry" key={i} open={!entryLabel(entry).startsWith("New ") ? undefined : true}>
                                <summary>
                                    <span>{entryLabel(entry)}</span>
                                    {/* Clicking these buttons should not also open or close the entry */}
                                    <span onClick={(e) => e.preventDefault()}>
                                        <MoveButtons label={entryLabel(entry)}
                                            onUp={() => { const n = [...section.entries]; move(n, i, -1); set({ entries: n }); }}
                                            onDown={() => { const n = [...section.entries]; move(n, i, 1); set({ entries: n }); }}
                                            onRemove={() => set({ entries: section.entries.filter((_, k) => k !== i) })} />
                                    </span>
                                </summary>
                                <EntryFields type={section.type} entry={entry} set={(f) => setEntry(i, f)} />
                            </details>
                        )
                    ))}
                    {section.entries.length < ENTRY_MAX[section.type] && (
                        <button type="button" className="rb-add" onClick={() => set({ entries: [...section.entries, NEW_ENTRY[section.type]()] })}>
                            + Add {ENTRY_NAME[section.type]}
                        </button>
                    )}
                </div>
            )}
        </section>
    );
}

const Resumes = () => {
    const [list, setList] = useState([]);
    const [doc, setDoc] = useState(null); // resume being edited; has _id once saved
    const [dirty, setDirty] = useState(false);
    const [preview, setPreview] = useState({ url: "", pages: null, loading: false, trimmed: [] });
    const [busy, setBusy] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [dragging, setDragging] = useState(false);
    const [newType, setNewType] = useState("list");
    const fileRef = useRef(null);
    const [params, setParams] = useSearchParams();
    const previewUrlRef = useRef("");

    const refreshList = useCallback(() => listResumesAPI().then(setList).catch((err) => setError(getErrorMessage(err, "Could not load your resumes"))), []);
    useEffect(() => { refreshList(); }, [refreshList]);

    // Opened from the tailor page: ?open=<resume id>
    useEffect(() => {
        const id = params.get("open");
        if (!id) return;
        setParams({}, { replace: true });
        getResumeAPI(id)
            .then((data) => { setDoc(data); setDirty(false); setMessage(data.forJob ? `Tailored for ${data.forJob}. Check the summary and the points, then download.` : ""); })
            .catch((err) => setError(getErrorMessage(err, "Could not open this resume")));
    }, [params, setParams]);

    // Live preview: re-render the PDF a moment after the student stops typing
    useEffect(() => {
        if (!doc) return undefined;
        let cancelled = false;
        const timer = setTimeout(async () => {
            setPreview((p) => ({ ...p, loading: true }));
            try {
                const { blob, pages, trimmed } = await renderResumeAPI(doc, "pdf");
                if (cancelled) return;
                const url = URL.createObjectURL(blob);
                if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
                previewUrlRef.current = url;
                setPreview({ url, pages, loading: false, trimmed });
            } catch (err) {
                if (!cancelled) {
                    setPreview((p) => ({ ...p, loading: false }));
                    setError(await blobError(err, "Could not draw the preview"));
                }
            }
        }, 1200);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [doc]);

    useEffect(() => () => { if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current); }, []);

    // Warn before leaving the page with unsaved edits
    useEffect(() => {
        if (!dirty) return undefined;
        const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    const edit = (fn) => {
        setDoc((prev) => {
            const next = structuredClone(prev);
            fn(next);
            return next;
        });
        setDirty(true);
        setMessage("");
    };

    const confirmDiscard = () => !dirty || window.confirm("You have unsaved changes. Discard them?");

    const open = async (id) => {
        if (!confirmDiscard()) return;
        setError(""); setMessage("");
        try {
            setDoc(await getResumeAPI(id));
            setDirty(false);
        } catch (err) { setError(getErrorMessage(err, "Could not open this resume")); }
    };

    const startBlank = () => {
        if (!confirmDiscard()) return;
        setDoc(structuredClone(BLANK));
        setDirty(true);
        setError(""); setMessage("");
    };

    const importFile = async (file) => {
        if (!file || !confirmDiscard()) return;
        if (!/\.(pdf|docx|txt)$/i.test(file.name)) { setError("Upload a PDF, Word (.docx) or text (.txt) resume"); return; }
        if (file.size > 5 * 1024 * 1024) { setError("Resume must be 5 MB or smaller"); return; }
        setBusy("import"); setError(""); setMessage("");
        try {
            const data = await importResumeAPI(file);
            setDoc(data);
            setDirty(true);
            setMessage("Your resume was read into sections. Check each one, fix anything read wrongly, then save.");
        } catch (err) {
            setError(getErrorMessage(err, "Could not read this resume"));
        } finally { setBusy(""); }
    };

    const save = async () => {
        setBusy("save"); setError("");
        try {
            const saved = doc._id ? await updateResumeAPI(doc._id, doc) : await createResumeAPI(doc);
            setDoc(saved);
            setDirty(false);
            setMessage("Saved.");
            refreshList();
        } catch (err) { setError(getErrorMessage(err, "Could not save")); } finally { setBusy(""); }
    };

    const duplicate = async () => {
        setBusy("save"); setError("");
        try {
            const copy = { ...doc, title: `${doc.title} (copy)`.slice(0, 60) };
            delete copy._id;
            const saved = await createResumeAPI(copy);
            setDoc(saved);
            setDirty(false);
            setMessage("Saved a copy. You are now editing the copy, so you can tailor it for another job.");
            refreshList();
        } catch (err) { setError(getErrorMessage(err, "Could not copy")); } finally { setBusy(""); }
    };

    const remove = async () => {
        if (!doc._id) { setDoc(null); setDirty(false); return; }
        if (!window.confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
        try {
            await deleteResumeAPI(doc._id);
            setDoc(null); setDirty(false); setMessage("Resume deleted.");
            refreshList();
        } catch (err) { setError(getErrorMessage(err, "Could not delete")); }
    };

    const downloadAs = async (format) => {
        setBusy(format); setError("");
        try {
            const { blob, fileName, trimmed } = await renderResumeAPI(doc, format);
            download(blob, fileName);
            if (format === "tex" && trimmed.length) setMessage(`The LaTeX file is set up to fit one page in Overleaf, so ${trimmed.length} item${trimmed.length === 1 ? " was" : "s were"} left out: ${trimmed.slice(0, 3).join("; ")}${trimmed.length > 3 ? "..." : ""}`);
        } catch (err) { setError(await blobError(err, "Could not create the file")); } finally { setBusy(""); }
    };

    const toOverleaf = async () => {
        setBusy("overleaf"); setError("");
        try {
            const { blob, trimmed } = await renderResumeAPI(doc, "tex");
            openInOverleaf(await blob.text(), doc.title || "Resume");
            if (trimmed.length) setMessage(`Opened in Overleaf. To keep it on one page, ${trimmed.length} item${trimmed.length === 1 ? " was" : "s were"} left out: ${trimmed.slice(0, 3).join("; ")}${trimmed.length > 3 ? "..." : ""}`);
        } catch (err) { setError(await blobError(err, "Could not prepare the LaTeX file")); } finally { setBusy(""); }
    };

    const close = () => {
        if (!confirmDiscard()) return;
        setDoc(null); setDirty(false); setMessage("");
    };

    const header = doc?.header;
    const setHeader = (key, value) => edit((d) => { d.header[key] = value; });

    return (
        <div className="rb-page">
            <header className="rb-top">
                <div>
                    <h1>Resume builder</h1>
                    <p className="muted">Start from your existing resume, edit it in sections, and download a one-page PDF in the standard Overleaf (Jake&apos;s Resume) format, or open the LaTeX in Overleaf.</p>
                </div>
                <span className="rb-links">
                    <Link to="/student/resumes/tailor" className="rb-link">Tailor for a job</Link>
                    <Link to="/student/prep" className="rb-link">Back to practice</Link>
                </span>
            </header>

            {error && <p className="alert alert-error" role="alert">{error}</p>}
            {message && <p className="alert alert-success" role="status">{message}</p>}

            {!doc && (
                <div className="rb-start">
                    <div
                        className={`rb-card rb-drop ${dragging ? "is-dragging" : ""}`}
                        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={(e) => { e.preventDefault(); setDragging(false); importFile(e.dataTransfer.files?.[0]); }}
                    >
                        <h2>Start from your old resume</h2>
                        <p className="muted">Drop a PDF or Word file here. It is read once and not stored; only the sections you save are kept.</p>
                        <button type="button" className="rb-primary" disabled={busy === "import"} onClick={() => fileRef.current?.click()}>
                            {busy === "import" ? "Reading..." : "Choose resume file"}
                        </button>
                        <input ref={fileRef} type="file" hidden accept=".pdf,.docx,.txt" onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ""; }} />
                        <button type="button" className="rb-plain" onClick={startBlank}>or start from a blank template</button>
                    </div>

                    <div className="rb-card rb-list">
                        <h2>My resumes</h2>
                        {list.length === 0 && <p className="muted small">None saved yet. Keep one version per kind of job, such as Core, Qualcomm and Software.</p>}
                        <ul>
                            {list.map((r) => (
                                <li key={r._id}>
                                    <button type="button" onClick={() => open(r._id)}>
                                        <strong>{r.title}</strong>
                                        {r.forJob && <span className="rb-for">For {r.forJob}</span>}
                                        <span className="muted small">Edited {new Date(r.updatedAt).toLocaleDateString()}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}

            {doc && (
                <>
                    <div className="rb-toolbar">
                        <input className="rb-version" value={doc.title} maxLength={60} aria-label="Version name"
                            onChange={(e) => edit((d) => { d.title = e.target.value; })} />
                        <button type="button" className="rb-primary" disabled={busy === "save" || !dirty} onClick={save}>
                            {busy === "save" ? "Saving..." : dirty ? "Save" : "Saved"}
                        </button>
                        <button type="button" className="rb-secondary" disabled={Boolean(busy)} onClick={() => downloadAs("pdf")}>{busy === "pdf" ? "Preparing..." : "Download PDF"}</button>
                        <button type="button" className="rb-secondary" disabled={Boolean(busy)} onClick={() => downloadAs("tex")}>Download .tex</button>
                        <button type="button" className="rb-secondary" disabled={Boolean(busy)} onClick={toOverleaf}>Open in Overleaf</button>
                        {doc._id && <button type="button" className="rb-secondary" disabled={Boolean(busy)} onClick={duplicate}>Save as copy</button>}
                        <button type="button" className="rb-danger" onClick={remove}>{doc._id ? "Delete" : "Discard"}</button>
                        <button type="button" className="rb-plain" onClick={close}>Close</button>
                    </div>

                    <div className="rb-layout">
                        <div className="rb-editor">
                            <section className="rb-card">
                                <h2>Header</h2>
                                <div className="rb-grid">
                                    <Field label="Full name" value={header.name} onChange={(v) => setHeader("name", v)} maxLength={80} />
                                    <Field label="Location" value={header.location} onChange={(v) => setHeader("location", v)} placeholder="Agartala, India" maxLength={80} />
                                    <Field label="Phone" value={header.phone} onChange={(v) => setHeader("phone", v)} maxLength={30} />
                                    <Field label="Email" value={header.email} onChange={(v) => setHeader("email", v)} maxLength={100} />
                                    <Field label="Headline (optional)" value={header.headline} onChange={(v) => setHeader("headline", v)} placeholder="Electrical Engineering Undergraduate | Power Systems | MATLAB" wide />
                                </div>
                                <span className="rb-sub">Links (shown as clickable words)</span>
                                <LinksEditor links={header.links} onChange={(links) => edit((d) => { d.header.links = links; })} max={6} />
                            </section>

                            {doc.sections.map((section, i) => (
                                <SectionEditor key={i} index={i} total={doc.sections.length} section={section}
                                    onChange={(s) => edit((d) => { d.sections[i] = s; })}
                                    onMove={(dir) => edit((d) => move(d.sections, i, dir))}
                                    onRemove={() => { if (window.confirm(`Remove the "${section.title}" section?`)) edit((d) => { d.sections.splice(i, 1); }); }} />
                            ))}

                            {doc.sections.length < 12 && (
                                <div className="rb-card rb-addsection">
                                    <label>
                                        <span>Add a section</span>
                                        <select value={newType} onChange={(e) => setNewType(e.target.value)}>
                                            {SECTION_TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
                                        </select>
                                    </label>
                                    <button type="button" className="rb-secondary" onClick={() => edit((d) => { d.sections.push(newSection(newType)); })}>Add section</button>
                                </div>
                            )}
                            <p className="muted small">Tip: wrap words in **double stars** to make them bold, for example **MATLAB/Simulink**.</p>
                        </div>

                        <aside className="rb-preview" aria-label="Preview">
                            <div className="rb-preview__bar">
                                <span>Preview</span>
                                {preview.loading && <span className="muted small">Updating...</span>}
                                {!preview.loading && preview.pages === 1 && !preview.trimmed.length && <span className="rb-ok">Fits on 1 page</span>}
                                {!preview.loading && preview.pages === 1 && preview.trimmed.length > 0 && (
                                    <span className="rb-warn">1 page: {preview.trimmed.length} item{preview.trimmed.length === 1 ? "" : "s"} left out</span>
                                )}
                            </div>
                            {preview.trimmed.length > 0 && (
                                <details className="rb-trim">
                                    <summary>Too much content for one page. The download leaves these out (your saved resume keeps them). Show list</summary>
                                    <ul>{preview.trimmed.map((t, i) => <li key={i}>{t}</li>)}</ul>
                                    <p className="muted small">To keep them, shorten other points or remove less important ones yourself.</p>
                                </details>
                            )}
                            {preview.url
                                ? <iframe title="Resume preview" src={`${preview.url}#toolbar=0&navpanes=0&view=FitH`} />
                                : <div className="rb-preview__empty muted">The preview appears here.</div>}
                        </aside>
                    </div>
                </>
            )}
        </div>
    );
};

export default Resumes;
