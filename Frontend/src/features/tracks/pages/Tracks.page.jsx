import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getTracksAPI, startTrackTestAPI } from "../services/tracks.api";
import { getErrorMessage } from "../../services/api";
import "../../prep/prep.scss";
import "../tracks.scss";

const Tracks = () => {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const [data, setData] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        getTracksAPI().then(setData).catch((err) => setError(getErrorMessage(err, "Could not load the career tracks")));
    }, []);

    const start = async (track, test) => {
        setBusy(true);
        setError("");
        try {
            const next = await startTrackTestAPI(track, test);
            navigate(`/student/tracks/test/${next._id}`);
        } catch (err) {
            setError(getErrorMessage(err, "Could not start the test"));
            setBusy(false);
        }
    };

    if (!data) {
        return (
            <main className="prep-page">
                {error ? <p className="alert alert--error" role="alert">{error}</p> : <p className="muted">Loading...</p>}
            </main>
        );
    }

    const track = data.tracks.find((t) => t.key === params.get("track")) || data.tracks[0];
    const history = data.history.filter((t) => t.track === track.key);

    return (
        <main className="prep-page">
            <header className="prep-header">
                <div>
                    <h1>Career tracks</h1>
                    <p className="muted">Pick a job or a subject group, work through its sections, then take the timed test.</p>
                </div>
                <div className="prep-header__links">
                    <Link className="prep-story-link" to="/student/prep">Practice by question</Link>
                    <Link className="prep-mock-link" to="/student/mock">Mock interview</Link>
                </div>
            </header>

            <div className="prep-chips">
                {data.tracks.map((t) => (
                    <button type="button" key={t.key} className={`prep-chip ${t.key === track.key ? "is-on" : ""}`} onClick={() => setParams({ track: t.key })}>{t.name}</button>
                ))}
            </div>
            <p>{track.blurb}</p>
            {error && <p className="alert alert--error" role="alert">{error}</p>}

            {track.roadmap && (
                <Link className="track-module track-start-here" to={`/student/tracks/${track.key}/roadmap`}>
                    <strong>Start here: your mentor roadmap →</strong>
                    <span className="prep-meta">What to learn in what order, what to build, and how to know you are ready.</span>
                </Link>
            )}

            {track.groups.map((group) => (
                <section className="prep-card" key={group.name}>
                    <div>
                        <h2>{group.name}</h2>
                        {group.about && <p className="muted small">{group.about}</p>}
                    </div>
                    <div className="track-modules">
                        {group.modules.map((m) => {
                            const empty = m.type !== "games" && !m.total;
                            const body = (
                                <>
                                    <strong>{m.name}</strong>
                                    <span className="prep-meta">
                                        {m.type === "games" ? "Three practice games" : empty ? "Not loaded yet" : `${m.correct} of ${m.total} done`}
                                    </span>
                                    {!empty && m.type !== "games" && <span className="prep-bar"><span style={{ width: `${(100 * m.correct) / m.total}%` }} /></span>}
                                </>
                            );
                            return empty
                                ? <div key={m.key} className="track-module is-empty">{body}</div>
                                : <Link key={m.key} className="track-module" to={`/student/tracks/${track.key}/${m.key}`}>{body}</Link>;
                        })}
                    </div>
                </section>
            ))}

            <section className="prep-card">
                <h2>Timed tests</h2>
                {track.tests.map((test) => (
                    <div className="track-test" key={test.key}>
                        <div>
                            <strong>{test.name}</strong>
                            <p className="muted small">{test.questions} questions · {test.minutes} minutes. {test.about}</p>
                        </div>
                        <button type="button" className="prep-submit" disabled={busy} onClick={() => start(track.key, test.key)}>Start</button>
                    </div>
                ))}
                {history.length > 0 && (
                    <ul className="track-history">
                        {history.map((t) => (
                            <li key={t._id}>
                                <Link to={`/student/tracks/test/${t._id}`}>{t.name}</Link>
                                <span className="prep-meta">{new Date(t.date).toLocaleDateString()}</span>
                                <b>{t.finished ? `${t.score} / ${t.total}` : "Not submitted"}</b>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {track.projects.length > 0 && (
                <section className="prep-card">
                    <h2>Projects to build</h2>
                    <ul className="track-list">{track.projects.map((p) => <li key={p}>{p}</li>)}</ul>
                </section>
            )}
        </main>
    );
};

export default Tracks;
