import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PIECE_TYPES,
  JLSTZ_KICKS,
  I_KICKS,
  createPieceState,
  rotatePieceSRS,
} from '../core/pieces.js';
import { COL, createEmptyBoard, hasCollision } from '../core/board.js';
import { createGameEngine } from '../core/engine.js';

const TRANSITIONS = ['0>1', '1>0', '1>2', '2>1', '2>3', '3>2', '3>0', '0>3'];

function rotateMultiple(board, piece, dir, count) {
  let current = piece;
  for (let i = 0; i < count; i += 1) {
    const res = rotatePieceSRS(board, current, dir, hasCollision);
    assert.equal(res.rotated, true);
    current = res.pieceState;
  }
  return current;
}

function getExpectedSpawnX(matrix) {
  return Math.floor((COL - matrix.length) / 2);
}

test('srs: kick tables expose all 8 Guideline transitions with 5 offsets', () => {
  for (const key of TRANSITIONS) {
    assert.equal(JLSTZ_KICKS[key].length, 5);
    assert.equal(I_KICKS[key].length, 5);
  }
});

test('srs: 4 clockwise and 4 counter-clockwise rotations restore all 7 pieces', () => {
  const board = createEmptyBoard();

  for (const type of PIECE_TYPES) {
    const initial = { ...createPieceState(type), y: 5 };
    const cw = rotateMultiple(board, initial, 1, 4);
    assert.equal(cw.rotationIndex, initial.rotationIndex);
    assert.deepEqual(cw.matrix, initial.matrix);

    const ccw = rotateMultiple(board, initial, -1, 4);
    assert.equal(ccw.rotationIndex, initial.rotationIndex);
    assert.deepEqual(ccw.matrix, initial.matrix);
  }
});

test('srs: T piece wall kicks off left and right walls with kickIndex > 0', () => {
  const board = createEmptyBoard();
  const baseT = { ...createPieceState('T'), y: 5 };

  const rotatedR = rotatePieceSRS(board, baseT, 1, hasCollision).pieceState;
  const leftWallT = { ...rotatedR, x: -1 };
  assert.equal(hasCollision(board, leftWallT.x, leftWallT.y, leftWallT.matrix), false);
  const leftKick = rotatePieceSRS(board, leftWallT, 1, hasCollision);
  assert.equal(leftKick.rotated, true);
  assert.ok(leftKick.kickIndex > 0);
  assert.equal(hasCollision(board, leftKick.pieceState.x, leftKick.pieceState.y, leftKick.pieceState.matrix), false);

  const rotatedL = rotatePieceSRS(board, baseT, -1, hasCollision).pieceState;
  const rightWallT = { ...rotatedL, x: COL - 2 };
  assert.equal(hasCollision(board, rightWallT.x, rightWallT.y, rightWallT.matrix), false);
  const rightKick = rotatePieceSRS(board, rightWallT, -1, hasCollision);
  assert.equal(rightKick.rotated, true);
  assert.ok(rightKick.kickIndex > 0);
  assert.equal(hasCollision(board, rightKick.pieceState.x, rightKick.pieceState.y, rightKick.pieceState.matrix), false);
});

test('srs: I piece wall kicks off left and right walls with kickIndex > 0', () => {
  const board = createEmptyBoard();
  const baseI = { ...createPieceState('I'), y: 5 };

  const rotatedR = rotatePieceSRS(board, baseI, 1, hasCollision).pieceState;
  const leftWallI = { ...rotatedR, x: -2 };
  assert.equal(hasCollision(board, leftWallI.x, leftWallI.y, leftWallI.matrix), false);
  const leftKick = rotatePieceSRS(board, leftWallI, 1, hasCollision);
  assert.equal(leftKick.rotated, true);
  assert.ok(leftKick.kickIndex > 0);
  assert.equal(hasCollision(board, leftKick.pieceState.x, leftKick.pieceState.y, leftKick.pieceState.matrix), false);

  const rightWallI = { ...rotatedR, x: COL - 3 };
  assert.equal(hasCollision(board, rightWallI.x, rightWallI.y, rightWallI.matrix), false);
  const rightKick = rotatePieceSRS(board, rightWallI, 1, hasCollision);
  assert.equal(rightKick.rotated, true);
  assert.ok(rightKick.kickIndex > 0);
  assert.equal(hasCollision(board, rightKick.pieceState.x, rightKick.pieceState.y, rightKick.pieceState.matrix), false);
});

test('srs: blocked rotation in narrow well returns rotated false and kickIndex -1', () => {
  const board = createEmptyBoard();
  for (let r = 0; r < board.length; r += 1) {
    board[r][3] = 'gray';
    board[r][5] = 'gray';
  }
  const verticalI = {
    ...rotatePieceSRS(createEmptyBoard(), { ...createPieceState('I'), y: 5 }, 1, hasCollision).pieceState,
    x: 2,
    y: 5,
  };
  const blocked = rotatePieceSRS(board, verticalI, 1, hasCollision);
  assert.equal(blocked.rotated, false);
  assert.equal(blocked.kickIndex, -1);
});

test('hold: stores piece once per turn and swaps reset after hardDrop', () => {
  const engine = createGameEngine();
  engine.setMode('NORMAL');
  engine.startNewGame();

  const start = engine.getSnapshot();
  const firstType = start.activePiece.type;
  const firstNextType = start.nextPieces[0].type;

  assert.equal(engine.hold(), true);
  const afterHold1 = engine.getSnapshot();
  assert.equal(afterHold1.holdPieces.length, 1);
  assert.equal(afterHold1.holdPieces[0].type, firstType);
  assert.equal(afterHold1.activePiece.type, firstNextType);
  assert.equal(afterHold1.activePiece.rotationIndex, 0);
  assert.equal(afterHold1.activePiece.y, 0);

  assert.equal(engine.hold(), false);
  assert.equal(engine.getSnapshot().activePiece.type, firstNextType);

  engine.hardDrop();
  const afterLock = engine.getSnapshot();
  const beforeSwapType = afterLock.activePiece.type;
  engine.moveHorizontal(-1);
  engine.softDrop();
  engine.rotate(1);

  assert.equal(engine.hold(), true);
  const afterSwap = engine.getSnapshot();
  assert.equal(afterSwap.activePiece.type, firstType);
  assert.equal(afterSwap.holdPieces[0].type, beforeSwapType);
  assert.equal(afterSwap.activePiece.rotationIndex, 0);
  assert.equal(afterSwap.activePiece.y, 0);
  assert.equal(afterSwap.activePiece.x, getExpectedSpawnX(afterSwap.activePiece.matrix));
});
