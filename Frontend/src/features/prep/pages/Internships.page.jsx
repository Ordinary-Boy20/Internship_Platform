import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getInternsAPI, saveInternAPI, addCustomInternAPI, removeInternAPI } from "../services/prep.api";
import { getErrorMessage } from "../../services/api";
import { localDate } from "../localDate";
import { upcoming, dayWords } from "../internDates";
import "../plan.scss";

const EVIDENCE = {
    reports: ["Interview reports found", "good"],
    listing: ["Only the job listing", "mid"],
    none: ["No interview reports found", "low"],
};
const band = (n) => (n === null || n === undefined ? "none" : n >= 75 ? "good" : n >= 40 ? "mid" : "low");
const GROUPS = ["Companies hiring now", "More Hyderabad listings", "Government labs in Hyderabad"];

function Readiness({ readiness }) {
    return (
        <ul className="in-pack">
            {readiness.modules.map((m) => (
                <li key={`${m.track}:${m.module}`}>
                    <div className="in-pack__top">
                        <Link to={`/student/tracks/${m.track}/${m.module}`} className="pl-link">{m.name}</Link>
                        <span className={`in-pct in-pct--${band(m.pct)}`}>{m.pct === null ? "no questions" : `${m.correct} of ${m.total} right`}</span>
                    </div>
                    <div className="in-bar" aria-hidden="true"><span className={`in-bar__fill in-bar__fill--${band(m.pct)}`} style={{ width: `${m.pct || 0}%` }} /></div>
                    <p className="pl-hint">{m.why}</p>
                </li>
            ))}
        </ul>
    );
}

function TrackForm({ target, entry, statuses, onSaved, onRemoved }) {
    const [form, setForm] = useState({ status: "interested", applyBy: "", nextStepOn: "", nextStep: "", notes: "" });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        setForm({
            status: entry?.status || "interested", applyBy: entry?.applyBy || "", nextStepOn: entry?.nextStepOn || "",
            nextStep: entry?.nextStep || "", notes: entry?.notes || "",
        });
    }, [entry, target.id]);

    const set = (key) => (e) => { setForm((f) => ({ ...f, [key]: e.target.value })); setSaved(false); };

    async function save() {
        setBusy(true); setError("");
        try { onSaved(await saveInternAPI(target.id, form)); setSaved(true); }
        catch (err) { setError(getErrorMessage(err, "Could not save")); }
        finally { setBusy(false); }
    }
    async function remove() {
        if (!window.confirm(`Stop tracking ${target.name}? Your dates and notes for it will be deleted.`)) return;
        setBusy(true); setError("");
        try { await removeInternAPI(target.id); onRemoved(target.id); }
        catch (err) { setError(getErrorMessage(err, "Could not remove")); }
        finally { setBusy(false); }
    }

    return (
        <div className="pl-form in-track">
            <h4>{entry ? "Your progress" : "Track this internship"}</h4>
            <div className="pl-row">
                <label>Where you are
                    <select value={form.status} onChange={set("status")}>{statuses.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select>
                </label>
                <label>Apply by
                    <input type="date" value={form.applyBy} onChange={set("applyBy")} />
                </label>
            </div>
            <div className="pl-row">
                <label>Next step
                    <input type="text" maxLength={120} value={form.nextStep} onChange={set("nextStep")} placeholder="For example: online test" />
                </label>
                <label>Next step on
                    <input type="date" value={form.nextStepOn} onChange={set("nextStepOn")} />
                </label>
            </div>
            <label>Notes
                <textarea rows={3} maxLength={1000} value={form.notes} onChange={set("notes")} placeholder="Who you spoke to, what was asked, what to improve" />
            </label>
            {error && <p className="pl-error" role="alert">{error}</p>}
            <div className="cm-actions">
                {saved && <span className="cm-ok" role="status">Saved</span>}
                {entry && <button type="button" className="pl-ghost" onClick={remove} disabled={busy}>Stop tracking</button>}
                <button type="button" className="pl-primary" onClick={save} disabled={busy}>{busy ? "Saving..." : entry ? "Save" : "Start tracking"}</button>
            </div>
        </div>
    );
}

