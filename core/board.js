export const ROW = 20;
export const COL = 10;
export const VACANT = '#ecf0f1';

function createEmptyRow() {
    return Array(COL).fill(VACANT);
}

function isCellBlocked(board, col, row) {
    if (col < 0 || col >= COL || row >= ROW) {
        return true;
    }
    if (row < 0) {
        return false;
    }
    return board[row][col] !== VACANT;
}

function isRowFull(row) {
    for (let c = 0; c < COL; c++) {
        if (row[c] === VACANT) {
            return false;
        }
    }
    return true;
}

function hasAugmentSafe(hasAugmentFn, id) {
    if (typeof hasAugmentFn !== 'function') {
        return false;
    }
    return Boolean(hasAugmentFn(id));
}

function isTPiece(pieceState) {
    if (!pieceState) {
        return false;
    }
    return pieceState.type === 'T' || pieceState.color === 'purple';
}

function hasToppedOut(pieceState) {
    const { matrix, y } = pieceState;
    for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c] !== 0 && y + r < 0) {
                return true;
            }
        }
    }
    return false;
}

function stampPieceOnBoard(board, pieceState) {
    const { matrix, x, y, color } = pieceState;
    for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c] !== 0) {
                board[y + r][x + c] = color;
            }
        }
    }
}

function clearFullRows(board) {
    const clearedRows = [];
    for (let r = 0; r < ROW; r++) {
        if (isRowFull(board[r])) {
            clearedRows.push(r);
            board.splice(r, 1);
            board.unshift(createEmptyRow());
        }
    }
    return clearedRows;
}

function applyBlackHole(board, rng) {
    let clearedCount = 0;
    for (let r = 0; r < ROW; r++) {
        for (let c = 0; c < COL; c++) {
            if (board[r][c] !== VACANT && rng() < 0.5) {
                board[r][c] = VACANT;
                clearedCount++;
            }
        }
    }
    return clearedCount;
}

function removeBottomRow(board) {
    board.splice(ROW - 1, 1);
    board.unshift(createEmptyRow());
}

export function createEmptyBoard() {
    const board = [];
    for (let r = 0; r < ROW; r++) {
        board.push(createEmptyRow());
    }
    return board;
}

export function hasCollision(board, x, y, matrix) {
    for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c] === 0) {
                continue;
            }
            if (isCellBlocked(board, x + c, y + r)) {
                return true;
            }
        }
    }
    return false;
}

export function getGhostY(board, x, y, matrix) {
    let ghostY = y;
    while (!hasCollision(board, x, ghostY + 1, matrix)) {
        ghostY++;
    }
    return ghostY;
}

export function checkTSpin(board, pieceState, lastActionWasRotate) {
    if (!lastActionWasRotate || !isTPiece(pieceState)) {
        return false;
    }
    const centerC = pieceState.x + 1;
    const centerR = pieceState.y + 1;
    const corners = [
        [centerC - 1, centerR - 1],
        [centerC + 1, centerR - 1],
        [centerC - 1, centerR + 1],
        [centerC + 1, centerR + 1]
    ];
    let filledCorners = 0;
    for (let i = 0; i < corners.length; i++) {
        const [col, row] = corners[i];
        if (isCellBlocked(board, col, row)) {
            filledCorners++;
        }
    }
    return filledCorners >= 3;
}

export function lockAndClearBoard(board, pieceState, options = {}) {
    if (hasToppedOut(pieceState)) {
        return {
            toppedOut: true,
            clearedRows: [],
            linesCleared: 0,
            isTSpin: false,
            shockTriggered: false,
            blackHoleCleared: 0
        };
    }

    const rng = options.rng || Math.random;
    stampPieceOnBoard(board, pieceState);
    const isTSpin = checkTSpin(board, pieceState, Boolean(options.lastActionWasRotate));
    const clearedRows = clearFullRows(board);
    const linesCleared = clearedRows.length;

    let blackHoleCleared = 0;
    let shockTriggered = false;

    if (linesCleared >= 4 && hasAugmentSafe(options.hasAugment, 'ho_den')) {
        blackHoleCleared = applyBlackHole(board, rng);
    }
    if (linesCleared >= 2 && hasAugmentSafe(options.hasAugment, 'luoi_dien')) {
        removeBottomRow(board);
        shockTriggered = true;
    }

    return {
        toppedOut: false,
        clearedRows,
        linesCleared,
        isTSpin,
        shockTriggered,
        blackHoleCleared
    };
}

export function triggerPhoenixClear(board, rowsToClear = 6) {
    const count = Math.max(0, Math.min(ROW, Math.floor(rowsToClear)));
    if (count === 0) {
        return 0;
    }
    board.splice(ROW - count, count);
    for (let i = 0; i < count; i++) {
        board.unshift(createEmptyRow());
    }
    return count;
}
