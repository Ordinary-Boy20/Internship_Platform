import React from "react";
import "./statusTimeline.scss";

const getStep = (status) => {
  switch (status) {
    case "applied": return 1;
    case "under_review": return 2;
    case "shortlisted":
    case "rejected": return 3;
    default: return 1;
  }
};

// 🔥 NEW: status color logic
const getClass = (stepNumber, currentStep, status) => {
  if (stepNumber > currentStep) return "";

  if (status === "rejected" && stepNumber === 3) {
    return "rejected";
  }

  if (status === "under_review" && stepNumber === 2) {
    return "review";
  }

  return "active";
};

const StatusTimeline = ({ status }) => {
  const step = getStep(status);

  return (
    <div className="timeline">
      <div className={`timeline-step ${step > 1 ? "is-complete" : ""} ${step >= 1 ? "is-active" : ""}`}>
        <span className="timeline-dot">{step > 1 ? "✓" : ""}</span>
        <span className="timeline-label">Applied</span>
      </div>
      <div className="timeline-line" />
      <div className={`timeline-step ${step > 2 ? "is-complete" : ""} ${step >= 2 ? "is-active" : ""}`}>
        <span className="timeline-dot">{step > 2 ? "✓" : ""}</span>
        <span className="timeline-label">Review</span>
      </div>
      <div className="timeline-line" />
      <div className={`timeline-step ${step >= 3 ? "is-active" : ""} ${status === "rejected" ? "is-rejected" : ""}`}>
        <span className="timeline-dot">{step >= 3 && status !== "rejected" ? "✓" : ""}</span>
        <span className="timeline-label">
          {status === "shortlisted" ? "Shortlisted" : status === "rejected" ? "Rejected" : "Final"}
        </span>
      </div>
    </div>
  );
};

export default StatusTimeline;
