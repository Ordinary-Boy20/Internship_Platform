import { useEffect, useState } from "react";
import { getAllInternship } from "../services/internship.api";
import { useNavigate } from "react-router";

export function useInternship() {
    const navigate = useNavigate();

    const [error, setError] = useState(null)
    const [loading, setLoading] = useState(true)
    const [ internships, setInternships ] = useState([])

    useEffect(() => {
        
    const handleInternship = async () => {
        setLoading(true)
        try{
            const response = await getAllInternship()
            setInternships(response?.Data ?? response?.data ?? [])
        }catch(err){
            if (err?.response?.status === 401) {
                setError("Please login to view internships.");
                navigate("/login", { replace: true });
                return;
            }
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "An error occurred while fetching internships"
            )   
        }finally{
            setLoading(false)
        }
    }

    handleInternship()

}, [navigate])

    return {
        internships,
        loading,
        error
    }
}
