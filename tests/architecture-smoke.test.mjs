import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PIECE_TYPES,
  SINGLE_TYPE,
  createPieceState,
  getPieceDefinition,
  pickNextPieceType,
} from '../core/pieces.js';
import {
  ROW,
  COL,
  VACANT,
  createEmptyBoard,
  hasCollision,
  getGhostY,
} from '../core/board.js';
import {
  AUGMENTS_DATABASE,
  pickAugmentChoices,
  getReachedMilestones,
  calculateClearScore,
} from '../core/augments-data.js';
import { createGameEngine } from '../core/engine.js';

function assertValidSnapshot(snapshot) {
  assert.equal(snapshot.board.length, ROW);
  assert.equal(snapshot.board[0].length, COL);
  assert.equal(snapshot.gameOver, false);
  assert.ok(snapshot.activePiece);
  assert.equal(typeof snapshot.ghostY, 'number');
  assert.equal(typeof snapshot.score, 'number');
  assert.ok(Array.isArray(snapshot.nextPieces));
  assert.ok(Array.isArray(snapshot.holdPieces));
}

function hasLockedCell(board) {
  return board.some((row) => row.some((cell) => cell !== VACANT));
}

test('board: createEmptyBoard returns a 20x10 matrix filled with VACANT', () => {
  assert.equal(ROW, 20);
  assert.equal(COL, 10);

  const board = createEmptyBoard();
  assert.equal(board.length, 20);
  for (const row of board) {
    assert.equal(row.length, 10);
    assert.ok(row.every((cell) => cell === VACANT));
  }
});

test('pieces: every PIECE_TYPES spawns without collision and ghost hits bottom', () => {
  assert.equal(PIECE_TYPES.length, 7);
  assert.equal(SINGLE_TYPE, 'SINGLE');
  const board = createEmptyBoard();

  for (const type of PIECE_TYPES) {
    const def = getPieceDefinition(type);
    assert.equal(def.type, type);
    assert.equal(typeof def.color, 'string');
    assert.equal(def.states.length, 4);

    const piece = createPieceState(type);
    assert.equal(piece.type, type);
    assert.equal(piece.rotationIndex, 0);
    assert.equal(piece.y, 0);
    assert.equal(hasCollision(board, piece.x, piece.y, piece.matrix), false);

    const ghostY = getGhostY(board, piece.x, piece.y, piece.matrix);
    assert.ok(ghostY >= piece.y);
    assert.equal(hasCollision(board, piece.x, ghostY, piece.matrix), false);
    assert.equal(hasCollision(board, piece.x, ghostY + 1, piece.matrix), true);
  }
});

test('pieces: createPieceState clones matrix and pickNextPieceType respects augments', () => {
  const def = getPieceDefinition('T');
  const originalCell = def.states[0][0][1];
  const piece = createPieceState('T');
  piece.matrix[0][1] = originalCell === 0 ? 1 : 0;
  assert.equal(getPieceDefinition('T').states[0][0][1], originalCell);

  const forcedI = pickNextPieceType(7, (id) => id === 'thanh_i', () => 0.9);
  assert.equal(forcedI, 'I');

  const forcedSingle = pickNextPieceType(1, (id) => id === 'ky_su', () => 0.05);
  assert.equal(forcedSingle, SINGLE_TYPE);

  const standard = pickNextPieceType(1, () => false, () => 0);
  assert.ok(PIECE_TYPES.includes(standard));
});

test('engine: NORMAL mode actions update snapshot cleanly', () => {
  const engine = createGameEngine();
  engine.setMode('NORMAL');
  engine.startNewGame();

  const initial = engine.getSnapshot();
  assertValidSnapshot(initial);
  assert.equal(initial.modeName, 'NORMAL');
  assert.equal(initial.score, 0);
  assert.equal(initial.visibleNextCount, 1);
  assert.equal(initial.maxHoldSlots, 1);

  engine.moveHorizontal(-1);
  engine.moveHorizontal(1);
  engine.rotate(1);
  engine.softDrop();
  assertValidSnapshot(engine.getSnapshot());

  engine.hardDrop();
  const afterDrop = engine.getSnapshot();
  assertValidSnapshot(afterDrop);
  assert.equal(hasLockedCell(afterDrop.board), true);
});

test('augments: pickAugmentChoices returns 3 distinct silver cards', () => {
  const silverIds = new Set(AUGMENTS_DATABASE.silver.map((item) => item.id));
  assert.ok(silverIds.size >= 3);
  assert.ok(Array.isArray(AUGMENTS_DATABASE.gold));
  assert.ok(Array.isArray(AUGMENTS_DATABASE.prismatic));

  for (let i = 0; i < 10; i += 1) {
    const choices = pickAugmentChoices('silver', 3);
    assert.equal(choices.length, 3);
    const chosenIds = new Set(choices.map((item) => item.id));
    assert.equal(chosenIds.size, 3);
    assert.ok(choices.every((item) => silverIds.has(item.id)));
  }
});

test('augments: milestones and clear score helpers match contract', () => {
  const reached = getReachedMilestones(10000, 0);
  assert.deepEqual(reached.tiersToTrigger, ['silver', 'gold', 'prismatic']);
  assert.equal(reached.nextStage, 3);

  const scoreInfo = calculateClearScore({
    linesCleared: 1,
    isTSpin: false,
    comboCount: 1,
    hasAugment: () => false,
  });
  assert.ok(scoreInfo.pointsEarned > 0);
  assert.equal(typeof scoreInfo.label, 'string');
});
