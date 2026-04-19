import { useApplicantsForInternship } from "../hooks/applicants.hook"
import { useParams } from "react-router-dom";
import "../applicants.scss";

const ApplicantsPage = () => {
    const { id  } = useParams();
    const { applicants, loading, error, success, updateStatus } = useApplicantsForInternship(id);
    
    if(loading){
        return <div className="applicants-status"><div className="spinner" /></div>
    }
    if(error){
        return <h2 className="applicants-status applicants-status--error">{error}</h2>
    }
  return (
    <main className="applicants-page">
        <header className="applicants-header">
            <p className="applicants-eyebrow">Admin View</p>
            <h2>Applicants</h2>
            <p className="applicants-subtitle">Review candidates and their submitted details.</p>
        </header>

        {/* Applicants mapping */}
        {success && <p className="alert alert--success">{success}</p>}
        {applicants && applicants.length > 0 ? (
            <section className="applicants-grid">
                {applicants.map((app) => (
                    <article key={app._id} className="applicant-card">
                        <div className="applicant-head">
                            <h3>{app.studentId?.name || "Unknown Student"}</h3>
                            <span className={`applicant-status applicant-status--${app.status}`}>
                                {app.status}
                            </span>
                        </div>
                        <div className="applicant-meta">
                            <p><strong>CGPA:</strong> {app.studentId?.cgpa ?? "N/A"}</p>
                            <p><strong>Branch:</strong> {app.studentId?.branch ?? "N/A"}</p>
                            <p><strong>Skills:</strong> {(app.studentId?.skills || []).join(", ") || "N/A"}</p>
                        </div>
                        {app.resumeUrl && (
                            <a className="resume-link" href={app.resumeUrl} target="_blank" rel="noopener noreferrer">
                                View Resume
                            </a>
                        )}

                        {app.answers.map((ans) => (
                            <div key={ans._id} className="applicant-answer">
                                <span>{ans.fieldKey}</span>
                                <p>{ans.answer}</p>
                            </div>
                        ))}
                        <div className="applicant-actions">
                            <button type="button" onClick={() => updateStatus(app._id, "shortlisted")}>
                                Shortlist
                            </button>
                            <button type="button" onClick={() => updateStatus(app._id, "selected")}>
                                Select
                            </button>
                            <button type="button" className="danger" onClick={() => updateStatus(app._id, "rejected")}>
                                Reject
                            </button>
                        </div>
                    </article>
                ))}
            </section>

           
        ) : (
            <p className="applicants-empty">No applicants found.</p>
        )}

      
        

    </main>
  )
}

export default ApplicantsPage