function TargetCard({ target, entry, statuses, open, onToggle, onSaved, onRemoved }) {
    const [evLabel, evBand] = EVIDENCE[target.evidence];
    const statusLabel = entry ? statuses.find((s) => s.key === entry.status)?.label : null;
    const pct = target.readiness.percent;
    return (
        <article className={`pl-card in-card${open ? " is-open" : ""}`}>
            <button type="button" className="in-card__head" onClick={onToggle} aria-expanded={open}>
                <span className="in-card__name"><strong>{target.name}</strong><span className="pl-hint">{target.city}{target.kind === "government" ? " · government lab" : ""}</span></span>
                <span className="in-card__chips">
                    {statusLabel && <span className="cm-kind">{statusLabel}</span>}
                    <span className={`in-pct in-pct--${band(pct)}`}>{pct === null ? "Ready: not started" : `Ready: ${pct}%`}</span>
                </span>
            </button>
            {open && (
                <div className="in-body">
                    <p><strong>Roles:</strong> {target.roles.join("; ")}</p>
                    <p><strong>Who can apply:</strong> {target.eligibility}</p>
                    <p><strong>When:</strong> {target.timing}</p>
                    <p>
                        {target.apply.url
                            ? <a href={target.apply.url} target="_blank" rel="noopener noreferrer" className="pl-link">Open the application page</a>
                            : null}
                        <span className="pl-hint"> {target.apply.note}</span>
                    </p>

                    <h4>What they ask <span className={`in-ev in-ev--${evBand}`}>{evLabel}</span></h4>
                    <ul className="in-list">{target.asked.map((q) => <li key={q}>{q}</li>)}</ul>
                    <p className="pl-hint">{target.rounds.join(" ")}</p>

                    <h4>Prepare with this app</h4>
                    <Readiness readiness={target.readiness} />
                    {target.extras.length > 0 && (
                        <p className="pl-links">{target.extras.map((x) => <Link key={x.to} to={x.to} className="pl-link">{x.label}</Link>)}</p>
                    )}

                    <TrackForm target={target} entry={entry} statuses={statuses} onSaved={onSaved} onRemoved={onRemoved} />

                    <details className="in-sources">
                        <summary>Where this came from</summary>
                        <ul>{target.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></li>)}</ul>
                        <p className="pl-hint">Collected from public pages and anonymous reports. Listing sites repeat each other and go stale, so check dates and eligibility on the company's own page before you rely on them.</p>
                    </details>
                </div>
            )}
        </article>
    );
}

function CustomCard({ entry, statuses, open, onToggle, onSaved, onRemoved }) {
    const [form, setForm] = useState({ name: entry.name, city: entry.city, link: entry.link });
    const [error, setError] = useState("");
    useEffect(() => setForm({ name: entry.name, city: entry.city, link: entry.link }), [entry]);
    const target = { id: entry.targetId, name: entry.name };

    async function saveDetails() {
        setError("");
        try { onSaved(await saveInternAPI(entry.targetId, form)); }
        catch (err) { setError(getErrorMessage(err, "Could not save")); }
    }
    return (
        <article className={`pl-card in-card${open ? " is-open" : ""}`}>
            <button type="button" className="in-card__head" onClick={onToggle} aria-expanded={open}>
                <span className="in-card__name"><strong>{entry.name}</strong><span className="pl-hint">{entry.city || "Added by you"}</span></span>
                <span className="in-card__chips"><span className="cm-kind">{statuses.find((s) => s.key === entry.status)?.label}</span></span>
            </button>
            {open && (
                <div className="in-body">
                    <div className="pl-form">
                        <div className="pl-row">
                            <label>Company<input type="text" maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                            <label>City<input type="text" maxLength={60} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
                        </div>
                        <label>Link to the posting (https)<input type="url" maxLength={300} value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} /></label>
                        {error && <p className="pl-error" role="alert">{error}</p>}
                        <button type="button" className="pl-secondary" onClick={saveDetails}>Save details</button>
                        {entry.link && <a href={entry.link} target="_blank" rel="noopener noreferrer" className="pl-link">Open the posting</a>}
                    </div>
                    <TrackForm target={target} entry={entry} statuses={statuses} onSaved={onSaved} onRemoved={onRemoved} />
                </div>
            )}
        </article>
    );
}

function AddOwn({ onAdded }) {
    const [form, setForm] = useState({ name: "", city: "", link: "" });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    async function add(e) {
        e.preventDefault();
        setBusy(true); setError("");
        try { onAdded(await addCustomInternAPI(form)); setForm({ name: "", city: "", link: "" }); }
        catch (err) { setError(getErrorMessage(err, "Could not add")); }
        finally { setBusy(false); }
    }
    return (
        <form className="pl-card pl-form" onSubmit={add}>
            <h3>Found another company?</h3>
            <p className="pl-hint">Track any internship you find yourself, with its own dates and notes.</p>
            <div className="pl-row">
                <label>Company<input type="text" required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                <label>City<input type="text" maxLength={60} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
            </div>
            <label>Link to the posting (optional, https)<input type="url" maxLength={300} value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} /></label>
            {error && <p className="pl-error" role="alert">{error}</p>}
            <button type="submit" className="pl-primary" disabled={busy || !form.name.trim()}>{busy ? "Adding..." : "Add to my tracker"}</button>
        </form>
    );
}

