import { STAGES } from "../../../constants";
import "./statusTimeline.scss";

// Shows where an application is in the pipeline: Applied -> Shortlisted -> OA -> Interview -> Selected
const StatusTimeline = ({ status }) => {
    const rejected = status === "rejected";
    // "under_review" sits between applied and shortlisted
    const order = STAGES.map((s) => s.value);
    const current = status === "under_review" ? order.indexOf("applied") : order.indexOf(status);

    return (
        <ol className={`timeline ${rejected ? "timeline--rejected" : ""}`} aria-label="Application progress">
            {STAGES.map((stage, index) => {
                const done = !rejected && current >= index;
                const isCurrent = !rejected && current === index;
                return (
                    <li key={stage.value} className={`timeline-step ${done ? "is-done" : ""} ${isCurrent ? "is-current" : ""}`}>
                        <span className="timeline-dot">{done ? "✓" : index + 1}</span>
                        <span className="timeline-label">{stage.label}</span>
                    </li>
                );
            })}
            {rejected && <li className="timeline-step is-rejected"><span className="timeline-dot">×</span><span className="timeline-label">Not selected</span></li>}
        </ol>
    );
};

export default StatusTimeline;
