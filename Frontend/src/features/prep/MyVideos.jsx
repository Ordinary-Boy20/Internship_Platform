import { useEffect, useRef, useState } from "react";
import { addVideo, deleteVideo, freeSpace, getVideoFile, storeError } from "./videoStore";
import { sizeText, videoFileName, videoProblem } from "./videoRules";
import { fixLength } from "./fixLength";
import { localDate } from "./localDate";

const shortDate = (d) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const label = (v) => `${shortDate(v.day)}: ${v.title}`;

const Player = ({ video }) => {
    const [url, setUrl] = useState("");
    const [error, setError] = useState("");
    useEffect(() => {
        let live = true;
        let made = "";
        getVideoFile(video.id).then((blob) => {
            if (!live) return;
            if (!blob) { setError("This video is no longer in your browser."); return; }
            made = URL.createObjectURL(blob); setUrl(made);
        }).catch((e) => { if (live) setError(storeError(e)); });
        return () => { live = false; if (made) URL.revokeObjectURL(made); };
    }, [video.id]);

    if (error) return <p className="alert alert-error" role="alert">{error}</p>;
    if (!url) return <p className="pl-hint">Opening...</p>;
    return <video className="cm-replay__video" controls playsInline src={url} preload="metadata" onLoadedMetadata={fixLength} onError={() => setError("This browser cannot play that video format. Download it and play it in another app, or save it as MP4.")} aria-label={label(video)} />;
};

const Compare = ({ videos }) => {
    const [picked, setPicked] = useState({ left: "", right: "" });
    // Newest is first in the list, so the default pair is the first video ever and the latest one
    const find = (id, fallback) => videos.find((v) => v.id === id) || fallback;
    const left = find(picked.left, videos[videos.length - 1]);
    const right = find(picked.right, videos[0]);
    const side = (key, name, value) => (
        <div className="cm-compare__side">
            <label>{name}
                <select value={value.id} onChange={(e) => setPicked((p) => ({ ...p, [key]: e.target.value }))}>
                    {videos.map((v) => <option key={v.id} value={v.id}>{label(v)}</option>)}
                </select>
            </label>
            <Player key={value.id} video={value} />
            <span className="pl-hint">{value.score === null ? "No score" : `Score ${value.score}`}{value.eye === null ? "" : `, eye contact ${value.eye}%`}</span>
        </div>
    );
    return (
        <div>
            <div className="cm-compare">{side("left", "Earlier", left)}{side("right", "Later", right)}</div>
            <p className="pl-hint">Watch each one for a minute. Compare your eye contact, your pace, how often you say "um", and how you sit.</p>
        </div>
    );
};

const MyVideos = ({ userId, videos, loadError, onChange }) => {
    const [openId, setOpenId] = useState("");
    const [comparing, setComparing] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const input = useRef(null);

    const add = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = ""; // so the same file can be chosen again
        if (!file) return;
        setError(""); setBusy(true);
        try {
            const problem = videoProblem(file, await freeSpace());
            if (problem) { setError(problem); return; }
            await addVideo(userId, file, { day: localDate(), title: file.name.replace(/\.[^.]+$/, "").slice(0, 120) || "My video" });
            await onChange();
        } catch (err) { setError(storeError(err)); } finally { setBusy(false); }
    };
    const download = async (video) => {
        setError("");
        try {
            const blob = await getVideoFile(video.id);
            if (!blob) { setError("This video is no longer in your browser."); return; }
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = videoFileName(video); a.click();
            setTimeout(() => URL.revokeObjectURL(url), 60000);
        } catch (err) { setError(storeError(err)); }
    };
    const remove = async (video) => {
        if (!window.confirm(`Delete the video "${video.title}"? This cannot be undone.`)) return;
        setError("");
        try { await deleteVideo(video.id); await onChange(); } catch (err) { setError(storeError(err)); }
    };

    const total = videos.reduce((n, v) => n + v.size, 0);
    return (
        <section className="pl-card" aria-label="My videos">
            <div className="cm-promptline">
                <h2>My videos</h2>
                <button type="button" className="pl-secondary" onClick={() => input.current?.click()} disabled={busy || Boolean(loadError)}>{busy ? "Saving..." : "Add a video"}</button>
                <input ref={input} type="file" accept="video/*,.mkv" onChange={add} hidden aria-label="Choose a video" />
            </div>
            {(error || loadError) && <p className="alert alert-error" role="alert">{error || loadError}</p>}
            {videos.length === 0 && !loadError && <p className="muted">No videos yet. Turn the camera on, answer today's question and press "Save this video", or add one you recorded on your phone or laptop.</p>}
            {videos.length > 1 && <button type="button" className="cm-link cm-start" onClick={() => setComparing(!comparing)} aria-expanded={comparing}>{comparing ? "Close comparison" : "Compare two videos side by side"}</button>}
            {comparing && videos.length > 1 && <Compare videos={videos} />}
            <ul className="cm-recent">
                {videos.map((v) => (
                    <li key={v.id}>
                        <div className="cm-video">
                            <span className="cm-video__title">{v.title}</span>
                            <span className="pl-hint">{shortDate(v.day)}, {sizeText(v.size)}{v.score === null ? "" : `, score ${v.score}`}{v.eye === null ? "" : `, eye contact ${v.eye}%`}</span>
                            <span className="cm-video__buttons">
                                <button type="button" className="cm-link" onClick={() => setOpenId(openId === v.id ? "" : v.id)} aria-expanded={openId === v.id} aria-label={`${openId === v.id ? "Close" : "Play"} ${v.title}`}>{openId === v.id ? "Close" : "Play"}</button>
                                <button type="button" className="cm-link" onClick={() => download(v)} aria-label={`Download ${v.title}`}>Download</button>
                                <button type="button" className="cm-link" onClick={() => remove(v)} aria-label={`Delete ${v.title}`}>Delete</button>
                            </span>
                        </div>
                        {openId === v.id && <Player video={v} />}
                    </li>
                ))}
            </ul>
            <p className="pl-hint">
                {videos.length > 0 && `${videos.length} video${videos.length === 1 ? "" : "s"}, ${sizeText(total)}. `}
                Videos are saved only in this browser on this device, and never uploaded. Clearing your browser data deletes them, so download any you want to keep. On a shared computer, delete them when you finish.
            </p>
        </section>
    );
};

export default MyVideos;
