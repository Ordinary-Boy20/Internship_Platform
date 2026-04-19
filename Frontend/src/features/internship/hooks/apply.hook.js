import { useEffect, useState } from "react";
import { applyToInternshipAPI } from "../services/application.api";
import { getInternshipById } from "../services/internship.api";


export function useApply() {


    const [error, setError] = useState(null)
    const [loading, setLoading] = useState(false)

        
        const apply = async (data) => {
            setLoading(true)
            try {
                const response = await applyToInternshipAPI(data);
                return response;

            } catch (error) {
                setError(
                    error?.response?.data?.message ||
                    error?.message ||
                    "Application failed. Please try again later.");
            
            }finally{
                setLoading(false)
            }
        };

    return {
        apply,
        loading,
        error
    }
}

export const useInternshipDetails = (id) => {
    const [internship, setInternship] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect( () => {
        const fetchInternship = async () => {
            try{
                const response = await getInternshipById(id);
                setInternship(response?.Data ?? response?.data ?? null);
            }catch(err){
                console.log(err);
            }finally {
                setLoading(false);
            }
        }

        fetchInternship();
    }, [id])

    return { internship, loading };
}


