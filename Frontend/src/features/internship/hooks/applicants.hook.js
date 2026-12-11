import { useEffect, useState } from "react";
import { getApplicantsForInternshipAPI, updateApplicationStatusAPI, bulkUpdateStageAPI } from "../services/application.api";
import { applicantSummaryAPI } from "../../ai/services/ai.api";
import { getErrorMessage } from "../../services/api";

export function useApplicantsForInternship(id) {
    const [applicants, setApplicants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [actionError, setActionError] = useState(null);
    const [success, setSuccess] = useState("");
    const [insightLoadingId, setInsightLoadingId] = useState(null);

    useEffect(() => {
        let active = true;

        if (!id) {
            setApplicants([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        getApplicantsForInternshipAPI(id)
            .then((data) => {
                if (active) setApplicants(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                if (active) setError(getErrorMessage(err, "An error occurred while fetching applicants"));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [id]);

    const updateStatus = async (applicationId, status) => {
        setActionError(null);
        setSuccess("");
        try {
            const updated = await updateApplicationStatusAPI(applicationId, status);
            setApplicants((prev) =>
                prev.map((app) => (app._id === applicationId ? { ...app, status: updated.status } : app))
            );
            setSuccess(`Applicant moved to ${updated.status.replace("_", " ")}`);
        } catch (err) {
            setActionError(getErrorMessage(err, "An error occurred while updating status"));
        }
    };

    // AI screening insight for one applicant (falls back to rule-based text if AI is off)
    const generateInsight = async (applicationId) => {
        setActionError(null);
        setInsightLoadingId(applicationId);
        try {
            const { aiInsight, match } = await applicantSummaryAPI(applicationId);
            setApplicants((prev) =>
                prev.map((app) => (app._id === applicationId ? { ...app, aiInsight, match } : app))
            );
        } catch (err) {
            setActionError(getErrorMessage(err, "Could not generate the AI insight"));
        } finally {
            setInsightLoadingId(null);
        }
    };

    // Paste roll numbers (e.g. from the shortlist PDF) and move them all at once
    const bulkMove = async (rollNumbers, status) => {
        setActionError(null);
        setSuccess("");
        try {
            const result = await bulkUpdateStageAPI(id, rollNumbers, status);
            const fresh = await getApplicantsForInternshipAPI(id);
            setApplicants(Array.isArray(fresh) ? fresh : []);
            return result;
        } catch (err) {
            setActionError(getErrorMessage(err, "Could not update the applicants"));
            return null;
        }
    };

    return {
        bulkMove,
        applicants,
        loading,
        error,
        actionError,
        success,
        insightLoadingId,
        updateStatus,
        generateInsight
    };
}
