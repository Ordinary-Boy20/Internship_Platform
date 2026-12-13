import { Link } from "react-router-dom";
import StudyList from "../StudyList";
import { formatDate } from "./mockFormat";

const DIMENSIONS = [
    ["knowledge", "Knowledge", "Expected points you covered"],
    ["delivery", "Delivery", "Pace, filler words and long pauses"],
    ["depth", "Depth", "How fully you answered"],
    ["completion", "Completion", "Questions you attempted"],
];

const Points = ({ label, items }) => (items?.length
    ? <><p className="label">{label}</p><ul>{items.map((i) => <li key={i}>{i}</li>)}</ul></>
    : null);

const Turn = ({ turn, number, audioUrl }) => (
    <article className={`mock-card mock-item ${turn.kind === "followup" ? "mock-item--follow" : ""}`}>
        <p className="mock-meta">{number} · {turn.round}{turn.kind === "followup" ? " · Cross-question" : ""} · {turn.topic}</p>
        <h3>{turn.text}</h3>
        {turn.answer ? (
            <>
                <p className="mock-score">
                    Score: <b>{turn.score}%</b>
                    {turn.speech && <span className="muted"> · {turn.speech.wpm} words/min · {turn.speech.fillers} fillers · {turn.speech.longPauses} long pauses</span>}
                </p>
                <p className="mock-transcript">{turn.answer}</p>
                {turn.feedback?.source === "ai" ? (
                    <>
                        <Points label="What worked" items={turn.feedback.strengths} />
                        <Points label="What to add or fix" items={turn.feedback.gaps} />
                        {turn.feedback.tip && <p className="small">{turn.feedback.tip}</p>}
                    </>
                ) : (
                    <>
                        <Points label="Covered" items={turn.covered} />
                        <Points label="Missing" items={turn.missed} />
                    </>
                )}
            </>
        ) : <p className="muted">Not answered.</p>}
        {turn.modelAnswer && (
            <details className="prep-model">
                <summary>Show a model answer</summary>
                <p>{turn.modelAnswer}</p>
            </details>
        )}
        {audioUrl && (
            <div className="mock-audio">
                <span className="small">Hear yourself:</span>
                <audio controls src={audioUrl} />
            </div>
        )}
    </article>
);

const MockReport = ({ view, recordings, roleName, studyByTopic, onAgain, onDrill, error }) => {
    const { session, turns } = view;
    const card = session.scorecard;
    const study = (card?.topics || []).filter((t) => t.score < 60 && studyByTopic[t.topic]);

    return (
        <main className="mock-page">
            <header className="mock-header">
                <div>
                    <h1>Interview scorecard</h1>
                    <p className="muted">{roleName || "Practice interview"} · {formatDate(session.createdAt)}</p>
                </div>
                <div className="mock-actions">
                    <button type="button" className="mock-primary" onClick={onAgain}>New interview</button>
                    {turns.some((t) => t.score !== null && t.score < 60) && (
                        <button type="button" className="mock-secondary" onClick={onDrill}>Retry weak answers</button>
                    )}
                    <Link to="/student/prep" className="mock-link">Practise single questions</Link>
                </div>
            </header>
            {error && <p className="alert alert--error" role="alert">{error}</p>}

            {card ? (
                <section className="mock-card mock-scorecard">
                    <div className="mock-overall">
                        <b>{card.overall}%</b>
                        <span>{card.verdict}</span>
                    </div>
                    <ul className="mock-dims">
                        {DIMENSIONS.map(([key, label, about]) => (
                            <li key={key}>
                                <span><strong>{label}</strong><em>{about}</em></span>
                                <span className="mock-meter"><i style={{ width: `${card[key] ?? 0}%` }} /></span>
                                <b>{card[key] === null ? "-" : `${card[key]}%`}</b>
                            </li>
                        ))}
                    </ul>
                    {card.delivery === null && <p className="muted small">Delivery is scored only for spoken answers.</p>}
                    <h3>What to fix next</h3>
                    <ul className="mock-fixes">{card.fixes.map((f) => <li key={f}>{f}</li>)}</ul>
                    {card.topics.length > 0 && (
                        <p className="mock-topics">
                            {card.topics.map((t) => <span key={t.topic} className={t.score < 60 ? "is-weak" : ""}>{t.topic} {t.score}%</span>)}
                        </p>
                    )}
                </section>
            ) : (
                <p className="muted">This interview was taken before scorecards were added. Your answers are below.</p>
            )}

            {turns.map((t, i) => <Turn key={t._id} turn={t} number={i + 1} audioUrl={recordings[t._id]} />)}

            {study.length > 0 && (
                <section className="mock-card mock-study">
                    <h3>What to study next</h3>
                    {study.map((t) => <StudyList key={t.topic} topic={t.topic} resources={studyByTopic[t.topic]} />)}
                </section>
            )}
        </main>
    );
};

export default MockReport;
