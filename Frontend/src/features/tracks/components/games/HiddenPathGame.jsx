import { useState } from "react";
import { SIZE, STEPS, wallBetween, makeMaze } from "./mazeBoard";

const same = (a, b) => a[0] === b[0] && a[1] === b[1];

const fresh = () => {
    const maze = makeMaze();
    return { maze, at: maze.start, hasKey: false, moves: 0, hits: 0, trail: new Set([String(maze.start)]), message: "Find the key, then the exit." };
};

const move = (game, direction) => {
    const { maze, at } = game;
    if (game.hasKey && same(at, maze.exit)) return game;
    const next = [at[0] + STEPS[direction][0], at[1] + STEPS[direction][1]];
    if (next.some((v) => v < 0 || v >= SIZE)) return { ...game, message: "That is the edge of the board." };

    const moves = game.moves + 1;
    if (maze.walls.has(wallBetween(at, next))) {
        return { ...game, moves, hits: game.hits + 1, at: maze.start, hasKey: false, trail: new Set([String(maze.start)]), message: "Hidden wall. Back to the start: remember where it was." };
    }
    const hasKey = game.hasKey || same(next, maze.key);
    let message = hasKey ? "You have the key. Head for the exit." : "Find the key, then the exit.";
    if (same(next, maze.exit)) message = hasKey ? `You escaped in ${moves} moves with ${game.hits} wall hits.` : "The exit is locked. Get the key first.";
    return { ...game, at: next, moves, hasKey, trail: new Set([...game.trail, String(next)]), message };
};

const ARROWS = { ArrowUp: "up", ArrowRight: "right", ArrowDown: "down", ArrowLeft: "left" };

const HiddenPathGame = () => {
    const [game, setGame] = useState(fresh);
    const go = (direction) => setGame((g) => move(g, direction));

    const onKeyDown = (e) => {
        if (!ARROWS[e.key]) return;
        e.preventDefault();
        go(ARROWS[e.key]);
    };

    return (
        <section className="prep-card">
            <div className="track-head"><h2>Hidden path</h2><span className="prep-meta">{game.moves} moves · {game.hits} wall hits</span></div>
            <p>Walls between squares are invisible. Use the buttons, or click the board and use the arrow keys.</p>
            <div className="track-maze" tabIndex={0} onKeyDown={onKeyDown} aria-label="Maze. Use the arrow keys to move.">
                {Array.from({ length: SIZE * SIZE }, (_, i) => {
                    const cell = [Math.floor(i / SIZE), i % SIZE];
                    const here = same(cell, game.at);
                    const icon = here ? "●" : same(cell, game.maze.key) && !game.hasKey ? "🔑" : same(cell, game.maze.exit) ? "🚪" : "";
                    return <div key={i} className={`${game.trail.has(String(cell)) ? "is-trail" : ""} ${here ? "is-me" : ""}`}>{icon}</div>;
                })}
            </div>
            <div className="prep-actions">
                {Object.keys(STEPS).map((d) => <button type="button" key={d} className="prep-secondary" onClick={() => go(d)}>{d}</button>)}
                <button type="button" className="prep-chip" onClick={() => setGame(fresh())}>New maze</button>
            </div>
            <p role="status"><b>{game.message}</b></p>
        </section>
    );
};

export default HiddenPathGame;
