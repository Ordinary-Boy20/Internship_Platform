import { useCallback, useEffect, useState } from "react";
import {
    getPrepCatalogAPI, createMockSessionAPI, listMockSessionsAPI, getMockSessionAPI, finishMockSessionAPI,
} from "../services/prep.api";
import { getErrorMessage } from "../../services/api";
import MockSetup from "../components/mock/MockSetup";
import MockLive from "../components/mock/MockLive";
import { useAudioRecorder } from "../hooks/useAudioRecorder";
import MockReport from "../components/mock/MockReport";
import "../prep.scss";
import "../mock.scss";

const voiceSupported = typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

const Mock = () => {
    const [data, setData] = useState(null);
    const [studyByTopic, setStudyByTopic] = useState({});
    const [settings, setSettings] = useState({
        role: "embedded", mode: "full", level: "realistic", length: 8, company: "", resumeId: "",
        input: voiceSupported ? "voice" : "type", readAloud: true, camera: false,
    });
    const [view, setView] = useState(null); // the interview on screen: { session, settings, turns }
    const [recordings, setRecordings] = useState({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const mic = useAudioRecorder();
    const { prepare, release, clearRecordings } = mic;

    const load = useCallback(() => listMockSessionsAPI()
        .then((list) => {
            setData(list);
            setSettings((prev) => ({ ...prev, resumeId: prev.resumeId || list.resumes[0]?._id || "" }));
        })
        .catch((err) => setError(getErrorMessage(err, "Could not load mock interviews"))), []);

    useEffect(() => {
        load();
        getPrepCatalogAPI().then((c) => setStudyByTopic(c.studyByTopic || {})).catch(() => {});
    }, [load]);

    const openMic = async (input) => input !== "voice" || (await prepare()) || !mic.supported;

    const start = async (override) => {
        const chosen = { ...settings, ...override };
        setError("");
        setBusy(true);
        if (!(await openMic(chosen.input))) {
            setError("Allow microphone access in the browser, or choose to answer by typing.");
            setBusy(false);
            return;
        }
        try {
            const { role, mode, level, length, company, resumeId } = chosen;
            const next = await createMockSessionAPI({ role, mode, level, length, company, resumeId });
            clearRecordings();
            setRecordings({});
            setSettings(chosen);
            setView(next);
        } catch (err) {
            release();
            setError(getErrorMessage(err, "Could not start the interview"));
        }
        setBusy(false);
    };

    const open = async (id) => {
        setError("");
        try {
            const next = await getMockSessionAPI(id);
            // An unfinished interview carries on where it stopped
            if (next.session.status !== "completed" && !(await openMic(settings.input))) {
                setError("Allow microphone access in the browser, or choose to answer by typing.");
                return;
            }
            setRecordings({});
            setView(next);
        } catch (err) {
            setError(getErrorMessage(err, "Could not open that interview"));
        }
    };

    const saved = useCallback((next, turnId, audioUrl) => {
        setView(next);
        if (audioUrl) setRecordings((prev) => ({ ...prev, [turnId]: audioUrl }));
    }, []);

    const sessionId = view?.session._id;
    const finish = useCallback(async () => {
        release();
        try {
            setView(await finishMockSessionAPI(sessionId));
            load();
        } catch (err) {
            setError(getErrorMessage(err, "Could not finish the interview"));
            setView(null);
        }
    }, [sessionId, release, load]);

    const back = () => {
        clearRecordings();
        setRecordings({});
        setView(null);
        setError("");
    };

    if (!data) {
        return (
            <main className="mock-page">
                {error ? <p className="alert alert--error" role="alert">{error}</p> : <p className="muted">Loading...</p>}
            </main>
        );
    }

    if (view && view.session.status !== "completed") {
        return <MockLive view={view} options={settings} mic={mic} onSaved={saved} onFinish={finish} />;
    }

    if (view) {
        return (
            <MockReport view={view} recordings={recordings} studyByTopic={studyByTopic} error={error}
                roleName={data.options.roles.find((r) => r.key === view.session.role)?.name}
                onAgain={back}
                onDrill={() => start({ mode: "drill", role: view.session.role || settings.role })} />
        );
    }

    return (
        <MockSetup data={data} settings={settings} onChange={setSettings} onStart={() => start()} onOpen={open}
            busy={busy} voiceSupported={voiceSupported} error={error} />
    );
};

export default Mock;
