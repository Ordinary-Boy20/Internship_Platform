import {React, useState} from 'react'
import { useParams } from 'react-router-dom'
import { useApply } from '../hooks/apply.hook'
import { useInternshipDetails } from '../hooks/apply.hook'
import "../apply.scss";

const ApplyPage = () => {

  const { id } = useParams(); //Internship ID
  const { apply, error ,loading} = useApply();
  const { internship } = useInternshipDetails(id);

  const [answer, setAnswer] = useState("")
  const [resumeUrl, setResumeUrl] = useState("")
  const [success, setSuccess] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault();

    const res = await apply({
      internshipId: id,
      answers: [
        {
          fieldKey: internship?.formFields?.[0]?.fieldKey || "defaultKey",
          answer: answer
        }
      ],
      resumeUrl
    })
    if (res) {
      setSuccess("Application submitted successfully.")
    }
  }

  if(loading){
    return <div className="apply-status"><div className="spinner" /></div>
    }

    if(error){
        return <h2 className="apply-status apply-status--error">
            {error}
        </h2>
    }

  return (
    <main className="apply-page">
        <div className="apply-card">
        <h1 className="apply-title">Apply Page</h1>

        <form className="apply-form" onSubmit={handleSubmit}>
          <div className="apply-field">
            <label>Why should we hire you?</label>
            <input 
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
            />
          </div>

          <div className="apply-field">
            <label> Resume URL</label>
            <input 
              value={resumeUrl}
              onChange={(e) => setResumeUrl(e.target.value)}
            />
          </div>
          <button className="apply-button" type="submit" disabled={loading}>
            {loading ? "Applying..." : "Apply"}
          </button >
        </form>

          {success && <p className="alert alert--success">{success}</p>}
          {error && <p className="apply-error">{error}</p>}
          </div>

    </main>
  )
}

export default ApplyPage
