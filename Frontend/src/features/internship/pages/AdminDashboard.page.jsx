import React, { useEffect, useState } from "react";
import { getAllInternship } from "../services/internship.api";
import { useApplicantsForInternship } from "../hooks/applicants.hook";
import "../adminDashboard.scss";

const ApplicantsPreview = ({ internshipId }) => {
    const { applicants, loading, error } = useApplicantsForInternship(internshipId);

    if (loading) {
        return <p className="admin-applicants__status">Loading applicants...</p>;
    }
    if (error) {
        return <p className="admin-applicants__status admin-applicants__status--error">{error}</p>;
    }
    if (!applicants.length) {
        return <p className="admin-applicants__status">No applicants yet.</p>;
    }

    return (
        <ul className="admin-applicants__list">
            {applicants.map((app) => (
                <li key={app._id}>
                    <span>{app.studentId?.name || "Unknown"}</span>
                    <span className={`admin-applicants__badge admin-applicants__badge--${app.status}`}>
                        {app.status}
                    </span>
                </li>
            ))}
        </ul>
    );
};

const AdminDashboardPage = () => {
    const [internships, setInternships] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchInternships = async () => {
            setLoading(true);
            try {
                const response = await getAllInternship();
                const data = response?.data ?? response?.Data ?? [];
                setInternships(Array.isArray(data) ? data : []);
            } catch (err) {
                setError(
                    err?.response?.data?.message ||
                    err?.message ||
                    "Failed to load internships"
                );
            } finally {
                setLoading(false);
            }
        };
        fetchInternships();
    }, []);

    return (
        <main className="admin-dashboard">
            <header className="admin-dashboard__header">
                <div>
                    <h1>Admin Dashboard</h1>
                    <p>Manage internships and review applicants.</p>
                </div>
                <div className="admin-dashboard__actions">
                    <a href="/admin/create-internship">Create Internship</a>
                </div>
            </header>

            {loading && <div className="admin-dashboard__status"><div className="spinner" /></div>}
            {error && <p className="admin-dashboard__status admin-dashboard__status--error">{error}</p>}

            <section className="admin-dashboard__grid">
                {internships.map((internship) => (
                    <article key={internship._id} className="admin-dashboard__card">
                        <div className="admin-dashboard__card-head">
                            <h2>{internship.title}</h2>
                            <span className="admin-dashboard__company">{internship.companyName}</span>
                        </div>
                        <p className="admin-dashboard__desc">{internship.description || "No description provided."}</p>
                        <div className="admin-dashboard__meta">
                            <span>Deadline: {new Date(internship.deadline).toLocaleDateString()}</span>
                            <a href={`/admin/internship/${internship._id}/applicants`}>View all applicants</a>
                        </div>
                        <div className="admin-applicants">
                            <h3>Applicants</h3>
                            <ApplicantsPreview internshipId={internship._id} />
                        </div>
                    </article>
                ))}
            </section>
        </main>
    );
};

export default AdminDashboardPage;
