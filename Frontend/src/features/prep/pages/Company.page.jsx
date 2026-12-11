import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getCompanyAPI } from "../services/prep.api";
import { getErrorMessage } from "../../services/api";
import "../plan.scss";

const List = ({ items }) => <ul className="co-list">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

const Company = () => {
    const { slug } = useParams();
    const [company, setCompany] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        getCompanyAPI(slug).then(setCompany).catch((e) => setError(getErrorMessage(e, "Could not open this company")));
    }, [slug]);

    if (error) return <div className="pl-page"><p className="alert alert-error" role="alert">{error}</p><Link to="/student/prep" className="pl-link">Back to practice</Link></div>;
    if (!company) return <div className="pl-page"><p className="muted">Loading...</p></div>;

    return (
        <div className="pl-page">
            <header className="pl-top">
                <div>
                    <h1>{company.name}</h1>
                    <p className="muted">{company.sector}. {company.about}</p>
                </div>
                <span className="pl-links">
                    <Link to={`/student/prep?company=${company.slug}`} className="pl-link">Practise {company.name} questions</Link>
                    <Link to="/student/plans" className="pl-link">Make a job plan</Link>
                    <Link to="/student/experiences" className="pl-link">Interview experiences</Link>
                </span>
            </header>

            <section className="pl-card">
                <h2>Topics to focus on</h2>
                <ul className="co-topics">
                    {company.focusTopics.map((t) => (
                        <li key={t.topic}>
                            <Link to={`/student/prep?track=${t.track}&topic=${encodeURIComponent(t.topic)}&company=${company.slug}`}><strong>{t.topic}</strong></Link>
                            <span className="muted small">{t.questions ? `${t.questions} ${company.name} questions` : "general questions"}</span>
                        </li>
                    ))}
                </ul>
            </section>

            <div className="co-columns">
                <section className="pl-card"><h2>How selection usually goes</h2><List items={company.rounds} />
                    <p className="pl-hint">Rounds change every year. Check the Training and Placement Cell notice for the real process.</p></section>
                <section className="pl-card"><h2>What to show on your resume</h2><List items={company.showOnResume} />
                    <Link to="/student/resumes/tailor" className="pl-link">Tailor my resume</Link></section>
            </div>
            <section className="pl-card"><h2>Preparation tips</h2><List items={company.tips} /></section>
        </div>
    );
};

export default Company;
