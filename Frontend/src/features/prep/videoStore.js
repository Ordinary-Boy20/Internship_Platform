// Practice videos kept in this browser (IndexedDB). Nothing here talks to the server.
// Details and the video itself sit in separate stores, so listing never loads the videos.
import { newestFirst } from "./videoRules";

const DB = "practice-videos";

const open = () => new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no storage"));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
        req.result.createObjectStore("details", { keyPath: "id" }).createIndex("userId", "userId");
        req.result.createObjectStore("files");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
});

// Runs one transaction and resolves only when it is really written
const run = async (stores, mode, work) => {
    const db = await open();
    try {
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(stores, mode);
            const req = work(tx);
            tx.oncomplete = () => resolve(req?.result);
            tx.onabort = () => reject(tx.error || new Error("not saved"));
            tx.onerror = () => reject(tx.error);
        });
    } finally { db.close(); }
};

export const listVideos = async (userId) => newestFirst(await run(["details"], "readonly", (tx) => tx.objectStore("details").index("userId").getAll(userId)));

export const addVideo = async (userId, blob, { day, title, score = null, eye = null }) => {
    const details = { id: crypto.randomUUID(), userId, createdAt: Date.now(), day, title, score, eye, size: blob.size, type: blob.type };
    // Asks the browser not to clear these when space runs low. It may say no, and saving still works.
    try { await navigator.storage?.persist?.(); } catch { /* optional */ }
    await run(["details", "files"], "readwrite", (tx) => { tx.objectStore("files").put(blob, details.id); tx.objectStore("details").put(details); });
    return details;
};

export const getVideoFile = (id) => run(["files"], "readonly", (tx) => tx.objectStore("files").get(id));

export const deleteVideo = (id) => run(["details", "files"], "readwrite", (tx) => { tx.objectStore("files").delete(id); tx.objectStore("details").delete(id); });

export const freeSpace = async () => {
    try { const { quota, usage } = await navigator.storage.estimate(); return Math.max(0, quota - usage); } catch { return Infinity; }
};

export const storeError = (e) => (e?.name === "QuotaExceededError"
    ? "There is not enough space left in this browser. Delete a video and try again."
    : "This browser could not save or open the video. Private windows often block this, so use a normal window.");
