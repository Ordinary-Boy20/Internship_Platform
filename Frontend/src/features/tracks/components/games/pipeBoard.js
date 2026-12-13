// A pipe tile is described by the two sides it opens: 0 up, 1 right, 2 down, 3 left
export const SIZE = 5;

const STEP = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const rotate = (sides, turns) => sides.map((s) => (s + turns) % 4);

// A random route from the top left to the bottom right that never crosses itself
function findRoute(row = 0, col = 0, seen = new Set(["0,0"])) {
    if (row === SIZE - 1 && col === SIZE - 1) return [[row, col]];
    for (const d of shuffle([0, 1, 2, 3])) {
        const r = row + STEP[d][0];
        const c = col + STEP[d][1];
        if (r < 0 || c < 0 || r >= SIZE || c >= SIZE || seen.has(`${r},${c}`)) continue;
        seen.add(`${r},${c}`);
        const rest = findRoute(r, c, seen);
        if (rest) return [[row, col], ...rest];
    }
    return null;
}

const sideTowards = ([r1, c1], [r2, c2]) => STEP.findIndex(([dr, dc]) => r1 + dr === r2 && c1 + dc === c2);

export function makeBoard() {
    const route = findRoute();
    const board = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => (Math.random() < 0.5 ? [0, 2] : [0, 1])));
    route.forEach((cell, i) => {
        // The route enters the first tile from the left and leaves the last one to the right
        const from = i === 0 ? 3 : sideTowards(cell, route[i - 1]);
        const to = i === route.length - 1 ? 1 : sideTowards(cell, route[i + 1]);
        board[cell[0]][cell[1]] = [from, to];
    });
    return board.map((row) => row.map((sides) => rotate(sides, Math.floor(Math.random() * 4))));
}

export const turnTile = (board, row, col) => board.map((line, r) => line.map((sides, c) => (r === row && c === col ? rotate(sides, 1) : sides)));

// The tiles joined to the start, and whether they reach the exit
export function flow(board) {
    const lit = new Set();
    let solved = false;
    let row = 0;
    let col = 0;
    let entry = 3;
    while (row >= 0 && col >= 0 && row < SIZE && col < SIZE && board[row][col].includes(entry) && !lit.has(`${row},${col}`)) {
        lit.add(`${row},${col}`);
        const exit = board[row][col].find((s) => s !== entry);
        if (row === SIZE - 1 && col === SIZE - 1 && exit === 1) solved = true;
        row += STEP[exit][0];
        col += STEP[exit][1];
        entry = (exit + 2) % 4;
    }
    return { lit, solved };
}
