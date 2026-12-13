export const SIZE = 6;
export const STEPS = { up: [-1, 0], right: [0, 1], down: [1, 0], left: [0, -1] };

export const wallBetween = (a, b) => [a, b].map(String).sort().join("|");

function reachable(walls, from, to) {
    const seen = new Set([String(from)]);
    const queue = [from];
    while (queue.length) {
        const [r, c] = queue.shift();
        if (r === to[0] && c === to[1]) return true;
        for (const [dr, dc] of Object.values(STEPS)) {
            const next = [r + dr, c + dc];
            if (next.some((v) => v < 0 || v >= SIZE) || seen.has(String(next)) || walls.has(wallBetween([r, c], next))) continue;
            seen.add(String(next));
            queue.push(next);
        }
    }
    return false;
}

// Start top left, exit bottom right, key in the middle area. A wall is kept only if both stay reachable.
export function makeMaze() {
    const start = [0, 0];
    const exit = [SIZE - 1, SIZE - 1];
    const key = [1 + Math.floor(Math.random() * (SIZE - 2)), 1 + Math.floor(Math.random() * (SIZE - 2))];
    const edges = [];
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (r + 1 < SIZE) edges.push(wallBetween([r, c], [r + 1, c]));
            if (c + 1 < SIZE) edges.push(wallBetween([r, c], [r, c + 1]));
        }
    }
    const walls = new Set();
    for (const edge of edges.sort(() => Math.random() - 0.5)) {
        if (walls.size === 16) break;
        walls.add(edge);
        if (!reachable(walls, start, key) || !reachable(walls, key, exit)) walls.delete(edge);
    }
    return { start, exit, key, walls };
}
