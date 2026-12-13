import { useEffect, useState } from "react";

const ROUNDS = 25;
const SECONDS = 20;

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const round2 = (n) => Math.round(n * 100) / 100;

// Small expressions whose values are close together, so they have to be worked out
const MAKERS = [
    (base) => { const v = round2(base + rand(-30, 30) / 100); return { text: String(v), value: v }; },
    (base) => { const d = [2, 4, 5, 8][rand(0, 3)]; const n = base * d + rand(-1, 1); return { text: `${n} / ${d}`, value: n / d }; },
    (base) => { const a = round2(base - rand(1, 9) / 10); const b = round2(base - a + rand(-2, 2) / 10); return { text: `${a} + ${b}`, value: a + b }; },
    (base) => { const b = rand(1, 9) / 10; const a = round2(base + b + rand(-2, 2) / 10); return { text: `${a} − ${b}`, value: a - b }; },
    (base) => { const a = rand(2, 5); const b = round2(base / a + rand(-1, 1) / 10); return { text: `${a} × ${b}`, value: a * b }; },
];

const makeRound = () => {
    const base = rand(2, 9);
    return [0, 1, 2].map((id) => {
        const item = MAKERS[rand(0, MAKERS.length - 1)](base);
        return { id, text: item.text, value: Math.round(item.value * 1000) / 1000 };
    });
};

const OrderGame = () => {
    const [game, setGame] = useState(null); // { round, score, cards, picked, left, verdict }

    const start = () => setGame({ round: 1, score: 0, cards: makeRound(), picked: [], left: SECONDS, verdict: null });

    const running = Boolean(game) && !game.verdict && game.round <= ROUNDS;
    useEffect(() => {
        if (!running) return undefined;
        const timer = setInterval(() => setGame((g) => (g.verdict ? g
            : g.left <= 1 ? { ...g, left: 0, verdict: "Time up" } : { ...g, left: g.left - 1 })), 1000);
        return () => clearInterval(timer);
    }, [running, game?.round]);

    const pick = (card) => setGame((g) => {
        if (g.verdict || g.picked.includes(card.id)) return g;
        const picked = [...g.picked, card.id];
        if (picked.length < 3) return { ...g, picked };
        const values = picked.map((id) => g.cards[id].value);
        const right = values[0] <= values[1] && values[1] <= values[2];
        return { ...g, picked, score: g.score + (right ? 1 : 0), verdict: right ? "Correct" : "Wrong order" };
    });

    const next = () => setGame((g) => ({ ...g, round: g.round + 1, cards: makeRound(), picked: [], left: SECONDS, verdict: null }));

    if (!game || game.round > ROUNDS) {
        return (
            <section className="prep-card">
                <h2>Number order</h2>
                <p>Click three values from smallest to largest. {ROUNDS} rounds, {SECONDS} seconds each. Equal values can go either way.</p>
                {game && <p className="track-score">Score: <b>{game.score}</b> of {ROUNDS}</p>}
                <button type="button" className="prep-submit track-start" onClick={start}>{game ? "Play again" : "Start"}</button>
            </section>
        );
    }

    return (
        <section className="prep-card">
            <div className="track-head"><h2>Number order</h2><span className="prep-meta">Round {game.round} of {ROUNDS} · {game.left}s · score {game.score}</span></div>
            <div className="track-cards">
                {game.cards.map((card) => (
                    <button type="button" key={card.id} className={`track-card ${game.picked.includes(card.id) ? "is-picked" : ""}`} onClick={() => pick(card)}>
                        {game.picked.includes(card.id) && <small>{game.picked.indexOf(card.id) + 1}</small>}
                        {card.text}
                    </button>
                ))}
            </div>
            {game.verdict && (
                <div className="prep-actions" role="status">
                    <b>{game.verdict}.</b>
                    <span>{[...game.cards].sort((a, b) => a.value - b.value).map((c) => c.value).join("  ≤  ")}</span>
                    <button type="button" className="prep-submit" onClick={next}>{game.round === ROUNDS ? "See score" : "Next"}</button>
                </div>
            )}
        </section>
    );
};

export default OrderGame;
