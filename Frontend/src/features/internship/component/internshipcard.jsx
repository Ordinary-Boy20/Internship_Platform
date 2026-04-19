import { useNavigate } from "react-router-dom";
import "../studentDashboard.scss";
import { useAuth } from "../../auth/hooks/useAuth";
import { getDeadlineStatus } from "../utils/date";
import { useAppliedInternships } from "../hooks/application.hook";
import { checkEligibility } from "../utils/checkEligibility";

const InternshipCard = ({ internship }) => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const isProfileIncomplete = !user?.cgpa || !user?.branch || !user?.skills?.length;

    const { cgpaMatch, branchMatch, skillsMatch, reasons } = checkEligibility(internship, user);
    const isEligible = cgpaMatch && branchMatch && skillsMatch;

    const deadlineStatus = getDeadlineStatus(internship.deadline);
    const isExpired = deadlineStatus.type === "expired";
    const isUrgent =
        deadlineStatus.type === "urgent" || deadlineStatus.type === "warning";

    const appliedIds = useAppliedInternships();
    const isApplied = appliedIds.includes(internship._id);

    return (
        <div className="internship-card">
            {isUrgent && <span className="priority-tag">Urgent</span>}

            <div className="internship-card__top">
                <div className="internship-logo">
                    <span>{(internship.companyName || "C").slice(0, 1)}</span>
                </div>

                <div className="internship-title">
                    <h3 className="internship-role">{internship.title}</h3>
                    <p className="internship-company">
                        {internship.companyName} - Campus Drive
                    </p>
                </div>

                {isApplied && (
                    <span className="applied-indicator">
                        Applied
                    </span>
                )}
            </div>

            <div className="internship-meta">
                <span className={`deadline-badge deadline-${deadlineStatus.type}`}>
                    Time: {deadlineStatus.Text}
                </span>

                <span className={`eligibility-pill ${isEligible ? "is-eligible" : "is-ineligible"}`}>
                    {isEligible ? "Eligible" : "Not Eligible"}
                </span>
            </div>

            {!isProfileIncomplete && !isEligible && reasons.length > 0 && (
                <ul className="eligibility-reasons">
                    {reasons.slice(0, 2).map((reason, index) => (
                        <li key={index}>{reason}</li>
                    ))}
                </ul>
            )}

            {isProfileIncomplete && (
                <div className="profile-warning">
                    Complete profile to unlock eligibility
                    <button type="button" onClick={() => navigate("/student/profile")}>
                        Update
                    </button>
                </div>
            )}

            <p className="internship-extra">
                Stipend: {internship.stipend || "Not disclosed"} |{" "}
                Location: {internship.location || "Not specified"} |{" "}
                {internship.type || "-"}
            </p>

            <div className="internship-actions">
                <button
                    className={`apply-button ${isApplied ? "is-applied" : ""}`}
                    disabled={isExpired}
                    onClick={() => navigate(`/student/apply/${internship._id}`)}
                >
                    {isApplied
                        ? "View Application"
                        : isExpired
                        ? "Closed"
                        : "Apply"}
                </button>
            </div>
        </div>
    );
};

export default InternshipCard;
