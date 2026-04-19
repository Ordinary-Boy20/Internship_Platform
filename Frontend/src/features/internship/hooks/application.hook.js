import { useEffect } from "react";
import { useState } from "react";
import { getMyApplicationAPI } from "../services/application.api";


export function useMyApplication() {

    const [application, setApplication] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)  

    useEffect(() => {
        const fetchApplication = async () => {
            setLoading(true)
            try{
                const response = await getMyApplicationAPI();
                const payload = response?.Data ?? response?.data ?? [];
                setApplication(Array.isArray(payload) ? payload : payload ? [payload] : []);    
            }catch(err){
                setError(
                    err?.response?.data?.message ||
                    err?.message ||
                    "An error occurred while fetching your application"
                )   
            }finally{
                setLoading(false)
            }  
            
        } 
        fetchApplication();

    }, [] )

    return {
        application,
        loading,
        error
    }
    
} 

export function useAppliedInternships() {

    const [appliedIds, setAppliedIds] = useState([]);

        useEffect( () => {
            const fetch = async() => {

                const response = await getMyApplicationAPI();
                const payload = response?.Data ?? response?.data ?? [];
                const app = Array.isArray(payload) ? payload : payload ? [payload] : [];
                const ids = app.map( application => application.internshipId._id);
                setAppliedIds(ids);
            }

            fetch();

        }, [])

        return appliedIds;

}
