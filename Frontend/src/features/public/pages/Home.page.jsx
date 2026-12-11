import { Link } from "react-router-dom";
import { usePublicStats, useNotices, usePublicFeatured } from "../hooks/usePublicData";
import { useAuth } from "../../auth/hooks/useAuth";
import "../public.scss";

const daysLeft = (deadline) => {
    const ms = new Date(deadline) - new Date();
    const days = Math.ceil(ms / 86400000);
    return days <= 0 ? "Closes today" : `${days} day${days === 1 ? "" : "s"} left`;
};

const Home = () => {
    const { data: stats } = usePublicStats();
    const { data: notices, loading: noticesLoading } = useNotices();
    const { data: featured, loading: featuredLoading } = usePublicFeatured();
    const { user } = useAuth();

    const dashboardPath = user?.role === "admin" ? "/admin/dashboard" : "/internships";

    return (
        <main className="home">
            {/* HERO */}
            <section className="hero">
                <div className="hero__inner">
                    <div className="hero__copy">
                        <span className="eyebrow">NIT Agartala · Training &amp; Placement Cell</span>
                        <h1>Internship applications for NIT Agartala students</h1>
                        <p className="lead">
                            Openings from partner companies, checked against your CGPA and branch,
                            with every application tracked from submission to result.
                        </p>
                        <div className="actions">
                            {user ? (
                                <Link className="btn btn--primary btn--lg" to={dashboardPath}>Go to my dashboard</Link>
                            ) : (
                                <>
                                    <Link className="btn btn--primary btn--lg" to="/register">Create free account</Link>
                                    <Link className="btn btn--outline btn--lg" to="/login">Log in</Link>
                                </>
                            )}
                        </div>
                        <ul className="trust">
                            <li>Eligibility checked against your CGPA and branch</li>
                            <li>AI help for drafting application answers</li>
                        </ul>
                    </div>

                    <aside className="hero__panel" aria-label="Upcoming deadlines">
                        <div className="panel-head">
                            <h2>Closing soon</h2>
                            <Link to={dashboardPath}>View all</Link>
                        </div>
                        {featuredLoading && <div className="spinner" />}
                        {!featuredLoading && (featured?.length ? (
                            <ul className="deadline-list">
                                {featured.map((i) => (
                                    <li key={i._id}>
                                        <div>
                                            <strong>{i.title}</strong>
                                            <span>{i.companyName}</span>
                                        </div>
                                        <em>{daysLeft(i.deadline)}</em>
                                    </li>
                                ))}
                            </ul>
                        ) : <p className="muted">No open internships right now. Check back soon.</p>)}
                    </aside>
                </div>
            </section>

            {/* STATS */}
            <section className="stats-band" aria-label="Portal statistics">
                <div className="container stats-band__grid">
                    <Stat label="Registered students" value={stats?.students} />
                    <Stat label="Open internships" value={stats?.activeInternships} />
                    <Stat label="Partner companies" value={stats?.companies} />
                    <Stat label="Applications submitted" value={stats?.applications} />
                </div>
            </section>

            {/* FEATURED INTERNSHIPS */}
            <section className="section container">
                <div className="section__head">
                    <div>
                        <h2>Featured internships</h2>
                        <p className="muted">The openings with the nearest deadlines.</p>
                    </div>
                    <Link to={dashboardPath}>Browse all →</Link>
                </div>
                {!featuredLoading && featured?.length > 0 && (
                    <div className="card-grid">
                        {featured.map((i) => (
                            <article className="job-card" key={i._id}>
                                <span className="job-card__type">{i.type?.replace("-", " ")}</span>
                                <h3>{i.title}</h3>
                                <p className="job-card__company">{i.companyName}</p>
                                <dl>
                                    <div><dt>Location</dt><dd>{i.location || "Not specified"}</dd></div>
                                    <div><dt>Stipend</dt><dd>{i.stipend ? `₹${Number(i.stipend).toLocaleString("en-IN")}/mo` : "Not disclosed"}</dd></div>
                                    <div><dt>Min CGPA</dt><dd>{i.eligibility?.minCgpa ?? 0}</dd></div>
                                    <div><dt>Branches</dt><dd>{i.eligibility?.branches?.length ? i.eligibility.branches.join(", ") : "All"}</dd></div>
                                </dl>
                                <div className="job-card__foot">
                                    <span className="badge-deadline">{daysLeft(i.deadline)}</span>
                                    <Link to={user ? dashboardPath : "/login"}>{user ? "View & apply" : "Log in to apply"} →</Link>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            {/* NOTICES */}
            <section className="section container">
                <div className="section__head">
                    <div>
                        <h2>Latest notices</h2>
                        <p className="muted">Announcements from the placement cell.</p>
                    </div>
                    <Link to="/notices">All notices →</Link>
                </div>
                {noticesLoading ? <div className="spinner" /> : (notices?.length ? (
                    <div className="notice-grid">
                        {notices.slice(0, 3).map((n) => <NoticeCard key={n._id} notice={n} />)}
                    </div>
                ) : <p className="muted">No notices yet.</p>)}
            </section>

            {/* HOW IT WORKS */}
            <section className="section steps-section">
                <div className="container">
                    <h2>How it works</h2>
                    <ol className="steps">
                        <li><span>1</span><h3>Complete your profile</h3><p>Add your CGPA, branch and skills once. Every application uses this profile.</p></li>
                        <li><span>2</span><h3>Find a match</h3><p>Each internship shows a match score and clear reasons if you are not eligible.</p></li>
                        <li><span>3</span><h3>Apply in minutes</h3><p>Answer the company's questions. Let AI draft a starting point, then make it yours.</p></li>
                        <li><span>4</span><h3>Track progress</h3><p>See each status change, from under review through to shortlisted.</p></li>
                    </ol>
                </div>
            </section>

            {/* CTA */}
            {!user && (
                <section className="cta-band">
                    <div className="container cta-band__inner">
                        <div>
                            <h2>Ready to start applying?</h2>
                            <p>Registration takes about two minutes.</p>
                        </div>
                        <Link className="btn btn--primary btn--lg" to="/register">Create free account</Link>
                    </div>
                </section>
            )}
        </main>
    );
};

export const Stat = ({ label, value }) => (
    <div className="stat">
        <strong>{value ?? "–"}</strong>
        <span>{label}</span>
    </div>
);

export const NoticeCard = ({ notice }) => (
    <article className={`notice-card notice-card--${notice.category}`}>
        <div className="notice-card__top">
            <span className="notice-tag">{notice.category}</span>
            {notice.pinned && <span className="notice-pin">Pinned</span>}
        </div>
        <h3>{notice.title}</h3>
        <p>{notice.body}</p>
        <small>{new Date(notice.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</small>
    </article>
);

export default Home;
