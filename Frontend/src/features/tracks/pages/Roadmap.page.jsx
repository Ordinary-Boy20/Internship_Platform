import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getRoadmapAPI, tickRoadmapAPI } from "../services/tracks.api";
import { getErrorMessage } from "../../services/api";
import "../../prep/prep.scss";
import "../tracks.scss";

const List = ({ items }) => <ul className="track-list">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

const Tick = ({ item, done, onTick, children }) => (
    <li>
        <label>
            <input type="checkbox" checked={done.has(item.id)} onChange={(e) => onTick(item.id, e.target.checked)} />
            <span>{item.text}</span>
        </label>
        {children}
    </li>
);

const Roadmap = () => {
    const { track } = useParams();
    const [data, setData] = useState(null);
    const [done, setDone] = useState(new Set());
    const [open, setOpen] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        getRoadmapAPI(track)
            .then((next) => {
                const ticked = new Set(next.done);
                setDone(ticked);
                setData(next);
                // Open the first stage that is not finished
                const current = next.stages.find((s) => [...s.topics, ...s.proof].some((t) => !ticked.has(t.id)));
                setOpen(current?.id ?? null);
            })
            .catch((err) => setError(getErrorMessage(err, "Could not load the roadmap")));
    }, [track]);

    if (!data) {
        return (
            <main className="prep-page">
                {error ? <p className="alert alert--error" role="alert">{error}</p> : <p className="muted">Loading...</p>}
            </main>
        );
    }

    const set = (id, value) => setDone((current) => {
        const next = new Set(current);
        if (value) next.add(id);
        else next.delete(id);
        return next;
    });

    const tick = async (id, value) => {
        set(id, value);
        setError("");
        try {
            await tickRoadmapAPI(track, id, value);
        } catch (err) {
            set(id, !value);
            setError(getErrorMessage(err, "Could not save that"));
        }
    };

    const count = (list) => list.filter((t) => done.has(t.id)).length;
    const all = data.stages.flatMap((s) => [...s.topics, ...s.proof]);

    return (
        <main className="prep-page">
            <header className="prep-header">
                <div>
                    <Link to={`/student/tracks?track=${track}`} className="small">← {data.track.name}</Link>
                    <h1>Your mentor roadmap</h1>
                    <p className="muted">{count(all)} of {all.length} ticked. Tick something only when you could show it to an interviewer.</p>
                </div>
            </header>
            {error && <p className="alert alert--error" role="alert">{error}</p>}

            <section className="prep-card">
                <h2>How we will work</h2>
                <ol className="track-list">{data.method.map((m) => <li key={m}>{m}</li>)}</ol>
                <h3>A week</h3>
                <List items={data.weekly} />
                {data.hardware && (
                    <>
                        <h3>What you need</h3>
                        <List items={data.hardware} />
                    </>
                )}
            </section>

            {data.stages.map((stage, index) => {
                const items = [...stage.topics, ...stage.proof];
                const shown = open === stage.id;
                return (
                    <section className="prep-card" key={stage.id}>
                        <button type="button" className="track-stage" aria-expanded={shown} onClick={() => setOpen(shown ? null : stage.id)}>
                            <span><strong>Stage {index + 1}: {stage.title}</strong><small className="prep-meta">{stage.priority} · weeks: {stage.weeks}</small></span>
                            <b>{count(items)}/{items.length}</b>
                        </button>
                        <span className="prep-bar"><span style={{ width: `${(100 * count(items)) / items.length}%` }} /></span>
                        {shown && (
                            <div className="track-stage__body">
                                <p>{stage.why}</p>
                                <h3>Learn</h3>
                                <ul className="track-ticks">
                                    {stage.topics.map((t) => (
                                        <Tick key={t.id} item={t} done={done} onTick={tick}>
                                            {t.module
                                                ? <Link to={`/student/tracks/${track}/${t.module}`}>Study</Link>
                                                : <span className="muted small">No lesson here yet</span>}
                                        </Tick>
                                    ))}
                                </ul>
                                <h3>Build</h3>
                                <p>{stage.build}</p>
                                <h3>Move on when</h3>
                                <ul className="track-ticks">
                                    {stage.proof.map((t) => <Tick key={t.id} item={t} done={done} onTick={tick} />)}
                                </ul>
                            </div>
                        )}
                    </section>
                );
            })}

            <section className="prep-card">
                <h2>Projects that prove it</h2>
                {data.projects.map((p, i) => (
                    <div key={p.id} className="track-stage__body">
                        <h3>{i + 1}. {p.title}</h3>
                        <p className="prep-meta">After {p.after} · {count(p.deliver)}/{p.deliver.length} deliverables</p>
                        <p>{p.build}</p>
                        <ul className="track-ticks">
                            {p.deliver.map((t) => <Tick key={t.id} item={t} done={done} onTick={tick} />)}
                        </ul>
                    </div>
                ))}
            </section>

            {data.companies && (
                <section className="prep-card">
                    <h2>What companies ask for</h2>
                    <p className="muted small">Drawn from recent job descriptions, many for experienced roles. Check the current posting before you apply.</p>
                    <div className="track-table">
                        <table>
                            <thead><tr><th>Company</th><th>Core skills</th><th>Stands out</th></tr></thead>
                            <tbody>
                                {data.companies.map(([name, core, extra]) => <tr key={name}><td>{name}</td><td>{core}</td><td>{extra}</td></tr>)}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </main>
    );
};

export default Roadmap;
