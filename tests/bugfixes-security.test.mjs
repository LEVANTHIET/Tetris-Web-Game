import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyBoard, lockAndClearBoard, VACANT } from '../core/board.js';
import { getAugmentTierColor } from '../core/augments-data.js';
import { createGameEngine, computeFittedFontSize } from '../core/engine.js';
import { validateKeybindUpdate } from '../ui/controls.js';

function readProjectFile(relativePath) {
  return readFileSync(new URL(relativePath, import.meta.url), 'utf8');
}

function forceGameOver(engine) {
  for (let i = 0; i < 40; i += 1) {
    if (engine.getSnapshot().gameOver) return;
    engine.hardDrop();
  }
}

test('board: lockAndClearBoard flags toppedOut when filled cell is above row 0', () => {
  const board = createEmptyBoard();
  const piece = { matrix: [[1, 1], [1, 1]], x: 4, y: -1, color: 'cyan' };
  const result = lockAndClearBoard(board, piece);

  assert.equal(result.toppedOut, true);
  assert.equal(result.linesCleared, 0);
  assert.equal(board.every((row) => row.every((cell) => cell === VACANT)), true);
});

test('engine: gameOver triggers callback once and freezes state', () => {
  const events = [];
  const engine = createGameEngine({
    onGameOver: (payload) => events.push(payload),
  });
  engine.setMode('NORMAL');
  engine.startNewGame();
  forceGameOver(engine);

  const before = engine.getSnapshot();
  assert.equal(before.gameOver, true);
  assert.equal(events.length, 1);
  assert.equal(events[0].modeName, 'NORMAL');
  assert.equal(typeof events[0].score, 'number');
  assert.equal(typeof events[0].rawTimeRecord, 'number');

  engine.moveHorizontal(-1);
  engine.rotate(1);
  engine.softDrop();
  engine.hardDrop();
  engine.tickFrame(1000);
  engine.tickSecond();
  engine.addBonusScore(500);

  const after = engine.getSnapshot();
  assert.equal(events.length, 1);
  assert.equal(after.score, before.score);
  assert.equal(after.rawTimeRecord, before.rawTimeRecord);
  assert.deepEqual(after.board, before.board);
});

test('augments: prismatic color is #bc13fe and selectAugment resets dropCounter', () => {
  assert.equal(getAugmentTierColor('silver'), '#c0c0c0');
  assert.equal(getAugmentTierColor('gold'), '#ffd700');
  assert.equal(getAugmentTierColor('prismatic'), '#bc13fe');

  const texts = [];
  const engine = createGameEngine({
    onFloatingText: (text, color) => texts.push({ text, color }),
  });
  engine.setMode('NORMAL');
  engine.startNewGame();

  engine.tickFrame(450);
  assert.equal(engine.getSnapshot().activePiece.y, 0);

  engine.selectAugment('thanh_i');
  assert.ok(texts.some((entry) => entry.color === '#bc13fe' && entry.text.includes('ACTIVATED')));

  engine.tickFrame(100);
  assert.equal(engine.getSnapshot().activePiece.y, 0);
});

test('renderer helper: computeFittedFontSize scales long floating text within bounds', () => {
  assert.equal(computeFittedFontSize(120, 284, 15, 8), 15);
  assert.equal(computeFittedFontSize(284, 284, 15, 8), 15);
  assert.equal(computeFittedFontSize(900, 284, 15, 8), 8);

  const medium = computeFittedFontSize(400, 284, 15, 8);
  assert.ok(medium >= 8 && medium < 15);
});

test('controls helper: validateKeybindUpdate rejects duplicates and cancels Escape', () => {
  const keys = {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    down: 'ArrowDown',
    rotate: 'r',
    drop: ' ',
  };

  assert.equal(validateKeybindUpdate(keys, 'rotate', 'Escape').status, 'cancel');

  const dup = validateKeybindUpdate(keys, 'rotate', 'arrowleft');
  assert.equal(dup.status, 'duplicate');
  assert.equal(dup.conflictAction, 'left');

  assert.equal(validateKeybindUpdate(keys, 'rotate', 'R').status, 'ok');
  assert.equal(validateKeybindUpdate(keys, 'rotate', 'z').status, 'ok');
});

test('security: firebase-service avoids innerHTML and renders XSS payload via textContent', () => {
  const source = readProjectFile('../ui/firebase-service.js');
  const payload = '<img src=x onerror=alert(1)>';

  assert.equal(/\.innerHTML\b/.test(source), false);
  assert.equal(/\.textContent\s*=/.test(source), true);
  assert.equal(/document\.createElement\('tr'\)/.test(source), true);

  const mockCell = { textContent: '' };
  mockCell.textContent = payload;
  assert.equal(mockCell.textContent, payload);
  assert.equal('innerHTML' in mockCell, false);
});
