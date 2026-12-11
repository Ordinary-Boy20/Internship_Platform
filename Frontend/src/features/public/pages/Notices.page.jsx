import { useState } from "react";
import { useNotices } from "../hooks/usePublicData";
import { NOTICE_CATEGORIES } from "../../../constants";
import { NoticeCard } from "./Home.page";
import "../public.scss";

const Notices = () => {
    const [category, setCategory] = useState("");
    const { data, loading, error } = useNotices(category);

    return (
        <main className="public-page">
            <header className="page-head">
                <h1>Notices</h1>
                <p className="muted">Announcements from the Training &amp; Placement Cell.</p>
            </header>

            <div className="chip-row">
                <button type="button" className={!category ? "chip is-active" : "chip"} onClick={() => setCategory("")}>All</button>
                {NOTICE_CATEGORIES.map((c) => (
                    <button
                        key={c.value}
                        type="button"
                        className={category === c.value ? "chip is-active" : "chip"}
                        onClick={() => setCategory(c.value)}
                    >
                        {c.label}
                    </button>
                ))}
            </div>

            {loading && <div className="spinner" />}
            {error && <p className="alert alert--error">{error}</p>}
            {!loading && !error && (data?.length ? (
                <div className="notice-grid">
                    {data.map((n) => <NoticeCard key={n._id} notice={n} />)}
                </div>
            ) : <p className="muted">No notices in this category.</p>)}
        </main>
    );
};

export default Notices;
