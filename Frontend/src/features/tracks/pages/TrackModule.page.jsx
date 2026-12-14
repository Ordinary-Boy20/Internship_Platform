import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getTrackModuleAPI } from "../services/tracks.api";
import { getErrorMessage } from "../../services/api";
import QuestionText from "../components/QuestionText";
import Lessons from "../components/Lessons";
import McqItem from "../components/McqItem";
import RevealItem from "../components/RevealItem";
import SqlItem from "../components/SqlItem";
import OrderGame from "../components/games/OrderGame";
import PathGame from "../components/games/PathGame";
import HiddenPathGame from "../components/games/HiddenPathGame";
import "../../prep/prep.scss";
import "../tracks.scss";

const VIEWS = { mcq: McqItem, open: RevealItem, code: RevealItem, sql: SqlItem };

const listLabel = (item) => {
    if (item.kind === "code") return item.text.split("\n")[0];
    const first = item.text.split("```")[0].replace(/\s+/g, " ").trim() || item.topic;
    return first.length > 70 ? `${first.slice(0, 70)}...` : first;
};

const Module = ({ track, module }) => {
    const [data, setData] = useState(null);
    const [index, setIndex] = useState(0);
    const [tab, setTab] = useState("lessons");
    const [lessonIndex, setLessonIndex] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        getTrackModuleAPI(track, module)
            .then((next) => {
                setData(next);
                // Carry on from the first question not tried yet
                const first = next.items.findIndex((i) => i.correct === null);
                const lesson = next.lessons.findIndex((l) => !next.lessonsDone.includes(l.id));
                setLessonIndex(lesson < 0 ? 0 : lesson);
                setIndex(first < 0 ? 0 : first);
            })
            .catch((err) => setError(getErrorMessage(err, "Could not load this section")));
    }, [track, module]);

    if (!data) {
        return (
            <main className="prep-page">
                {error ? <p className="alert alert--error" role="alert">{error}</p> : <p className="muted">Loading...</p>}
            </main>
        );
    }

    const { items } = data;
    const info = data.module;
    const item = items[index];
    const View = item && VIEWS[item.kind];
    const done = items.filter((i) => i.correct).length;
    const hasLessons = data.lessons.length > 0;
    const showQuestions = !hasLessons || tab === "questions";

    const practise = (topics) => {
        const match = (i) => topics.includes(i.topic);
        const untried = items.findIndex((i) => match(i) && i.correct === null);
        setIndex(untried >= 0 ? untried : Math.max(0, items.findIndex(match)));
        setTab("questions");
        window.scrollTo(0, 0);
    };

    const marked = (correct) => setData((d) => ({ ...d, items: d.items.map((i) => (i.key === item.key ? { ...i, correct } : i)) }));

    return (
        <main className="prep-page">
            <header className="prep-header">
                <div>
                    <Link to={`/student/tracks?track=${track}`} className="small">← {data.track.name}</Link>
                    <h1>{info.name}</h1>
                    {info.type !== "games" && <p className="muted">{done} of {items.length} done</p>}
                </div>
            </header>

            {(info.project || info.links) && (
                <section className="prep-card">
                    {info.project && <p><b>Build:</b> {info.project}</p>}
                    {info.links && (
                        <p className="track-links"><b>Study:</b> {info.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.title}</a>)}</p>
                    )}
                </section>
            )}

            {info.type === "games" && (
                <>
                    <p className="muted">Practice versions of the three game types in the paper. The real rounds may look and score differently.</p>
                    <OrderGame />
                    <PathGame />
                    <HiddenPathGame />
                </>
            )}

            {info.type !== "games" && !item && <p className="muted">The questions for this section have not been loaded yet.</p>}

            {hasLessons && (
                <div className="prep-chips">
                    <button type="button" className={`prep-chip ${showQuestions ? "" : "is-on"}`} onClick={() => setTab("lessons")}>Lessons ({data.lessons.length})</button>
                    <button type="button" className={`prep-chip ${showQuestions ? "is-on" : ""}`} onClick={() => setTab("questions")}>Questions ({items.length})</button>
                </div>
            )}

            {!showQuestions && <Lessons
                    track={track} module={module} lessons={data.lessons} items={items} done={data.lessonsDone} doubtHelper={data.doubtHelper}
                    index={lessonIndex} setIndex={setLessonIndex} onPractise={practise}
                    onDone={(lessonsDone) => setData((d) => ({ ...d, lessonsDone }))}
                />}

            {showQuestions && item && (
                <div className="prep-layout">
                    <nav className="prep-list" aria-label="Questions">
                        {items.map((q, i) => (
                            <button type="button" key={q.key} className={`prep-question ${i === index ? "is-active" : ""}`} onClick={() => setIndex(i)}>
                                <span>{i + 1}. {listLabel(q)}</span>
                                <span className="prep-difficulty">{q.correct === true ? "✓" : q.correct === false ? "↺" : ""}</span>
                            </button>
                        ))}
                    </nav>
                    <article className="prep-work" key={item.key}>
                        <p className="prep-meta">Question {index + 1} of {items.length} · {item.topic}</p>
                        <QuestionText text={item.text} />
                        <View item={item} onMarked={marked} />
                        <div className="prep-actions">
                            <button type="button" className="prep-secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</button>
                            <button type="button" className="prep-secondary" disabled={index === items.length - 1} onClick={() => setIndex(index + 1)}>Next</button>
                        </div>
                    </article>
                </div>
            )}
        </main>
    );
};

// A new section starts with fresh state
const TrackModule = () => {
    const { track, module } = useParams();
    return <Module key={`${track}/${module}`} track={track} module={module} />;
};

export default TrackModule;
