import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGameEngine,
  getTimeAttackSpeed,
  getFogStartRow,
  isExtremePieceVisible,
} from '../core/engine.js';

function tickSeconds(engine, count) {
  for (let i = 0; i < count; i += 1) {
    engine.tickSecond();
  }
}

test('modes: HARD hides next preview and keeps active piece visible', () => {
  const engine = createGameEngine();
  engine.setMode('HARD');
  engine.startNewGame();

  for (const ts of [0, 200, 550, 750, 900]) {
    const snap = engine.getSnapshot(ts);
    assert.equal(snap.modeName, 'HARD');
    assert.equal(snap.visibleNextCount, 0);
    assert.equal(snap.isPieceVisible, true);
    assert.equal(snap.fogStartRow, null);
  }
});

test('modes: EXTREME hides next preview and blinks active piece by timestampMs', () => {
  const engine = createGameEngine();
  engine.setMode('EXTREME');
  engine.startNewGame();

  const states = [0, 549, 550, 899, 900].map((ts) => {
    const snap = engine.getSnapshot(ts);
    assert.equal(snap.visibleNextCount, 0);
    assert.equal(snap.isPieceVisible, isExtremePieceVisible('EXTREME', ts));
    return snap.isPieceVisible;
  });

  assert.deepEqual(states, [true, true, false, false, true]);
  assert.equal(isExtremePieceVisible('NORMAL', 700), true);
});

test('time attack: countdown, fog threshold at 120s, and gameOver at 00:00', () => {
  const events = [];
  const engine = createGameEngine({ onGameOver: (info) => events.push(info) });
  engine.setMode('TIME_ATTACK');
  engine.startNewGame();

  const start = engine.getSnapshot();
  assert.equal(start.isTimeAttack, true);
  assert.equal(start.timeDisplay, '05:00');
  assert.equal(start.fogStartRow, null);

  tickSeconds(engine, 179);
  assert.equal(engine.getSnapshot().timeDisplay, '02:01');
  assert.equal(engine.getSnapshot().fogStartRow, null);

  tickSeconds(engine, 1);
  assert.equal(engine.getSnapshot().timeDisplay, '02:00');
  assert.equal(engine.getSnapshot().fogStartRow, 10);

  tickSeconds(engine, 119);
  assert.equal(engine.getSnapshot().gameOver, false);
  assert.equal(engine.getSnapshot().timeDisplay, '00:01');

  tickSeconds(engine, 1);
  const end = engine.getSnapshot();
  assert.equal(end.gameOver, true);
  assert.equal(end.timeDisplay, '00:00');
  assert.equal(end.rawTimeRecord, 300);
  assert.equal(events.length, 1);
  assert.equal(events[0].modeName, 'TIME_ATTACK');
  assert.equal(events[0].rawTimeRecord, 300);

  tickSeconds(engine, 5);
  assert.equal(events.length, 1);
});

test('time attack: speed decreases every 45s and never falls below 160ms', () => {
  const cases = [
    [0, 500],
    [44, 500],
    [45, 445],
    [90, 390],
    [135, 335],
    [180, 280],
    [225, 225],
    [270, 170],
    [315, 160],
    [999, 160],
  ];
  for (const [elapsed, expected] of cases) {
    assert.equal(getTimeAttackSpeed(elapsed), expected);
  }

  let prev = getTimeAttackSpeed(0);
  for (let sec = 1; sec <= 600; sec += 1) {
    const current = getTimeAttackSpeed(sec);
    assert.ok(current <= prev && current >= 160);
    prev = current;
  }

  assert.equal(getFogStartRow('TIME_ATTACK', 121), null);
  assert.equal(getFogStartRow('TIME_ATTACK', 120), 10);
  assert.equal(getFogStartRow('NORMAL', 60), null);
});

test('time attack: trong_luc multiplier persists across speed step transitions', () => {
  const engine = createGameEngine();
  engine.setMode('TIME_ATTACK');
  engine.startNewGame();
  engine.selectAugment('trong_luc');

  assert.ok(Math.abs(engine.getSnapshot().currentDropSpeed - 500 * 1.15) < 0.01);

  tickSeconds(engine, 45);
  assert.ok(Math.abs(engine.getSnapshot().currentDropSpeed - 445 * 1.15) < 0.01);

  engine.tickFrame(480, 100);
  assert.equal(engine.getSnapshot().activePiece.y, 0);

  engine.tickFrame(40, 140);
  assert.equal(engine.getSnapshot().activePiece.y, 1);
});
