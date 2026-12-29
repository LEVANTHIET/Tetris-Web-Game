export const AUGMENTS_DATABASE = {
    silver: [
        { id: 'thu_ngan', name: 'Score Booster', desc: 'Single/Double Clear scores increased by 20%.', tier: 'silver', icon: '💰' },
        { id: 'trong_luc', name: 'Low Gravity', desc: 'Automatic drop speed reduced by 15%.', tier: 'silver', icon: '🪶' },
        { id: 'giai_toa', name: 'Care Package', desc: 'Instantly receive 2000 bonus points.', tier: 'silver', icon: '🎁' },
        { id: 'tam_nhin', name: 'Cyber Vision', desc: 'Preview 2 Next blocks (restores 1 preview on Hard/Extreme).', tier: 'silver', icon: '👁️' },
        { id: 'gang_tay', name: 'Magic Gloves', desc: 'Sharper horizontal response: DAS 85ms, ARR 18ms.', tier: 'silver', icon: '🧤' }
    ],
    gold: [
        { id: 'ky_su', name: 'Structural Engineer', desc: '15% chance the next block is a 1x1 block.', tier: 'gold', icon: '🛠️' },
        { id: 'vu_cong', name: 'T-Spin Dancer', desc: 'T-Spin x3 score, but Tetris (4 lines) score reduced by 20%.', tier: 'gold', icon: '💃' },
        { id: 'combo', name: 'Frenzy Combo', desc: 'Each consecutive Combo grants +20% bonus score.', tier: 'gold', icon: '🔥' },
        { id: 'luoi_dien', name: 'Neon Power Grid', desc: 'Clearing 2 lines at once destroys the bottom-most line.', tier: 'gold', icon: '⚡' },
        { id: 'giai_toa_vang', name: 'Care Package (Gold)', desc: 'Instantly receive 3500 bonus points.', tier: 'gold', icon: '🏆' },
        { id: 'kho_kep', name: 'Dual Hold', desc: 'Expands Hold to a 2-slot queue with 2 holds per turn.', tier: 'gold', icon: '🗂️' }
    ],
    prismatic: [
        { id: 'thanh_i', name: 'Saint of I-Blocks', desc: 'Every 7 blocks dropped, the next block is guaranteed to be an I-Block (Stick).', tier: 'prismatic', icon: '🪄' },
        { id: 'ho_den', name: 'Cosmic Black Hole', desc: 'Clearing 4 lines at once will WIPE OUT 50% of the blocks on the board.', tier: 'prismatic', icon: '🌌' },
        { id: 'ngung_dong', name: 'Time Stasis', desc: 'Hard Drop (Space) will make the next block float for 2 seconds without falling.', tier: 'prismatic', icon: '⏳' },
        { id: 'phuong_hoang', name: 'Phoenix Rebirth', desc: 'Once per game, survive a top-out by clearing the bottom 6 rows.', tier: 'prismatic', icon: '🔥' }
    ]
};

const AUGMENT_MILESTONES = [
    { stage: 1, threshold: 1500, tier: 'silver' },
    { stage: 2, threshold: 5000, tier: 'gold' },
    { stage: 3, threshold: 10000, tier: 'prismatic' }
];

const TIER_COLORS = {
    silver: '#c0c0c0',
    gold: '#ffd700',
    prismatic: '#bc13fe'
};

export function getAugmentTierColor(tier) {
    return TIER_COLORS[tier] || '#00f3ff';
}

export function findAugmentById(id) {
    for (const tier of Object.keys(AUGMENTS_DATABASE)) {
        const match = AUGMENTS_DATABASE[tier].find(item => item.id === id);
        if (match) return match;
    }
    return null;
}

export function getVisibleNextCount(baseCount, hasAugmentFn) {
    if (!hasAugmentSafe(hasAugmentFn, 'tam_nhin')) {
        return baseCount;
    }
    return baseCount === 0 ? 1 : 2;
}

export function getMovementTimingFor(hasAugmentFn) {
    if (hasAugmentSafe(hasAugmentFn, 'gang_tay')) {
        return { das: 85, arr: 18 };
    }
    return { das: 160, arr: 45 };
}

const CLEAR_LABELS = {
    1: { label: 'CLEAR', labelColor: '#00f3ff' },
    2: { label: 'DOUBLE CLEAR', labelColor: '#2bc56e' },
    3: { label: 'TRIPLE CLEAR', labelColor: '#ff003c' },
    4: { label: 'TETRIS!!!', labelColor: '#ffd700' }
};

function hasAugmentSafe(hasAugmentFn, id) {
    if (typeof hasAugmentFn !== 'function') {
        return false;
    }
    return Boolean(hasAugmentFn(id));
}

function getStandardClearInfo(linesCleared, basePoints, hasAugment) {
    const clampedLines = Math.min(linesCleared, 4);
    const meta = CLEAR_LABELS[clampedLines];
    let points = basePoints;
    if (linesCleared >= 4 && hasAugmentSafe(hasAugment, 'vu_cong')) {
        points = Math.floor(points * 0.8);
    }
    return {
        points,
        label: meta.label,
        labelColor: meta.labelColor
    };
}

export function pickAugmentChoices(tier, count = 3, rng = Math.random) {
    const source = AUGMENTS_DATABASE[tier] || [];
    const pool = source.map(item => ({ ...item }));
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const temp = pool[i];
        pool[i] = pool[j];
        pool[j] = temp;
    }
    return pool.slice(0, Math.min(count, pool.length));
}

export function getReachedMilestones(score, currentStage) {
    let nextStage = currentStage;
    const tiersToTrigger = [];
    while (nextStage < AUGMENT_MILESTONES.length) {
        const milestone = AUGMENT_MILESTONES[nextStage];
        if (score < milestone.threshold) {
            break;
        }
        tiersToTrigger.push(milestone.tier);
        nextStage = milestone.stage;
    }
    return { nextStage, tiersToTrigger };
}

function resolveClearOutcome(linesCleared, isTSpin, basePoints, hasAugment) {
    if (!isTSpin) {
        return getStandardClearInfo(linesCleared, basePoints, hasAugment);
    }
    const mult = hasAugmentSafe(hasAugment, 'vu_cong') ? 3 : 2;
    return {
        points: basePoints * mult,
        label: `T-SPIN X${linesCleared}`,
        labelColor: '#bc13fe'
    };
}

function applyComboBonus(points, comboCount, hasAugment) {
    if (!hasAugmentSafe(hasAugment, 'combo') || comboCount <= 1) {
        return { points, comboLabel: '' };
    }
    return {
        points: Math.floor(points * (1 + (comboCount - 1) * 0.2)),
        comboLabel: `${comboCount} COMBO!`
    };
}

export function calculateClearScore({ linesCleared, isTSpin, comboCount, hasAugment }) {
    if (!linesCleared || linesCleared <= 0) {
        return { pointsEarned: 0, label: '', labelColor: '', comboLabel: '' };
    }

    let basePoints = 100 * Math.pow(2, linesCleared - 1);
    if (hasAugmentSafe(hasAugment, 'thu_ngan') && linesCleared <= 2) {
        basePoints = Math.floor(basePoints * 1.2);
    }

    const outcome = resolveClearOutcome(linesCleared, isTSpin, basePoints, hasAugment);
    const withCombo = applyComboBonus(outcome.points, comboCount, hasAugment);

    return {
        pointsEarned: withCombo.points,
        label: outcome.label,
        labelColor: outcome.labelColor,
        comboLabel: withCombo.comboLabel
    };
}
