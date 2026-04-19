import { useState , useEffect } from "react";
import { getApplicantsForInternshipAPI, updateApplicationStatusAPI } from "../services/application.api";



export function useApplicantsForInternship(id) {
    const [applicants, setApplicants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState("");

    useEffect(() => {

        const fetchApplicants = async () => {

            setLoading(true);
            if (!id) {
                setApplicants([]);
                setLoading(false);
                return;
            }
            try{
                const response = await getApplicantsForInternshipAPI(id);
                setApplicants(Array.isArray(response) ? response : response?.data ?? []);
            }catch(err){
                setError(
                    err?.response?.data?.message ||
                    err?.message ||
                    "An error occurred while fetching applicants"
                );
            }finally{
                setLoading(false);
            }
        }

        fetchApplicants();
    }, [id])

    const updateStatus = async (applicationId, status) => {
        try{
            const updated = await updateApplicationStatusAPI(applicationId, status);
            setApplicants((prev) =>
                prev.map((app) => (app._id === applicationId ? { ...app, status: updated.status } : app))
            );
            setSuccess("Status updated");
        }catch(err){
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "An error occurred while updating status"
            );
        }
    }

    return {
        applicants,
        loading,
        error,
        success,
        updateStatus
    }
}
