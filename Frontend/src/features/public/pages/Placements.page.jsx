import { usePublicStats } from "../hooks/usePublicData";
import { Stat } from "./Home.page";
import "../public.scss";

const Placements = () => {
    const { data, loading, error } = usePublicStats();

    if (loading) return <div className="spinner" />;
    if (error) return <p className="alert alert--error">{error}</p>;

    const maxApps = Math.max(1, ...data.byBranch.map((b) => b.applications));
    const shortlistRate = data.applications ? Math.round((data.shortlisted / data.applications) * 100) : 0;

    return (
        <main className="public-page">
            <header className="page-head">
                <h1>Placement &amp; internship stats</h1>
                <p className="muted">Aggregate figures only. No individual student data is shown.</p>
            </header>

            <section className="stat-strip">
                <Stat label="Students" value={data.students} />
                <Stat label="Companies" value={data.companies} />
                <Stat label="Applications" value={data.applications} />
                <Stat label="Shortlist rate" value={`${shortlistRate}%`} />
            </section>

            <section className="public-section">
                <h2>Applications by branch</h2>
                <div className="bars">
                    {data.byBranch.map((b) => (
                        <div className="bar-row" key={b.branch}>
                            <span className="bar-row__label">{b.branch}</span>
                            <div className="bar-row__track">
                                <div className="bar-row__fill" style={{ width: `${(b.applications / maxApps) * 100}%` }} />
                            </div>
                            <span className="bar-row__value">{b.applications} applied · {b.shortlisted} shortlisted</span>
                        </div>
                    ))}
                </div>
            </section>
        </main>
    );
};

export default Placements;
