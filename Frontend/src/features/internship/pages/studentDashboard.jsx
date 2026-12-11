import React, { useState } from "react";
import { useInternship } from "../hooks/internship.hook";
import { useAppliedInternships } from "../hooks/application.hook";
import InternshipCard from "../component/internshipcard";
import { getDeadlineStatus } from "../utils/date";
import "../studentDashboard.scss";
import "../../ai/ai.scss";

const FILTERS = [
    { key: "all", label: "All" },
    { key: "eligible", label: "Eligible" },
    { key: "applied", label: "Applied" },
    { key: "urgent", label: "Closing Soon" }
];

const StudentDashboard = () => {
    const { internships, loading, error } = useInternship();
    const { appliedIds } = useAppliedInternships();
    const [filter, setFilter] = useState("all");
    const [search, setSearch] = useState("");

    const sortedInternships = [...internships].sort(
        (a, b) => new Date(a.deadline) - new Date(b.deadline)
    );

    const filteredInternships = sortedInternships.filter((internship) => {
        const isEligible = Boolean(internship.match?.eligible);
        const isApplied = appliedIds.includes(String(internship._id));
        const deadlineStatus = getDeadlineStatus(internship.deadline);
        const isUrgent = deadlineStatus.type === "urgent" || deadlineStatus.type === "warning";
        const query = search.trim().toLowerCase();
        const matchesSearch =
            !query ||
            internship.title?.toLowerCase().includes(query) ||
            internship.companyName?.toLowerCase().includes(query);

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
                        <p className="dashboard-subtitle">
                            Showing {filteredInternships.length} opportunities, ranked by your match score when you apply.
                        </p>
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
                        {FILTERS.map((f) => (
                            <button
                                key={f.key}
                                type="button"
                                className={filter === f.key ? "is-active" : ""}
                                onClick={() => setFilter(f.key)}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="internship-grid">
                    {filteredInternships.length === 0 ? (
                        <p className="alert">No internships available</p>
                    ) : (
                        filteredInternships.map((internship) => (
                            <InternshipCard
                                key={internship._id}
                                internship={internship}
                                isApplied={appliedIds.includes(String(internship._id))}
                            />
                        ))
                    )}
                </div>
            </div>
        </main>
    );
};

export default StudentDashboard;
