import "./studyList.scss";

// One-page revision sheet for a topic: ideas to remember and formulas to know.
const RevisionSheet = ({ topic, sheet }) => {
    if (!sheet) return null;
    return (
        <details className="study-list revision">
            <summary>Revision sheet: {topic}</summary>
            <h4>Remember</h4>
            <ul className="revision__points">{sheet.points.map((p) => <li key={p}>{p}</li>)}</ul>
            {sheet.formulas.length > 0 && (
                <>
                    <h4>Formulas and quick facts</h4>
                    <ul className="revision__formulas">{sheet.formulas.map((f) => <li key={f}><code>{f}</code></li>)}</ul>
                </>
            )}
        </details>
    );
};

export default RevisionSheet;
