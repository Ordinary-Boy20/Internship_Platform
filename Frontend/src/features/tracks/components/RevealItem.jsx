import { useState } from "react";
import { answerTrackItemAPI } from "../services/tracks.api";
import { getErrorMessage } from "../../services/api";

// Interview questions and coding problems: attempt it yourself, compare, then say how it went
const RevealItem = ({ item, onMarked }) => {
    const [draft, setDraft] = useState("");
    const [shown, setShown] = useState(null);
    const [marked, setMarked] = useState(null);
    const [error, setError] = useState("");
    const isCode = item.kind === "code";

    const call = async (body, done) => {
        setError("");
        try {
            done(await answerTrackItemAPI({ key: item.key, ...body }));
        } catch (err) {
            setError(getErrorMessage(err, "Something went wrong"));
        }
    };

    const mark = (knew) => call({ knew }, () => { setMarked(knew); onMarked(knew); });

    return (
        <>
            <div className="prep-form">
                <label htmlFor="track-draft">{isCode ? "Write your solution (any language, nothing is run or saved)" : "Answer in your own words, out loud or here"}</label>
                <textarea id="track-draft" className={isCode ? "track-code" : ""} rows={isCode ? 10 : 5} value={draft}
                    spellCheck={!isCode} onChange={(e) => setDraft(e.target.value)} />
            </div>
            {!shown && (
                <button type="button" className="prep-submit track-start" onClick={() => call({ reveal: true }, setShown)}>
                    {isCode ? "Show a solution" : "Show the model answer"}
                </button>
            )}
            {error && <p className="alert alert--error" role="alert">{error}</p>}
            {shown && (
                <div className="prep-result">
                    {isCode
                        ? <><p className="label">One way to solve it, in Python</p><pre className="track-solution"><code>{shown.solution}</code></pre></>
                        : <><p className="label">Model answer</p><p>{shown.explanation}</p></>}
                    {shown.note && <p className="track-note">{shown.note}</p>}
                    <div className="prep-actions">
                        <button type="button" className={`prep-chip ${marked === true ? "is-on" : ""}`} onClick={() => mark(true)}>I had it</button>
                        <button type="button" className={`prep-chip ${marked === false ? "is-on" : ""}`} onClick={() => mark(false)}>Revise again</button>
                    </div>
                </div>
            )}
        </>
    );
};

export default RevealItem;
