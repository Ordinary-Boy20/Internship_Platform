import React from "react";
import { useMyApplication } from "../hooks/application.hook";
import StatusTimeline from "../component/statusTimeline";
import "../myApplication.scss";

const MyApplication = () => {
    const { application, loading, error } = useMyApplication();
    const applications = Array.isArray(application) ? application : [];
    const formatDate = (value) => {
        if (!value) return "N/A";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "N/A";
        return date.toLocaleDateString();
    };

    if(loading){
        return <div className="my-application-status"><div className="spinner" /></div>
    }

    return (
        <main className="my-application-page">
            <header className="my-application-header">
                <div>
                    <h1 className="my-application-title">My Applications</h1>
                    <p className="my-application-subtitle">Track your applications and current status.</p>
                </div>
                <div className="my-application-stat">
                    <span>Total</span>
                    <strong>{applications.length}</strong>
                </div>
            </header>

            {error && <p className="alert alert--error">{error}</p>}

            {applications.length === 0 ? (
                <p className="my-application-status">
                    You have not applied to any internships yet.
                </p>
            ) : (
                <section className="application-list">
                    {applications.map((app) => (
                        <article key={app._id} className="application-card">
                            <div className="application-card-main">
                                <div
                                    className="application-logo"
                                    data-brand={(app.internshipId?.companyName || "C").slice(0, 1).toUpperCase()}
                                >
                                    <span>{(app.internshipId?.companyName || "C").slice(0, 1)}</span>
                                </div>
                                <div className="application-info">
                                    <p className="application-company">{app.internshipId?.companyName || "Company"}</p>
                                    <h2 className="application-internship-title">
                                        {app.internshipId?.title || "Internship Title Not Available"}
                                    </h2>
                                </div>
                                <span className={`status-badge status-${app.status || "applied"}`}>
                                    <span className="status-dot" />
                                    {(app.status || "applied").replace("_", " ")}
                                </span>
                            </div>
                            <div className="application-card-footer">
                                <StatusTimeline status={app.status} />
                                <div className="application-meta">
                                    <span className="application-id">ID: {app._id?.slice(-6)}</span>
                                    <span className="application-date">Applied on {formatDate(app.createdAt)}</span>
                                </div>
                            </div>
                        </article>
                    ))}
                </section>

            )}
        </main>
    )

}    

export default MyApplication;
