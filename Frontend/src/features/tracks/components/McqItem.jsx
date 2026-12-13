import { useState } from "react";
import { answerTrackItemAPI } from "../services/tracks.api";
import { getErrorMessage } from "../../services/api";

const McqItem = ({ item, onMarked }) => {
    const [choice, setChoice] = useState(null);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    const pick = async (index) => {
        if (result || choice !== null) return;
        setChoice(index);
        setError("");
        try {
            const next = await answerTrackItemAPI({ key: item.key, choice: index });
            setResult(next);
            onMarked(next.correct);
        } catch (err) {
            setChoice(null);
            setError(getErrorMessage(err, "Could not check that answer"));
        }
    };

    const state = (i) => {
        if (!result) return choice === i ? "is-picked" : "";
        if (i === result.answer) return "is-right";
        return choice === i ? "is-wrong" : "";
    };

    return (
        <>
            <div className="track-options">
                {item.options.map((option, i) => (
                    <button type="button" key={i} className={`track-option ${state(i)}`} onClick={() => pick(i)} aria-disabled={Boolean(result)}>
                        <b>{String.fromCharCode(65 + i)}</b> <span>{option}</span>
                    </button>
                ))}
            </div>
            {error && <p className="alert alert--error" role="alert">{error}</p>}
            {result && (
                <div className="prep-result" role="status">
                    <h3>{result.correct ? "Correct" : "Not quite"}</h3>
                    <p>{result.explanation}</p>
                    {result.note && <p className="track-note">{result.note}</p>}
                    <button type="button" className="prep-secondary" onClick={() => { setChoice(null); setResult(null); }}>Try again</button>
                </div>
            )}
        </>
    );
};

export default McqItem;
