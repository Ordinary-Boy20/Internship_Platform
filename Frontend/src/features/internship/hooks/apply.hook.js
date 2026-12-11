import { useEffect, useState } from "react";
import { applyToInternshipAPI } from "../services/application.api";
import { getInternshipById } from "../services/internship.api";
import { getErrorMessage } from "../../services/api";

// Submits an application. Returns the created application, or null on failure.
export function useApply() {
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const apply = async (data) => {
        setLoading(true);
        setError(null);
        try {
            return await applyToInternshipAPI(data);
        } catch (err) {
            setError(getErrorMessage(err, "Application failed. Please try again later."));
            return null;
        } finally {
            setLoading(false);
        }
    };

    return { apply, loading, error };
}

// One internship, including its application questions and the student's match
export function useInternshipDetails(id) {
    const [internship, setInternship] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let active = true;
        setLoading(true);

        getInternshipById(id)
            .then((data) => {
                if (active) setInternship(data);
            })
            .catch((err) => {
                if (active) setError(getErrorMessage(err, "Could not load this internship"));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [id]);

    return { internship, loading, error };
}
