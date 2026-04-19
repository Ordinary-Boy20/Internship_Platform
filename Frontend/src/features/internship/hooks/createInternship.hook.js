import { createInternship } from "../services/internship.api";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

export function useCreateInternship() {
    const navigate = useNavigate();

    const [error, setError] = useState(null)
    const [loading, setLoading] = useState(false)
    const [createdInternship, setCreatedInternship] = useState(null);

    const handleCreateInternship = async (data) => {
        setLoading(true)
        setError(null)
        try{
            const response = await createInternship(data);
            setCreatedInternship(response);
            navigate("/admin/dashboard", { replace: true });
        }catch(err){
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "An error occurred while creating the internship"
            )
        }finally{
  
            setLoading(false)
        }
    }

    return{
        handleCreateInternship,
        createdInternship,
        loading,
        error   
    }

}