// Chooses the questions for one practice set.
//   new   : questions never tried first, then the ones scored lowest
//   weak  : the lowest-scored tried questions first, then never-tried ones
//   mixed : random order
export const SET_SIZES = [5, 10, 15, 20, 30];
export const ORDERS = [
    { key: "new", label: "New first" },
    { key: "weak", label: "Weak first" },
    { key: "mixed", label: "Mixed" },
];

const shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

export function pickSet(questions, count, order) {
    const size = count === "all" ? questions.length : Number(count);
    const untried = shuffle(questions.filter((q) => q.best === null || q.best === undefined));
    const tried = questions.filter((q) => q.best !== null && q.best !== undefined).sort((a, b) => a.best - b.best);
    let ordered;
    if (order === "weak") ordered = [...tried, ...untried];
    else if (order === "mixed") ordered = shuffle(questions);
    else ordered = [...untried, ...tried];
    return ordered.slice(0, size);
}
