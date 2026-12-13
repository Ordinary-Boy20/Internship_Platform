import { Link } from "react-router-dom";
import { canSpeak } from "../../hooks/speakText";
import { formatDate } from "./mockFormat";

const Choice = ({ legend, name, value, options, onChange }) => (
    <fieldset className="mock-choice">
        <legend>{legend}</legend>
        <div>
            {options.map((o) => (
                <label key={o.key} className={value === o.key ? "is-on" : ""}>
                    <input type="radio" name={name} checked={value === o.key} disabled={o.disabled} onChange={() => onChange(o.key)} />
                    <strong>{o.name}</strong>
                    {o.about && <span>{o.about}</span>}
                </label>
            ))}
        </div>
    </fieldset>
);

const Progress = ({ sessions, onOpen }) => {
    const done = sessions.filter((s) => s.status === "completed" && s.scorecard).slice(0, 10).reverse();
    if (!done.length) return null;
    const best = Math.max(...done.map((s) => s.scorecard.overall));
    const latest = done[done.length - 1].scorecard.overall;
    const change = done.length > 1 ? latest - done[0].scorecard.overall : null;
    return (
        <section className="mock-card">
            <h3>Your progress</h3>
            <p className="muted small">
                Latest {latest}% · Best {best}%
                {change !== null && ` · ${change >= 0 ? "+" : ""}${change} points over ${done.length} interviews`}
            </p>
            <ol className="mock-trend">
                {done.map((s) => (
                    <li key={s._id}>
                        <button type="button" onClick={() => onOpen(s._id)} title={`${formatDate(s.createdAt)}: ${s.scorecard.overall}%`}>
                            <span style={{ height: `${Math.max(s.scorecard.overall, 3)}%` }} />
                        </button>
                        <b>{s.scorecard.overall}</b>
                    </li>
                ))}
            </ol>
        </section>
    );
};

const MockSetup = ({ data, settings, onChange, onStart, onOpen, busy, voiceSupported, error }) => {
    const { options, sessions, weakCount, resumes } = data;
    const set = (key) => (value) => onChange({ ...settings, [key]: value });
    const roleName = (s) => options.roles.find((r) => r.key === s.role)?.name || "Practice interview";
    const usesResume = settings.mode === "full" || settings.mode === "project";

    return (
        <main className="mock-page">
            <header className="mock-header">
                <div>
                    <h1>Mock interview training</h1>
                    <p className="muted">Practise like the real thing: rounds, cross-questions on your answers, and a scorecard that shows what to fix.</p>
                </div>
                <Link to="/student/prep" className="mock-link">Back to practice</Link>
            </header>

            {error && <p className="alert alert--error" role="alert">{error}</p>}
            <Progress sessions={sessions} onOpen={onOpen} />

            <section className="mock-card mock-setup">
                <Choice legend="Role you are preparing for" name="role" value={settings.role} options={options.roles} onChange={set("role")} />
                <Choice legend="Interview" name="mode" value={settings.mode} onChange={set("mode")}
                    options={options.modes.map((m) => (m.key === "drill"
                        ? { ...m, disabled: !weakCount, about: weakCount ? `${weakCount} question(s) waiting.` : "Nothing to retry yet." }
                        : m))} />
                <Choice legend="Level" name="level" value={settings.level} options={options.levels} onChange={set("level")} />

                <div className="mock-selects">
                    <label>
                        Questions
                        <select value={settings.length} onChange={(e) => set("length")(Number(e.target.value))}>
                            {options.lengths.map((n) => <option key={n} value={n}>{n} (plus cross-questions)</option>)}
                        </select>
                    </label>
                    <label>
                        Company focus
                        <select value={settings.company} onChange={(e) => set("company")(e.target.value)}>
                            <option value="">General</option>
                            {options.companies.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                        </select>
                    </label>
                    {usesResume && (
                        <label>
                            Resume for project questions
                            <select value={settings.resumeId} onChange={(e) => set("resumeId")(e.target.value)} disabled={!resumes.length}>
                                {!resumes.length && <option value="">No saved resume: general project questions</option>}
                                {resumes.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
                            </select>
                        </label>
                    )}
                </div>

                <div className="mock-toggles">
                    <label>
                        <input type="radio" name="input" checked={settings.input === "voice"} disabled={!voiceSupported} onChange={() => set("input")("voice")} />
                        Answer by speaking
                    </label>
                    <label>
                        <input type="radio" name="input" checked={settings.input === "type"} onChange={() => set("input")("type")} />
                        Answer by typing
                    </label>
                    <label>
                        <input type="checkbox" checked={settings.readAloud} disabled={!canSpeak()} onChange={(e) => set("readAloud")(e.target.checked)} />
                        Read questions aloud
                    </label>
                    <label>
                        <input type="checkbox" checked={settings.camera} onChange={(e) => set("camera")(e.target.checked)} />
                        Show my camera (practise eye contact)
                    </label>
                </div>

                <button type="button" className="mock-primary" onClick={onStart} disabled={busy}>
                    {busy ? "Starting..." : "Start interview"}
                </button>
                <p className="muted small">
                    {voiceSupported ? "Chrome and Edge turn your speech into text using their speech service. " : "Voice answers need Chrome or Edge. "}
                    Camera and voice replay stay in this tab and are not uploaded.
                </p>
            </section>

            {sessions.length > 0 && (
                <section className="mock-card">
                    <h3>Past interviews</h3>
                    <ul className="mock-past">
                        {sessions.slice(0, 10).map((s) => (
                            <li key={s._id}>
                                <span>{formatDate(s.createdAt)}</span>
                                <span>{roleName(s)}</span>
                                {s.status === "completed"
                                    ? <span>{s.scorecard ? `${s.scorecard.overall}% overall` : `${s.summary.averageScore}% average`} · {s.summary.answered} answered</span>
                                    : <span className="muted">Not finished</span>}
                                <button type="button" className="mock-secondary" onClick={() => onOpen(s._id)}>
                                    {s.status === "completed" ? "View report" : "Resume"}
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </main>
    );
};

export default MockSetup;
