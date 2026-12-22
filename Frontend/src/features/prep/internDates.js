// Dates on the internship tracker are YYYY-MM-DD strings, so they compare correctly as text.
// Returns the things a student has coming up (apply-by and next-step dates), earliest first, with how many days away each is.
const daysBetween = (from, to) => Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86400000);

export function upcoming(entries, today, nameOf, targets = []) {
    const items = [];
    for (const e of entries) {
        const closed = e.status === "offer" || e.status === "rejected";
        if (e.applyBy && e.status === "interested") items.push({ id: e.targetId, name: nameOf(e), what: "Apply by", date: e.applyBy });
        if (e.nextStepOn && !closed) items.push({ id: e.targetId, name: nameOf(e), what: e.nextStep || "Next step", date: e.nextStepOn });
    }
    // A researched closing date matters only for a target the student is tracking and has not applied to yet
    for (const t of targets) {
        const e = entries.find((x) => x.targetId === t.id);
        if (t.deadline && e && e.status === "interested" && !e.applyBy) items.push({ id: t.id, name: t.name, what: "Listed closing date", date: t.deadline });
    }
    return items
        .map((i) => ({ ...i, days: daysBetween(today, i.date) }))
        .sort((a, b) => a.days - b.days);
}

export const dayWords = (days) => (days < 0 ? `${-days} day${days === -1 ? "" : "s"} ago` : days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`);
