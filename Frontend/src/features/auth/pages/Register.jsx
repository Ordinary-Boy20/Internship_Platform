import React from 'react'
import "../auth.form.scss"
import { useNavigate,Link } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { useState } from 'react'
import logo from "../../../assets/logo.png" 
import "../register.scss"

const Register = () => {
    const navigate = useNavigate();

    const { loading, authError, handleRegister } = useAuth()

    const [name, setName] = useState("")

    const [email, setEmail] = useState("")

    const [password, setPassword] = useState("")

    const [role, setRole] = useState("student")

    const [cgpa, setCgpa] = useState("")

    const [branch, setBranch] = useState("CSE")
    const [skillsText, setSkillsText] = useState("")


    const handleSubmit = async (e) => {
        e.preventDefault() ;
        const ok = await handleRegister({
            name,
            email,
            password,
            role,
            cgpa: role === "student" ? Number(cgpa) : undefined,
            branch: role === "student" ? branch : undefined,
            skills: role === "student"
                ? skillsText.split(",").map((s) => s.trim()).filter(Boolean)
                : undefined
        })
        if (ok) {
            navigate("/internships")
        }
    }

    if(loading){
        return (<main><h1>Loading.....</h1></main>)
    }

  return (
   <main className="login-page">
  <section className="login-shell">

    {/* LEFT SIDE (Branding same as login) */}
    <div className="login-brand">
      <img src={logo} alt="Portal logo" />
      <div>
        <h1>Internship Portal</h1>
        <p>Create your account to apply for internships.</p>
      </div>
    </div>

    {/* RIGHT SIDE (Form) */}
    <div className="login-panel">
      <h2>Register</h2>

      <form onSubmit={handleSubmit} className="auth-form">

        <div className="input-group">
          <label>Username</label>
          <input
            onChange={(e) => setName(e.target.value)}
            type="text"
            placeholder="Enter your username"
          />
        </div>

        <div className="input-group">
          <label>Email</label>
          <input
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            placeholder="Enter your email"
          />
        </div>

        <div className="input-group">
          <label>Password</label>
          <input
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            placeholder="Enter your password"
          />
        </div>

        <div className="input-group">
          <label>Role</label>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        {role === "student" && (
          <>
            <div className="input-group">
              <label>CGPA</label>
              <input
                onChange={(e) => setCgpa(e.target.value)}
                type="number"
                placeholder="Enter your CGPA"
              />
            </div>

            <div className="input-group">
              <label>Branch</label>
              <select value={branch} onChange={(e) => setBranch(e.target.value)}>
                <option value="CSE">CSE</option>
                <option value="EE">EE</option>
                <option value="ME">ME</option>
                <option value="Civil">Civil</option>
                <option value="ECE">ECE</option>
              </select>
            </div>

            <div className="input-group">
              <label>Skills</label>
              <input
                onChange={(e) => setSkillsText(e.target.value)}
                type="text"
                placeholder="Node, React, ML..."
              />
            </div>
          </>
        )}

        <button className="button primary-button login-button">
          Register
        </button>
      </form>

      {authError && <p className="alert alert--error">{authError}</p>}

      <div className="login-links">
        <Link to="/login">Already have an account? Login</Link>
      </div>
    </div>

  </section>
</main>
  )
}

export default Register
