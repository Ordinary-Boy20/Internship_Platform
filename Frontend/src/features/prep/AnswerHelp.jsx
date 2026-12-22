import { useEffect, useState } from "react";
import { getCommAnswersAPI, saveCommOwnAnswerAPI, deleteCommOwnAnswerAPI } from "./services/prep.api";
import { getErrorMessage } from "../services/api";

// Shows the sample answer for a prompt and lets the student write their own prepared answer beside it
const AnswerHelp = ({ promptId, startOpen = false }) => {
    const [data, setData] = useState(null);
    const [open, setOpen] = useState(startOpen);
    const [draft, setDraft] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // Fetched when the panel is first opened, and again for a different prompt
    useEffect(() => {
        if (!open || !promptId) return undefined;
        let live = true;
        setData(null); setMessage(""); setError("");
        getCommAnswersAPI(promptId)
            .then((d) => { if (live) { setData(d); setDraft(d.own?.text || ""); } })
            .catch((e) => { if (live) setError(getErrorMessage(e, "Could not load the answers")); });
        return () => { live = false; };
    }, [open, promptId]);

    const save = async () => {
        setBusy(true); setError(""); setMessage("");
        try {
            const own = await saveCommOwnAnswerAPI(promptId, draft);
            setData((d) => ({ ...d, own })); setMessage("Saved. Only you can see it.");
        } catch (e) { setError(getErrorMessage(e, "Could not save your answer")); } finally { setBusy(false); }
    };
    const remove = async () => {
        if (!window.confirm("Delete your saved answer for this question?")) return;
        setBusy(true); setError(""); setMessage("");
        try { await deleteCommOwnAnswerAPI(promptId); setData((d) => ({ ...d, own: null })); setDraft(""); setMessage("Deleted."); }
        catch (e) { setError(getErrorMessage(e, "Could not delete")); } finally { setBusy(false); }
    };

    return (
        <div className="cm-help">
            <button type="button" className="cm-link" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? "Hide sample and my answer" : "Sample answer and my own answer"}</button>
            {open && (
                <div className="cm-help__body">
                    {error && <p className="alert alert-error" role="alert">{error}</p>}
                    {!data && !error && <p className="pl-hint">Loading...</p>}
                    {data && (
                        <>
                            <div className="cm-answer">
                                <h3>Sample answer</h3>
                                <p>{data.model}</p>
                                <p className="pl-hint">A sample, not the only right answer. It uses an example student, Riya, so put your own details in. Do not memorise it word for word, because interviewers notice. Copy the shape: start with the point, add a reason or an example, and finish clearly.</p>
                            </div>
                            <div className="cm-answer">
                                <h3>My own answer</h3>
                                <p className="pl-hint">Write the answer you want to give in your own words, and compare it with the sample and with what you said out loud. Saved only for you.</p>
                                <textarea value={draft} rows={6} maxLength={3000} onChange={(e) => setDraft(e.target.value)} aria-label="My prepared answer" placeholder="Your own words, as you would say them." />
                                <div className="cm-actions">
                                    {message && <span className="pl-hint cm-ok" role="status">{message}</span>}
                                    {data.own && <button type="button" className="pl-secondary" onClick={remove} disabled={busy}>Delete</button>}
                                    <button type="button" className="pl-primary" onClick={save} disabled={busy || !draft.trim() || draft.trim() === (data.own?.text || "")}>{busy ? "Saving..." : "Save my answer"}</button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default AnswerHelp;
