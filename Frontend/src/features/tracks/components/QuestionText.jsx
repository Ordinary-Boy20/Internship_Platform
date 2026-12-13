// Question text where ``` fences mark code that must keep its layout
const QuestionText = ({ text }) => (
    <div className="track-text">
        {text.split("```").map((part, i) => (i % 2
            ? <pre key={i}><code>{part.replace(/^\n|\n$/g, "")}</code></pre>
            : part.trim() && <p key={i}>{part.trim()}</p>))}
    </div>
);

export default QuestionText;
