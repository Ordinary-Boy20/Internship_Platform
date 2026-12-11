import { useNavigate } from "react-router-dom";
import "../studentDashboard.scss";
import { useAuth } from "../../auth/hooks/useAuth";
import { getDeadlineStatus } from "../utils/date";

const matchTone = (score) => (score >= 70 ? "is-high" : score >= 40 ? "is-mid" : "is-low");

const InternshipCard = ({ internship, isApplied }) => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const match = internship.match;
    const isEligible = Boolean(match?.eligible);
    const isProfileIncomplete = !user?.skills?.length;

    const deadlineStatus = getDeadlineStatus(internship.deadline);
    const isExpired = deadlineStatus.type === "expired";
    const isUrgent = deadlineStatus.type === "urgent" || deadlineStatus.type === "warning";

    return (
        <div className="internship-card">
            {isUrgent && <span className="priority-tag">Urgent</span>}

            <div className="internship-card__top">
                <div className="internship-logo">
                    <span>{(internship.companyName || "C").slice(0, 1)}</span>
                </div>

                <div className="internship-title">
                    <h3 className="internship-role">{internship.title}</h3>
                    <p className="internship-company">{internship.companyName}</p>
                </div>

                {isApplied && <span className="applied-indicator">Applied</span>}
            </div>

            <div className="internship-meta">
                <span className={`deadline-badge deadline-${deadlineStatus.type}`}>
                    Time: {deadlineStatus.Text}
                </span>

                <span className={`eligibility-pill ${isEligible ? "is-eligible" : "is-ineligible"}`}>
                    {isEligible ? "Eligible" : "Not Eligible"}
                </span>

                {match && (
                    <span className={`match-chip ${matchTone(match.score)}`}>
                        {match.score}% match
                    </span>
                )}
            </div>

            {match && !isEligible && match.reasons.length > 0 && (
                <ul className="eligibility-reasons">
                    {match.reasons.slice(0, 2).map((reason) => (
                        <li key={reason}>{reason}</li>
                    ))}
                </ul>
            )}

            {isProfileIncomplete && (
                <div className="profile-warning">
                    Add your skills to improve your match score
                    <button type="button" onClick={() => navigate("/student/profile")}>
                        Update
                    </button>
                </div>
            )}

            <p className="internship-extra">
                Stipend: {internship.stipend || "Not disclosed"} | Location: {internship.location || "Not specified"} | {internship.type || "-"}
            </p>

            <div className="internship-actions">
                <button
                    className={`apply-button ${isApplied ? "is-applied" : ""}`}
                    disabled={isExpired && !isApplied}
                    onClick={() => navigate(isApplied ? "/student/myApplication" : `/student/apply/${internship._id}`)}
                >
                    {isApplied ? "View Application" : isExpired ? "Closed" : "Apply"}
                </button>
                <button type="button" className="prepare-button" onClick={() => navigate(`/student/job-prep?internship=${internship._id}`)}>
                    Prepare
                </button>
                <button type="button" className="prepare-button" onClick={() => navigate(`/student/resumes/tailor?listing=${internship._id}`)}>
                    Tailor resume
                </button>
                <button type="button" className="prepare-button" onClick={() => navigate(`/student/plans?listing=${internship._id}`)}>
                    Make a plan
                </button>
            </div>
        </div>
    );
};

export default InternshipCard;