export default function Internships() {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [openId, setOpenId] = useState("");
    const today = localDate();

    const load = useCallback(async () => {
        try { setData(await getInternsAPI()); setError(""); }
        catch (err) { setError(getErrorMessage(err, "Could not load the internships")); }
    }, []);
    useEffect(() => { load(); }, [load]);

    const onSaved = (entry) => setData((d) => ({ ...d, mine: d.mine.some((m) => m.targetId === entry.targetId) ? d.mine.map((m) => (m.targetId === entry.targetId ? entry : m)) : [...d.mine, entry] }));
    const onRemoved = (id) => setData((d) => ({ ...d, mine: d.mine.filter((m) => m.targetId !== id) }));
    const onAdded = (entry) => { onSaved(entry); setOpenId(entry.targetId); };

    const entryOf = (id) => data?.mine.find((m) => m.targetId === id);
    const nameOf = useMemo(() => (e) => data?.targets.find((t) => t.id === e.targetId)?.name || e.name || "Internship", [data]);
    const coming = useMemo(() => (data ? upcoming(data.mine, today, nameOf, data.targets) : []), [data, today, nameOf]);

    if (error && !data) return <div className="pl-page"><p className="pl-error" role="alert">{error}</p><button type="button" className="pl-secondary" onClick={load}>Try again</button></div>;
    if (!data) return <div className="pl-page"><p>Loading...</p></div>;

    const count = (key) => data.mine.filter((m) => m.status === key).length;
    const customs = data.mine.filter((m) => m.custom);
    const toggle = (id) => setOpenId((cur) => (cur === id ? "" : id));

    return (
        <div className="pl-page">
            <header className="pl-top">
                <div>
                    <h1>Internship tracker</h1>
                    <p className="muted">Embedded and electrical summer internships, Hyderabad first. Open a company to see what it asks, prepare with the matching lessons, and track where you are.</p>
                </div>
                <span className="pl-links"><Link to="/student/prep" className="pl-link">Practice</Link><Link to="/student/tracks" className="pl-link">Career tracks</Link></span>
            </header>

            <div className="pl-card in-note">
                Researched on {new Date(`${data.researched}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} from public listings and anonymous interview reports.
                Dates and eligibility change, so confirm them on the company's own page before you apply.
            </div>

            <div className="cm-stats">
                <div className="pl-card"><strong>{data.mine.length}</strong><span>Tracking</span></div>
                <div className="pl-card"><strong>{count("applied") + count("test")}</strong><span>Applied</span></div>
                <div className="pl-card"><strong>{count("interview")}</strong><span>Interviews</span></div>
                <div className="pl-card"><strong>{count("offer")}</strong><span>Offers</span></div>
            </div>

            {coming.length > 0 && (
                <section className="pl-card">
                    <h3>Coming up</h3>
                    <ul className="pl-list">
                        {coming.map((c) => (
                            <li key={`${c.id}:${c.what}:${c.date}`}>
                                <button type="button" className="pl-list__main in-link" onClick={() => setOpenId(c.id)}>
                                    <strong>{c.name}: {c.what}</strong>
                                    <span className={c.days < 0 ? "in-late" : "pl-hint"}>{new Date(`${c.date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} ({dayWords(c.days)})</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {GROUPS.map((group) => (
                <section key={group} className="in-group">
                    <h2>{group}</h2>
                    {data.targets.filter((t) => t.group === group).map((t) => (
                        <TargetCard key={t.id} target={t} entry={entryOf(t.id)} statuses={data.statuses} open={openId === t.id}
                            onToggle={() => toggle(t.id)} onSaved={onSaved} onRemoved={onRemoved} />
                    ))}
                </section>
            ))}

            <section className="in-group">
                <h2>Your own companies</h2>
                {customs.map((c) => (
                    <CustomCard key={c.targetId} entry={c} statuses={data.statuses} open={openId === c.targetId}
                        onToggle={() => toggle(c.targetId)} onSaved={onSaved} onRemoved={onRemoved} />
                ))}
                <AddOwn onAdded={onAdded} />
            </section>
        </div>
    );
}
