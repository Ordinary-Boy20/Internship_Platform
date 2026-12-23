import { Fragment, useState } from "react";
import { askDoubtAPI, tickLessonAPI } from "../services/tracks.api";
import { getErrorMessage } from "../../services/api";

// Notes stay in this browser; the doubt helper needs an AI key on the server
const Doubts = ({ track, module, lesson, helper }) => {
    const store = `lesson-notes-${track}-${module}-${lesson.id}`;
    const [notes, setNotes] = useState(() => localStorage.getItem(store) || "");
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const save = (value) => {
        setNotes(value);
        localStorage.setItem(store, value);
    };

    const ask = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            setAnswer((await askDoubtAPI(track, module, lesson.id, question)).answer);
        } catch (err) {
            setError(getErrorMessage(err, "Could not get an answer"));
        }
        setBusy(false);
    };

    return (
        <>
            <h3>Your doubts</h3>
            {helper && (
                <form className="prep-form" onSubmit={ask}>
                    <label htmlFor="doubt">Ask about this lesson</label>
                    <textarea id="doubt" rows={3} maxLength={600} value={question} placeholder="Why do we clear the two bits first?" onChange={(e) => setQuestion(e.target.value)} />
                    <button type="submit" className="prep-submit track-start" disabled={busy || question.trim().length < 5}>{busy ? "Thinking..." : "Ask"}</button>
                </form>
            )}
            {error && <p className="alert alert--error" role="alert">{error}</p>}
            {answer && (
                <div className="prep-result" role="status">
                    <p className="track-answer">{answer}</p>
                    <p className="track-note">Written by AI. Check register names and numbers against the reference manual.</p>
                </div>
            )}
            <div className="prep-form">
                <label htmlFor="notes">My notes and open doubts (saved in this browser)</label>
                <textarea id="notes" rows={3} value={notes} onChange={(e) => save(e.target.value)} />
            </div>
        </>
    );
};

// Lectures worth everyone's time start open; the others stay folded so a lesson does not become a wall of video
const Lecture = ({ lecture: l }) => (
    <details className="track-lecture" open={l.core}>
        <summary>{l.core ? "Watch this" : "If you have time"}: L{l.number}. {l.title} ({l.minutes} min)</summary>
        <figure>
            <iframe
                src={`https://www.youtube-nocookie.com/embed/${l.id}`}
                title={l.title}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
            />
            <figcaption>
                IIT Madras BS in Electronic Systems · English ·{" "}
                <a href={`https://www.youtube.com/watch?v=${l.id}`} target="_blank" rel="noreferrer">Open on YouTube</a>
            </figcaption>
        </figure>
        {l.note && <p><b>Your board is different.</b> {l.note}</p>}
        <p><b>Then answer aloud:</b> {l.question}</p>
        <details>
            <summary>Check your answer</summary>
            <p>{l.answer}</p>
        </details>
    </details>
);

