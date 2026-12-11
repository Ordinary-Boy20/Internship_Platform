import { useEffect, useState } from "react";
import { getAllInternship } from "../services/internship.api";
import { getErrorMessage } from "../../services/api";

// Internship list. Students receive a `match` object per internship from the server.
export function useInternship() {
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [internships, setInternships] = useState([]);

    useEffect(() => {
        let active = true;

        getAllInternship()
            .then((response) => {
                if (active) setInternships(Array.isArray(response?.data) ? response.data : []);
            })
            .catch((err) => {
                if (active) setError(getErrorMessage(err, "An error occurred while fetching internships"));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    return { internships, loading, error };
}
