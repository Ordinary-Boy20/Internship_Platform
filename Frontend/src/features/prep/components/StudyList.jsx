import "./studyList.scss";

const KIND_LABEL = { course: "Course", article: "Article", book: "Book", practice: "Practice" };

// Where to study a topic: checked links and book titles from the server's catalogue.
const StudyList = ({ topic, resources, open = false }) => {
    if (!resources?.length) return null;
    return (
        <details className="study-list" open={open}>
            <summary>Where to study {topic}</summary>
            <ul>
                {resources.map((r) => (
                    <li key={r.title}>
                        <span className="study-kind">{KIND_LABEL[r.kind] || r.kind}</span>
                        {r.url
                            ? <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a>
                            : <span>{r.title}</span>}
                    </li>
                ))}
            </ul>
        </details>
    );
};

export default StudyList;
