import { useContext } from "react";
import { AuthContext } from "../auth.context";
import { login, register, logout } from "../services/auth.api";


export const useAuth = () => {

    const context = useContext(AuthContext)
    const { user, setUser, loading, setLoading, authError, setAuthError } = context

    const handleLogin = async ({ email, password }) => {
        setLoading(true)
        setAuthError("")
        try{

            const data = await login({ email, password })
            const userData = data?.Data ?? data?.data ?? null
            setUser(userData)
            return userData;

        } catch(err){
            setAuthError(
                err?.response?.data?.message ||
                err?.message ||
                "Login failed"
            )
            return null;
        } finally {
            setLoading(false)
        }
        
    }

    const handleRegister = async ({ name, email, password, role, cgpa, branch, skills }) => {
        setLoading(true)
        setAuthError("")
        try{

            const data = await register({ name, email, password, role, cgpa, branch, skills })
            setUser(data?.Data ?? data?.data ?? null)
            return true;

        }catch(err){
            setAuthError(
                err?.response?.data?.message ||
                err?.message ||
                "Registration failed"
            )
            return false;
        } finally{
            setLoading(false)
        }
        
    }

    const handleLogout = async() => {
        setLoading(true)
        try{
            
            const data = await logout()
            setUser(null)
            setAuthError("")

        } catch(err){

        } finally{  
            setLoading(false)
        }

        

    }

    return { user, loading, authError, handleRegister, handleLogin, handleLogout }

}   

