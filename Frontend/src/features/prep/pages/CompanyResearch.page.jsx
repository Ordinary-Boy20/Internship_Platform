import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getCompanyInsightsAPI, buildCompanyInsightsAPI } from "../services/prep.api";
import { getErrorMessage } from "../../services/api";
import "../plan.scss";

const ROUND = { aptitude: "Aptitude", coding: "Coding", technical: "Technical", hr: "HR", other: "Other" };
const when = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");

const Sources = ({ ids, sources }) => (
    <span className="cr-src">
        {ids.map((id) => {
            const s = sources.find((x) => x.id === id);
            return s ? <a key={id} href={s.url} target="_blank" rel="noopener noreferrer nofollow" title={`${s.site}: ${s.title}`}>{id}</a> : null;
        })}
    </span>
);

const CompanyResearch = () => {
    const [params, setParams] = useSearchParams();
    const [name, setName] = useState(params.get("company") || "");
    const [role, setRole] = useState(params.get("role") || "");
    const [data, setData] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [round, setRound] = useState("all");

    const run = async (fn) => {
        setError(""); setBusy(true);
        try { setData(await fn()); setRound("all"); }
        catch (err) { setError(getErrorMessage(err, "Could not get the research")); }
        finally { setBusy(false); }
    };

    const search = (e) => {
        e.preventDefault();
        const company = name.trim();
        if (company.length < 2) return setError("Enter a company name");
        const wanted = role.trim();
        setParams(wanted ? { company, role: wanted } : { company });
        run(async () => {
            const saved = await getCompanyInsightsAPI(company, wanted);
            return saved.status === "none" ? buildCompanyInsightsAPI(company, wanted) : saved;
        });
    };

    const questions = (data?.questions || []).filter((q) => round === "all" || q.round === round);
    const rounds = [...new Set((data?.questions || []).map((q) => q.round))];

    return (
        <div className="pl-page">
            <header className="pl-top">
                <div>
                    <h1>Company research</h1>
                    <p className="muted">See what students say they were asked at a company, and which skills come up. It searches public web pages, and every item links to where it was seen.</p>
                </div>
                <span className="pl-links"><Link to="/student/plans" className="pl-link">Job plans</Link></span>
            </header>

            <form className="pl-card cr-form" onSubmit={search}>
                <label>Company name
                    <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tata Power, Accenture, Bosch" />
                </label>
                <label>Role or branch (optional)
                    <input value={role} maxLength={60} onChange={(e) => setRole(e.target.value)} placeholder="e.g. electrical GET, embedded engineer, data analyst" />
                </label>
                <button type="submit" className="pl-primary" disabled={busy}>{busy ? "Searching (this can take two minutes)..." : "Find"}</button>
                <span className="pl-hint">LinkedIn is not searched: it does not allow it. Paste a LinkedIn job post into a job plan instead.</span>
            </form>
            {error && <p className="alert alert-error" role="alert">{error}</p>}

            {data && data.status === "none" && (
                <p className="alert">{data.canBuild ? "Nothing saved for this company yet." : "Company research is not set up on this server yet (it needs an AI key and a Groq, Reddit or Brave search key)."}</p>
            )}

            {data && data.status !== "none" && (
                <section className="pl-card" aria-label="Research results">
                    <h2>{data.company}{data.role ? ` · ${data.role}` : ""}</h2>
                    <p className="pl-hint">
                        From {data.postCount} public post{data.postCount === 1 ? "" : "s"}, checked {when(data.fetchedAt)}. These are what strangers wrote online, not official, and they can be wrong or old.{" "}
                        <button type="button" className="pl-secondary" disabled={busy} onClick={() => run(() => buildCompanyInsightsAPI(data.company, data.role, true))}>Refresh</button>
                    </p>
                    {data.warnings?.map((w) => <p key={w} className="pl-hint">{w}</p>)}
                    {data.status === "empty" && <p>No interview questions or skills could be found for this company. Try the full company name, or paste an experience under Practice.</p>}

                    {data.skills.length > 0 && (
                        <>
                            <h3>Skills that come up</h3>
                            <ul className="cr-chips">
                                {data.skills.map((s) => <li key={s.name}>{s.name} <em>x{s.count}</em> <Sources ids={s.sources} sources={data.sources} /></li>)}
                            </ul>
                        </>
                    )}

                    {data.questions.length > 0 && (
                        <>
                            <h3>Questions people reported</h3>
                            <div className="cr-filter" role="group" aria-label="Filter by round">
                                {["all", ...rounds].map((r) => <button key={r} type="button" className={round === r ? "pl-primary" : "pl-secondary"} onClick={() => setRound(r)}>{r === "all" ? "All" : ROUND[r]}</button>)}
                            </div>
                            <ul className="pl-list">
                                {questions.map((q) => (
                                    <li key={q.text}>
                                        <span className="pl-list__main"><span>{q.text}</span><span className="pl-hint">{ROUND[q.round]}{q.topic ? ` · ${q.topic}` : ""} · in {q.count} post{q.count === 1 ? "" : "s"}</span></span>
                                        <Sources ids={q.sources} sources={data.sources} />
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}

                    {data.sources.length > 0 && (
                        <>
                            <h3>Where this came from</h3>
                            <ol className="cr-sources">
                                {data.sources.map((s) => <li key={s.id} value={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.title || s.url}</a> <span className="pl-hint">{s.site}{s.date ? `, ${s.date}` : ""}</span></li>)}
                            </ol>
                        </>
                    )}
                </section>
            )}
        </div>
    );
};

export default CompanyResearch;
