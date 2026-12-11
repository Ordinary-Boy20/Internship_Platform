import { useEffect, useState } from "react";
import { getMyApplicationAPI } from "../services/application.api";
import { getErrorMessage } from "../../services/api";

// The logged-in student's applications (with the internship populated)
export function useMyApplication() {
    const [application, setApplication] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let active = true;

        getMyApplicationAPI()
            .then((response) => {
                if (active) setApplication(Array.isArray(response?.data) ? response.data : []);
            })
            .catch((err) => {
                if (active) setError(getErrorMessage(err, "An error occurred while fetching your applications"));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    return { application, loading, error };
}

// Ids of internships the student has already applied to
export function useAppliedInternships() {
    const { application, loading } = useMyApplication();
    const appliedIds = application
        .map((app) => app.internshipId?._id)
        .filter(Boolean);

    return { appliedIds, loading };
}
