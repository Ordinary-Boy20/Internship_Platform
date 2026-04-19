import React from 'react'
import "../auth.form.scss"
import "../login.scss"
import {useNavigate,Link} from "react-router-dom"
import { useAuth } from '../hooks/useAuth'
import { useState } from 'react'
import logo from "../../../assets/logo.png"

const Login = () => {
    const navigate = useNavigate();

    const { loading, authError, handleLogin } = useAuth()

    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault() ;
        const user = await handleLogin({email, password})
        if (user) {
            if (user.role === "admin") {
                navigate('/admin/dashboard')
                return
            }
            navigate('/internships')
        }
    }

    if(loading){
        return (<main><h1>Loading.....</h1></main>)
    }

  return (
    <main className="login-page">
        <section className="login-shell">
            <div className="login-brand">
                <img src={logo} alt="Portal logo" />
                <div>
                    <h1>Internship Portal</h1>
                    <p>Admin and student access to internships and applications.</p>
                </div>
            </div>

            <div className="login-panel">
                <h2>User Login</h2>

                <form onSubmit={handleSubmit} className='auth-form'>
                    <div className="input-group">
                        <label htmlFor='email'>Email</label>
                        <input
                            onChange={(e) => { setEmail(e.target.value)}}
                            type='email' id='email' placeholder='Email / Student ID' />
                    </div>

                    <div className="input-group">
                        <label htmlFor='password'>Password</label>
                        <input 
                            onChange={(e) => { setPassword(e.target.value)}}
                            type='password' id='password' placeholder='Password' />
                    </div>

                    <button className='button primary-button login-button'>Login</button>
                </form>
                {authError ? <p className="alert alert--error">{authError}</p> : null}

                <div className="login-links">
                    <Link to={"/register"}>Register as New User</Link>
                </div>
            </div>
        </section>
    </main>
  )
}

export default Login
