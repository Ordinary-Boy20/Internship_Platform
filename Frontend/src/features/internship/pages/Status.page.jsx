import React from "react";
import { useMyApplication } from "../hooks/application.hook";
import "../status.scss";

const StatusPage = () => {
    const { application, loading, error } = useMyApplication();

    if (loading) {
        return <div className="status-state"><div className="spinner" /></div>;
    }

    if (error) {
        return <div className="status-state status-state--error">{error}</div>;
    }

    if (!application || application.length === 0) {
        return (
            <main className="status-page">
                <div className="status-card">
                    <h1>Application Status</h1>
                    <p>No applications found yet.</p>
                </div>
            </main>
        );
    }

    const app = application[0];

    return (
        <main className="status-page">
            <div className="status-card">
                <h1>Application Status</h1>
                <p className="status-role">
                    {app.internshipId?.title || "Internship"}
                </p>
                <p className="status-company">
                    {app.internshipId?.companyName || "Company"}
                </p>
                <span className={`status-badge status-badge--${app.status}`}>
                    {app.status}
                </span>
            </div>
        </main>
    );
};

export default StatusPage;
