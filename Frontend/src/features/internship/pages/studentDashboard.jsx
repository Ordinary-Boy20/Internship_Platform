import React from "react";
import { useInternship } from "../hooks/internship.hook";
import InternshipCard from "../component/internshipcard";
import "../studentDashboard.scss";
import { checkEligibility } from "../utils/checkEligibility";
import { getDeadlineStatus } from "../utils/date";
import { useAppliedInternships } from "../hooks/application.hook";
import { useState } from "react";
import { useAuth } from "../../auth/hooks/useAuth";

const studentDashboard = () => {
    const { internships, loading, error } = useInternship();
    const { user } = useAuth();
    const [filter, setFilter] = useState("all");
    const [search, setSearch] = useState("");
    const appliedIds = useAppliedInternships();

    const sortedInternships = [...internships].sort(
        (a, b) => new Date(a.deadline) - new Date(b.deadline)
    );

    const filteredInternships = sortedInternships.filter((internship) => {
        const { cgpaMatch, branchMatch, skillsMatch } = checkEligibility(internship, user);
        const isEligible = cgpaMatch && branchMatch && skillsMatch;
        const isApplied = appliedIds.includes(internship._id);
        const deadlineStatus = getDeadlineStatus(internship.deadline);
        const isUrgent =
            deadlineStatus.type === "urgent" || deadlineStatus.type === "warning";
        const matchesSearch =
            !search.trim() ||
            internship.title?.toLowerCase().includes(search.toLowerCase()) ||
            internship.companyName?.toLowerCase().includes(search.toLowerCase());

        if (!matchesSearch) return false;
        if (filter === "eligible") return isEligible;
        if (filter === "applied") return isApplied;
        if (filter === "urgent") return isUrgent;
        return true;
    });

    if (loading) {
        return <div className="dashboard-container"><div className="spinner" /></div>;
    }

    if (error) {
        return <div className="dashboard-container"><p className="alert alert--error">{error}</p></div>;
    }

    return (
        <main className="dashboard-page">
            <div className="dashboard-container">
                <div className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">Available Internships</h1>
                        <p className="dashboard-subtitle">Showing {filteredInternships.length} active opportunities for your batch.</p>
                    </div>
                </div>

                <div className="dashboard-toolbar">
                    <div className="dashboard-search">
                        <span className="search-icon" aria-hidden="true">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="11" cy="11" r="7" />
                                <line x1="20" y1="20" x2="16.5" y2="16.5" />
                            </svg>
                        </span>
                        <input
                            type="text"
                            placeholder="Search by role or company"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="dashboard-filters">
                        <button
                            type="button"
                            className={filter === "all" ? "is-active" : ""}
                            onClick={() => setFilter("all")}
                        >
                            All
                        </button>
                        <button
                            type="button"
                            className={filter === "eligible" ? "is-active" : ""}
                            onClick={() => setFilter("eligible")}
                        >
                            Eligible
                        </button>
                        <button
                            type="button"
                            className={filter === "applied" ? "is-active" : ""}
                            onClick={() => setFilter("applied")}
                        >
                            Applied
                        </button>
                        <button
                            type="button"
                            className={filter === "urgent" ? "is-active" : ""}
                            onClick={() => setFilter("urgent")}
                        >
                            Closing Soon
                        </button>
                    </div>
                </div>

                <div className="internship-grid">
                    {filteredInternships.length === 0 ? (
                        <p className="alert">No Internship Available</p>
                    ) : (
                        filteredInternships.map((internship) => (
                            <InternshipCard key={internship._id} internship={internship} />
                        ))
                    )}
                </div>
            </div>
        </main>
    );
};

export default studentDashboard;
