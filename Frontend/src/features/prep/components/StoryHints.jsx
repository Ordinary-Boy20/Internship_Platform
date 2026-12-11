import { Link } from "react-router-dom";
import "./studyList.scss";

const PARTS = [
    ["situation", "Situation"],
    ["task", "Task"],
    ["action", "Action"],
    ["result", "Result"],
    ["learning", "Learning"],
];

// For a behavioural question: the student's saved stories that fit it, as a memory aid.
const StoryHints = ({ stories, tags }) => {
    const matching = stories.filter((s) => s.tags?.some((t) => tags.includes(t)));
    return (
        <div className="story-hints">
            <p className="story-hints__title">
                Good stories for this question are about {tags.join(" or ")}.
            </p>
            {matching.length === 0 ? (
                <p className="muted small">
                    You have no saved story for this yet. <Link to="/student/stories">Add one to your story bank</Link>, then answer using it.
                </p>
            ) : (
                matching.map((story) => (
                    <details key={story._id} className="story-hints__item">
                        <summary>{story.title}</summary>
                        <dl>
                            {PARTS.filter(([key]) => story[key]).map(([key, label]) => (
                                <div key={key}><dt>{label}</dt><dd>{story[key]}</dd></div>
                            ))}
                        </dl>
                    </details>
                ))
            )}
        </div>
    );
};

export default StoryHints;
