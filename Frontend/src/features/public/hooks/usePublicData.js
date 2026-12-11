import { useEffect, useState } from "react";
import { getPublicStats, getNotices, getFeaturedInternships } from "../services/public.api";
import { getErrorMessage } from "../../services/api";

// Loads a value once on mount, tracking loading and error state
function useLoader(loader, deps = []) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let active = true;
        setLoading(true);
        loader()
            .then((result) => active && setData(result))
            .catch((err) => active && setError(getErrorMessage(err, "Could not load data")))
            .finally(() => active && setLoading(false));
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    return { data, loading, error };
}

export const usePublicStats = () => useLoader(getPublicStats);
export const useNotices = (category) => useLoader(() => getNotices(category), [category]);
export const usePublicFeatured = () => useLoader(getFeaturedInternships);
