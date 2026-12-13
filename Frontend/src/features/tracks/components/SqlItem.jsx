import { useEffect, useState } from "react";
import { answerTrackItemAPI, getTrackTablesAPI } from "../services/tracks.api";
import { getErrorMessage } from "../../services/api";
import ResultTable from "./ResultTable";

const SqlItem = ({ item, onMarked }) => {
    const [query, setQuery] = useState("");
    const [tables, setTables] = useState(null);
    const [run, setRun] = useState(null);
    const [solution, setSolution] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let live = true;
        getTrackTablesAPI(item.key)
            .then((list) => live && setTables(list))
            .catch((err) => live && setError(getErrorMessage(err, "Could not load the tables")));
        return () => { live = false; };
    }, [item.key]);

    const check = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            const next = await answerTrackItemAPI({ key: item.key, query });
            setRun(next);
            if (!next.result.error) onMarked(next.correct);
        } catch (err) {
            setError(getErrorMessage(err, "Could not run the query"));
        }
        setBusy(false);
    };

    const reveal = async () => {
        try {
            setSolution((await answerTrackItemAPI({ key: item.key, reveal: true })).solution);
        } catch (err) {
            setError(getErrorMessage(err, "Could not load the answer"));
        }
    };

    return (
        <>
            <p className="prep-meta">Columns wanted, in this order: {item.columns.join(", ")}</p>
            <details className="track-tables" open>
                <summary>Tables and sample data</summary>
                {tables?.map((t) => <ResultTable key={t.name} caption={t.name} columns={t.columns} rows={t.rows} />)}
            </details>
            <form className="prep-form" onSubmit={check}>
                <label htmlFor="track-sql">Your query</label>
                <textarea id="track-sql" className="track-code" rows={7} value={query} spellCheck={false}
                    placeholder="SELECT ..." onChange={(e) => setQuery(e.target.value)} />
                <div className="prep-actions">
                    <button type="submit" className="prep-submit" disabled={busy || !query.trim()}>{busy ? "Running..." : "Run and check"}</button>
                    <button type="button" className="prep-secondary" onClick={reveal}>Show answer</button>
                </div>
            </form>
            {error && <p className="alert alert--error" role="alert">{error}</p>}
            {run && (
                <div className="prep-result" role="status">
                    <h3>{run.correct ? "Correct" : "Not yet"}</h3>
                    {run.result.error ? <p className="track-error">{run.result.error}</p> : (
                        <>
                            <ResultTable caption="Your result" columns={run.result.columns} rows={run.result.rows} />
                            {!run.correct && <ResultTable caption="Expected result" columns={run.expected.columns} rows={run.expected.rows} />}
                        </>
                    )}
                </div>
            )}
            {solution && <div className="prep-result"><p className="label">One correct query</p><pre className="track-solution"><code>{solution}</code></pre></div>}
        </>
    );
};

export default SqlItem;