const Lessons = ({ track, module, lessons, items, done, doubtHelper, index, setIndex, onPractise, onDone }) => {
    const [error, setError] = useState("");
    const lesson = lessons[index];
    const count = items.filter((i) => lesson.topics.includes(i.topic)).length;
    const finished = done.includes(lesson.id);

    const open = (next) => {
        setIndex(next);
        setError("");
        window.scrollTo(0, 0);
    };

    const toggle = async (value) => {
        setError("");
        try {
            await tickLessonAPI(track, module, lesson.id, value);
            onDone(value ? [...done, lesson.id] : done.filter((id) => id !== lesson.id));
        } catch (err) {
            setError(getErrorMessage(err, "Could not save that"));
        }
    };

    return (
        <div className="prep-layout">
            <nav className="prep-list" aria-label="Lessons">
                <p className="prep-meta">{done.length} of {lessons.length} done</p>
                {lessons.map((l, i) => (
                    <div key={l.id} className="track-nav-item">
                        {l.part && l.part !== lessons[i - 1]?.part && <strong>{l.part}</strong>}
                        <button type="button" className={`prep-question ${i === index ? "is-active" : ""}`} onClick={() => open(i)}>
                            <span>{i + 1}. {l.title}{l.week && <small className="prep-meta"> · {l.week}</small>}</span>
                            <span className="prep-difficulty">{done.includes(l.id) ? "✓" : ""}</span>
                        </button>
                    </div>
                ))}
            </nav>
            <article className="prep-work track-lesson" key={lesson.id}>
                <p className="prep-meta">Lesson {index + 1} of {lessons.length}{lesson.week && ` · ${lesson.week}`}</p>
                <h2>{lesson.title}</h2>

                {lesson.videos.map((v) => (
                    <figure key={v.id}>
                        <iframe
                            src={`https://www.youtube-nocookie.com/embed/${v.id}`}
                            title={v.title}
                            loading="lazy"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allow="encrypted-media; picture-in-picture; fullscreen"
                            allowFullScreen
                        />
                        <figcaption>
                            {v.title} · {v.channel} · {v.language} · {v.minutes} min ·{" "}
                            <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer">Open on YouTube</a>
                        </figcaption>
                    </figure>
                ))}

                {lesson.lectures && (
                    <>
                        <h3>IIT Madras lectures</h3>
                        {lesson.lectures.map((l) => <Lecture key={l.id} lecture={l} />)}
                    </>
                )}

                <h3>Key points</h3>
                <dl>
                    {lesson.points.map(([term, text]) => (
                        <div key={term}><dt>{term}</dt><dd>{text}</dd></div>
                    ))}
                </dl>

                <h3>{lesson.example.title || (lesson.tasks ? "Code" : "Worked example")}</h3>
                <pre className="track-solution"><code>{lesson.example.code}</code></pre>
                {lesson.example.output && (
                    <>
                        <p className="label">Prints (work it out before you look)</p>
                        <details>
                            <summary>Show the output</summary>
                            <pre className="track-solution"><code>{lesson.example.output}</code></pre>
                        </details>
                    </>
                )}

                {lesson.moreExamples?.map((ex) => (
                    <Fragment key={ex.title}>
                        <h3>{ex.title}</h3>
                        <pre className="track-solution"><code>{ex.code}</code></pre>
                        <p className="label">Prints (work it out before you look)</p>
                        <details>
                            <summary>Show the output</summary>
                            <pre className="track-solution"><code>{ex.output}</code></pre>
                            {ex.note && <p>{ex.note}</p>}
                        </details>
                    </Fragment>
                ))}

                {lesson.tasks && (
                    <>
                        <h3>Your task</h3>
                        <ol>{lesson.tasks.map((t) => <li key={t}>{t}</li>)}</ol>
                        <p><b>{lesson.example.title ? "Check your answer:" : "You should see:"}</b> {lesson.expect}</p>
                    </>
                )}

                <h3>{lesson.tasks && !lesson.example.title ? "If it does not work" : "Common mistakes"}</h3>
                <ul>{lesson.mistakes.map((m) => <li key={m}>{m}</li>)}</ul>

                <h3>An interviewer may ask</h3>
                <p>{lesson.ask}</p>

                <Doubts track={track} module={module} lesson={lesson} helper={doubtHelper} />

                <label className="track-done">
                    <input type="checkbox" checked={finished} onChange={(e) => toggle(e.target.checked)} />
                    {lesson.tasks ? "I did the task and can explain it" : "I can explain this"}
                </label>
                {error && <p className="alert alert--error" role="alert">{error}</p>}

                <div className="prep-actions">
                    {count > 0 && <button type="button" className="prep-submit" onClick={() => onPractise(lesson.topics)}>Practise {count} {count === 1 ? "question" : "questions"}</button>}
                    <button type="button" className="prep-secondary" disabled={index === 0} onClick={() => open(index - 1)}>Previous lesson</button>
                    <button type="button" className="prep-secondary" disabled={index === lessons.length - 1} onClick={() => open(index + 1)}>Next lesson</button>
                </div>
            </article>
        </div>
    );
};

export default Lessons;
