import test from 'node:test';
import assert from 'node:assert/strict';
import { AUGMENTS_DATABASE, pickAugmentChoices } from '../core/augments-data.js';
import { createGameEngine } from '../core/engine.js';

function startEngine(mode, callbacks = {}) {
  const engine = createGameEngine(callbacks);
  engine.setMode(mode);
  engine.startNewGame();
  return engine;
}

function dropUntilStop(engine, limit = 60, onBeforeDrop = null) {
  for (let i = 0; i < limit; i += 1) {
    if (engine.getSnapshot().gameOver) return i;
    if (onBeforeDrop) onBeforeDrop();
    engine.hardDrop();
  }
  return limit;
}

test('augments: database has 5 silver, 6 gold, 4 prismatic unique IDs (15 total)', () => {
  assert.equal(AUGMENTS_DATABASE.silver.length, 5);
  assert.equal(AUGMENTS_DATABASE.gold.length, 6);
  assert.equal(AUGMENTS_DATABASE.prismatic.length, 4);

  const allIds = [
    ...AUGMENTS_DATABASE.silver,
    ...AUGMENTS_DATABASE.gold,
    ...AUGMENTS_DATABASE.prismatic,
  ].map((item) => item.id);
  assert.equal(allIds.length, 15);
  assert.equal(new Set(allIds).size, 15);
});

test('augments: pickAugmentChoices returns 3 distinct valid cards across 200 draws per tier', () => {
  for (const tier of ['silver', 'gold', 'prismatic']) {
    const validIds = new Set(AUGMENTS_DATABASE[tier].map((item) => item.id));
    for (let i = 0; i < 200; i += 1) {
      const choices = pickAugmentChoices(tier, 3);
      assert.equal(choices.length, 3);
      const ids = new Set(choices.map((item) => item.id));
      assert.equal(ids.size, 3);
      assert.ok(choices.every((item) => item.tier === tier && validIds.has(item.id)));
    }
  }
});

test('tam_nhin: increases visibleNextCount on all modes', () => {
  const expectations = [
    ['EASY', 1, 2],
    ['NORMAL', 1, 2],
    ['TIME_ATTACK', 1, 2],
    ['HARD', 0, 1],
    ['EXTREME', 0, 1],
  ];

  for (const [mode, before, after] of expectations) {
    const engine = startEngine(mode);
    assert.equal(engine.getSnapshot().visibleNextCount, before);
    engine.selectAugment('tam_nhin');
    const snap = engine.getSnapshot();
    assert.equal(snap.visibleNextCount, after);
    assert.ok(snap.nextPieces.length >= 3);
  }
});

test('gang_tay: tightens DAS/ARR movement timing immediately', () => {
  const engine = startEngine('NORMAL');
  assert.deepEqual(engine.getMovementTiming(), { das: 160, arr: 45 });

  engine.selectAugment('gang_tay');
  assert.deepEqual(engine.getMovementTiming(), { das: 85, arr: 18 });
});

test('kho_kep: unlocks 2 hold slots and allows up to 2 holds per turn', () => {
  const engine = startEngine('NORMAL');
  engine.selectAugment('kho_kep');

  const start = engine.getSnapshot();
  assert.equal(start.maxHoldSlots, 2);
  const firstType = start.activePiece.type;
  const secondType = start.nextPieces[0].type;

  assert.equal(engine.hold(), true);
  assert.equal(engine.hold(), true);
  const filled = engine.getSnapshot();
  assert.equal(filled.holdPieces.length, 2);
  assert.equal(filled.holdPieces[0].type, firstType);
  assert.equal(filled.holdPieces[1].type, secondType);
  assert.equal(engine.hold(), false);

  engine.hardDrop();
  const afterLock = engine.getSnapshot();
  const preSwapType = afterLock.activePiece.type;
  assert.equal(engine.hold(), true);
  const swapped = engine.getSnapshot();
  assert.equal(swapped.activePiece.type, firstType);
  assert.equal(swapped.holdPieces[0].type, secondType);
  assert.equal(swapped.holdPieces[1].type, preSwapType);
});

test('ngung_dong: floats new piece for exactly 2000ms and skips on gameOver', () => {
  const texts = [];
  const engine = startEngine('NORMAL', {
    onFloatingText: (text) => texts.push(text),
  });
  engine.selectAugment('ngung_dong');

  engine.hardDrop();
  assert.equal(engine.getSnapshot().gameOver, false);
  assert.ok(texts.includes('ZA WARUDO!'));

  engine.tickFrame(1950);
  assert.equal(engine.getSnapshot().activePiece.y, 0);

  engine.tickFrame(60);
  assert.equal(engine.getSnapshot().activePiece.y, 1);

  const fatalTexts = [];
  const fatalEngine = startEngine('NORMAL', {
    onFloatingText: (text) => fatalTexts.push(text),
  });
  fatalEngine.selectAugment('ngung_dong');
  dropUntilStop(fatalEngine, 50, () => {
    fatalTexts.length = 0;
  });
  assert.equal(fatalEngine.getSnapshot().gameOver, true);
  assert.equal(fatalTexts.includes('ZA WARUDO!'), false);
});

test('phuong_hoang: saves once by clearing 6 rows then allows second gameOver', () => {
  const rebirths = [];
  const gameOvers = [];
  const texts = [];
  let aliveAfterRebirth = null;
  const engine = startEngine('NORMAL', {
    onPhoenixRebirth: (payload) => {
      rebirths.push(payload);
      aliveAfterRebirth = engine.getSnapshot().gameOver === false && gameOvers.length === 0;
    },
    onGameOver: (payload) => gameOvers.push(payload),
    onFloatingText: (text) => texts.push(text),
  });
  engine.selectAugment('phuong_hoang');

  dropUntilStop(engine, 80);

  assert.equal(rebirths.length, 1);
  assert.equal(rebirths[0].rowsCleared, 6);
  assert.equal(aliveAfterRebirth, true);
  assert.ok(texts.includes('PHOENIX REBIRTH!'));
  assert.equal(gameOvers.length, 1);
  assert.equal(engine.getSnapshot().gameOver, true);
});
