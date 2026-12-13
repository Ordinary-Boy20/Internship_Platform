const ResultTable = ({ columns, rows, caption }) => (
    <div className="track-table">
        <table>
            {caption && <caption>{caption}</caption>}
            <thead><tr>{columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
            <tbody>
                {rows.map((row, r) => (
                    <tr key={r}>{row.map((v, i) => <td key={i}>{v === null ? <em>NULL</em> : String(v)}</td>)}</tr>
                ))}
            </tbody>
        </table>
        {!rows.length && <p className="muted small">No rows.</p>}
    </div>
);

export default ResultTable;
