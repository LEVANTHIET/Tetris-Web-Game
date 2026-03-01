// ==========================================
// --- HỆ THỐNG LÕI NEON (AUGMENTS MANAGER) ---
// ==========================================

let playerAugments = [];  // Kho chứa các lõi người chơi đang có
let currentAugmentStage = 0; // Đánh dấu mốc: 0 (Chưa có), 1 (Bạc), 2 (Vàng), 3 (Kim Cương)

// 1. Kho Dữ Liệu Lõi
const AUGMENTS_DATABASE = {
    silver: [
        { id: 'thu_ngan', name: 'Score Booster', desc: 'Single/Double Clear scores increased by 20%.', tier: 'silver', icon: '💰' },
        { id: 'trong_luc', name: 'Low Gravity', desc: 'Automatic drop speed reduced by 15%.', tier: 'silver', icon: '🪶' },
        { id: 'giai_toa', name: 'Care Package', desc: 'Instantly receive 2000 bonus points.', tier: 'silver', icon: '🎁' }
    ],
    gold: [
        { id: 'ky_su', name: 'Structural Engineer', desc: '15% chance the next block is a 1x1 block.', tier: 'gold', icon: '🛠️' },
        { id: 'vu_cong', name: 'T-Spin Dancer', desc: 'T-Spin x3 score, but Tetris (4 lines) score reduced by 20%.', tier: 'gold', icon: '💃' },
        { id: 'combo', name: 'Frenzy Combo', desc: 'Each consecutive Combo grants +20% bonus score.', tier: 'gold', icon: '🔥' },
        { id: 'luoi_dien', name: 'Neon Power Grid', desc: 'Clearing 2 lines at once destroys the bottom-most line.', tier: 'gold', icon: '⚡' },
        { id: 'giai_toa_vang', name: 'Care Package (Gold)', desc: 'Instantly receive 3500 bonus points.', tier: 'gold', icon: '🏆' }
    ],
    prismatic: [
        { id: 'thanh_i', name: 'Saint of I-Blocks', desc: 'Every 7 blocks dropped, the next block is guaranteed to be an I-Block (Stick).', tier: 'prismatic', icon: '🪄' },
        { id: 'ho_den', name: 'Cosmic Black Hole', desc: 'Clearing 4 lines at once will WIPE OUT 50% of the blocks on the board.', tier: 'prismatic', icon: '🌌' },
        { id: 'ngung_dong', name: 'Time Stasis', desc: 'Hard Drop (Space) will make the next block float for 2 seconds without falling.', tier: 'prismatic', icon: '⏳' }
    ]
};

// --- CÁC HÀM XUẤT KHẨU (EXPORT) CHO GAME.JS SỬ DỤNG ---

export function resetAugments() {
    playerAugments = [];
    currentAugmentStage = 0;
}

export function hasAugment(id) {
    return playerAugments.includes(id);
}

export function checkAugmentMilestones(score) {
    if (currentAugmentStage === 0 && score >= 1500) {
        triggerAugmentSelection('silver');
        currentAugmentStage = 1; // Đánh dấu đã qua mốc Bạc
    }
    else if (currentAugmentStage === 1 && score >= 5000) {
        triggerAugmentSelection('gold');
        currentAugmentStage = 2; // Đánh dấu đã qua mốc Vàng
    }
    else if (currentAugmentStage === 2 && score >= 10000) {
        triggerAugmentSelection('prismatic');
        currentAugmentStage = 3; // Đánh dấu đã qua mốc Kim Cương
    }
}

// --- LOGIC GIAO DIỆN CHỌN LÕI ---

function triggerAugmentSelection(tier) {
    window.isPaused = true;
    const bgmMusic = document.getElementById("bgmMusic");
    if (bgmMusic) bgmMusic.pause();

    const modal = document.getElementById('augmentModal');
    const cardsContainer = document.getElementById('augmentCards');
    const title = document.getElementById('augmentTitle');

    let colorClass = tier === 'silver' ? 'tier-silver' : (tier === 'gold' ? 'tier-gold' : 'tier-prismatic');
    title.innerText = tier.toUpperCase() + " AUGMENT";
    title.className = colorClass;

    let pool = [...AUGMENTS_DATABASE[tier]];
    pool.sort(() => 0.5 - Math.random());
    let choices = pool.slice(0, 3);

    cardsContainer.innerHTML = '';
    choices.forEach(aug => {
        let card = document.createElement('div');
        card.className = `augment-card ${colorClass}`;
        card.innerHTML = `
            <div style="font-size: 3rem; margin-bottom: 15px;">${aug.icon}</div>
            <h3 style="font-size: 0.8rem; margin-bottom: 10px;">${aug.name}</h3>
            <p style="font-size: 0.6rem; color: #fff; line-height: 1.5; font-family: sans-serif;">${aug.desc}</p>
        `;
        card.onclick = () => selectAugment(aug);
        cardsContainer.appendChild(card);
    });

    modal.classList.remove('hidden');
}

function selectAugment(augment) {
    playerAugments.push(augment.id);

    // --- GỌI CÁC HÀM CỦA GAME.JS ĐỂ GÂY HIỆU ỨNG ---
    if (augment.id === 'trong_luc') {
        if (typeof window.modifyDropSpeed === 'function') window.modifyDropSpeed(1.15);
    } else if (augment.id === 'giai_toa') {
        if (typeof window.addBonusScore === 'function') window.addBonusScore(2000);
    }
    else if (augment.id === 'giai_toa_vang') {
        if (typeof window.addBonusScore === 'function') window.addBonusScore(3500);
    }

    // Tắt bảng
    document.getElementById('augmentModal').classList.add('hidden');
    window.isPaused = false;
    const bgmMusic = document.getElementById("bgmMusic");
    if (bgmMusic) bgmMusic.play().catch(e => console.log(e));

    // Bắn chữ
    if (typeof window.showFloatingText === 'function') {
        window.showFloatingText(augment.name + " ACTIVATED!", augment.tier === 'silver' ? '#c0c0c0' : '#ffd700');
    }
}