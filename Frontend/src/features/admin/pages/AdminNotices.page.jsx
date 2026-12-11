import { useEffect, useState } from "react";
import { getNotices, createNoticeAPI, deleteNoticeAPI } from "../../public/services/public.api";
import { getErrorMessage } from "../../services/api";
import { NOTICE_CATEGORIES } from "../../../constants";
import { NoticeCard } from "../../public/pages/Home.page";
import "../../public/public.scss";

const EMPTY = { title: "", body: "", category: "general", pinned: false, expiresAt: "" };

const AdminNotices = () => {
    const [notices, setNotices] = useState([]);
    const [form, setForm] = useState(EMPTY);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);

    const load = () => getNotices().then(setNotices).catch((err) => setError(getErrorMessage(err, "Could not load notices")));

    useEffect(() => {
        load();
    }, []);

    const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setMessage("");
        setSaving(true);
        try {
            await createNoticeAPI({ ...form, expiresAt: form.expiresAt || undefined });
            setForm(EMPTY);
            setMessage("Notice published.");
            load();
        } catch (err) {
            setError(getErrorMessage(err, "Could not publish the notice"));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this notice?")) return;
        try {
            await deleteNoticeAPI(id);
            load();
        } catch (err) {
            setError(getErrorMessage(err, "Could not delete the notice"));
        }
    };

    return (
        <main className="public-page admin-notices">
            <header className="page-head">
                <h1>Notices</h1>
                <p className="muted">Publish announcements that appear on the home page and the notices page.</p>
            </header>

            <form className="panel-form" onSubmit={handleSubmit}>
                <h2>New notice</h2>
                <label>Title<input value={form.title} onChange={set("title")} maxLength={200} required /></label>
                <label>Message<textarea rows={4} value={form.body} onChange={set("body")} maxLength={2000} required /></label>
                <div className="form-row-inline">
                    <label>Category
                        <select value={form.category} onChange={set("category")}>
                            {NOTICE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                        </select>
                    </label>
                    <label>Expires on (optional)<input type="date" value={form.expiresAt} onChange={set("expiresAt")} /></label>
                    <label className="checkbox-label"><input type="checkbox" checked={form.pinned} onChange={set("pinned")} /> Pin to top</label>
                </div>
                <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? "Publishing..." : "Publish notice"}</button>
                {message && <p className="alert alert--success">{message}</p>}
                {error && <p className="alert alert--error">{error}</p>}
            </form>

            <h2>Published</h2>
            {notices.length === 0 ? <p className="muted">Nothing published yet.</p> : (
                <div className="notice-grid">
                    {notices.map((n) => (
                        <div key={n._id}>
                            <NoticeCard notice={n} />
                            <button type="button" className="btn btn--danger-outline" onClick={() => handleDelete(n._id)}>Delete</button>
                        </div>
                    ))}
                </div>
            )}
        </main>
    );
};

export default AdminNotices;
