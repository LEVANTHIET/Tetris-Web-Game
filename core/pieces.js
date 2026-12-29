export const PIECE_TYPES = ['I', 'J', 'L', 'O', 'T', 'S', 'Z'];
export const SINGLE_TYPE = 'SINGLE';

const BOARD_WIDTH = 10;
export const JLSTZ_KICKS = {
    '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]
};

export const I_KICKS = {
    '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
    '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]]
};

const PIECE_TEMPLATES = {
    I: {
        color: 'cyan',
        matrix: [
            [0, 0, 0, 0],
            [1, 1, 1, 1],
            [0, 0, 0, 0],
            [0, 0, 0, 0]
        ]
    },
    J: {
        color: 'blue',
        matrix: [
            [1, 0, 0],
            [1, 1, 1],
            [0, 0, 0]
        ]
    },
    L: {
        color: 'orange',
        matrix: [
            [0, 0, 1],
            [1, 1, 1],
            [0, 0, 0]
        ]
    },
    O: {
        color: 'yellow',
        matrix: [
            [1, 1],
            [1, 1]
        ]
    },
    T: {
        color: 'purple',
        matrix: [
            [0, 1, 0],
            [1, 1, 1],
            [0, 0, 0]
        ]
    },
    S: {
        color: 'green',
        matrix: [
            [0, 1, 1],
            [1, 1, 0],
            [0, 0, 0]
        ]
    },
    Z: {
        color: 'red',
        matrix: [
            [1, 1, 0],
            [0, 1, 1],
            [0, 0, 0]
        ]
    },
    SINGLE: {
        color: 'white',
        matrix: [[1]]
    }
};

function cloneMatrix(matrix) {
    return matrix.map(row => [...row]);
}

function rotateMatrixCW(matrix) {
    const size = matrix.length;
    const rotated = [];
    for (let r = 0; r < size; r++) {
        const nextRow = [];
        for (let c = 0; c < size; c++) {
            nextRow.push(matrix[size - 1 - c][r]);
        }
        rotated.push(nextRow);
    }
    return rotated;
}

function buildRotationStates(baseMatrix) {
    const m0 = cloneMatrix(baseMatrix);
    const mR = rotateMatrixCW(m0);
    const m2 = rotateMatrixCW(mR);
    const mL = rotateMatrixCW(m2);
    return [m0, mR, m2, mL];
}

function hasAugmentSafe(hasAugmentFn, id) {
    if (typeof hasAugmentFn !== 'function') {
        return false;
    }
    return Boolean(hasAugmentFn(id));
}

export function getPieceDefinition(type) {
    const template = PIECE_TEMPLATES[type];
    if (!template) {
        throw new Error(`Unknown piece type: ${type}`);
    }
    return {
        type,
        color: template.color,
        states: buildRotationStates(template.matrix)
    };
}

export function createPieceState(type) {
    const def = getPieceDefinition(type);
    const matrix = cloneMatrix(def.states[0]);
    const x = Math.floor((BOARD_WIDTH - matrix.length) / 2);
    return {
        type: def.type,
        color: def.color,
        rotationIndex: 0,
        matrix,
        x,
        y: 0
    };
}

function getKickOffsets(type, fromRot, toRot) {
    if (type === 'O' || type === SINGLE_TYPE) {
        return [[0, 0]];
    }
    const table = type === 'I' ? I_KICKS : JLSTZ_KICKS;
    return table[`${fromRot}>${toRot}`] || [[0, 0]];
}

export function rotatePieceSRS(board, pieceState, dir, hasCollisionFn) {
    const step = dir < 0 ? -1 : 1;
    const fromRotation = pieceState.rotationIndex;
    const nextRotation = (fromRotation + step + 4) % 4;
    const def = getPieceDefinition(pieceState.type);
    const nextMatrix = def.states[nextRotation];
    const kicks = getKickOffsets(pieceState.type, fromRotation, nextRotation);

    for (let kickIndex = 0; kickIndex < kicks.length; kickIndex++) {
        const [dx, dy] = kicks[kickIndex];
        const nextX = pieceState.x + dx;
        const nextY = pieceState.y + dy;
        if (!hasCollisionFn(board, nextX, nextY, nextMatrix)) {
            return {
                rotated: true,
                pieceState: {
                    type: pieceState.type,
                    color: pieceState.color,
                    rotationIndex: nextRotation,
                    matrix: cloneMatrix(nextMatrix),
                    x: nextX,
                    y: nextY
                },
                kickIndex
            };
        }
    }

    return {
        rotated: false,
        pieceState,
        kickIndex: -1
    };
}

export function pickNextPieceType(pieceCount, hasAugmentFn, rng = Math.random) {
    if (hasAugmentSafe(hasAugmentFn, 'thanh_i') && pieceCount % 7 === 0) {
        return 'I';
    }
    if (hasAugmentSafe(hasAugmentFn, 'ky_su') && rng() < 0.15) {
        return SINGLE_TYPE;
    }
    const index = Math.floor(rng() * PIECE_TYPES.length);
    return PIECE_TYPES[index];
}
