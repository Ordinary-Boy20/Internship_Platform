import { useState } from "react";
import { makeBoard, turnTile, flow } from "./pipeBoard";

const END = [[50, 0], [100, 50], [50, 100], [0, 50]];
const SIDES = ["up", "right", "down", "left"];

const PathGame = () => {
    const [board, setBoard] = useState(makeBoard);
    const [turns, setTurns] = useState(0);
    const { lit, solved } = flow(board);

    const turn = (r, c) => {
        if (solved) return;
        setBoard((b) => turnTile(b, r, c));
        setTurns((t) => t + 1);
    };

    const restart = () => {
        setBoard(makeBoard());
        setTurns(0);
    };

    return (
        <section className="prep-card">
            <div className="track-head"><h2>Rotate the path</h2><span className="prep-meta">{turns} {turns === 1 ? "turn" : "turns"}</span></div>
            <p>Click a tile to turn it. Join the arrow at the top left to the exit at the bottom right. Not every tile is needed.</p>
            <div className="track-pipes">
                <span aria-hidden="true">→</span>
                <div className="track-pipes__grid">
                    {board.map((row, r) => row.map((sides, c) => (
                        <button type="button" key={`${r},${c}`} className={lit.has(`${r},${c}`) ? "is-lit" : ""} onClick={() => turn(r, c)}
                            aria-label={`Tile row ${r + 1} column ${c + 1}, open ${sides.map((s) => SIDES[s]).join(" and ")}`}>
                            <svg viewBox="0 0 100 100" aria-hidden="true">
                                <path d={`M ${END[sides[0]]} L 50 50 L ${END[sides[1]]}`} />
                            </svg>
                        </button>
                    )))}
                </div>
                <span aria-hidden="true">→</span>
            </div>
            <div className="prep-actions">
                {solved && <b role="status">Path complete in {turns} turns.</b>}
                <button type="button" className="prep-secondary" onClick={restart}>New puzzle</button>
            </div>
        </section>
    );
};

export default PathGame;
