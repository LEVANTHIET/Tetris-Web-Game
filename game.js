// ==========================================
// KHU VỰC 1: NHẬP KHẨU (IMPORTS)
// ==========================================
import { db, auth } from "./firebase-config.js";
import { doc, getDoc, setDoc, collection, query, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
import { resetAugments, checkAugmentMilestones, hasAugment } from "./augments.js";

// ==========================================
// KHU VỰC 2: KHAI BÁO BIẾN TOÀN CỤC & DOM
// ==========================================
const bgmMusic = document.getElementById("bgmMusic");
const clearSound = document.getElementById("clearSound");
const gameOverSound = document.getElementById("gameOverSound");

const canvas = document.getElementById("gameBoard");
const ctx = canvas.getContext("2d");
const nextCanvas = document.getElementById("nextBoard");
const nextCtx = nextCanvas.getContext("2d");

// Hằng số Game
const ROW = 20;
const COL = 10;
const SQ = 30;
const VACANT = "#ecf0f1";

// Biến Trạng Thái Game
let board = [];
let gameOver = false;
window.isPaused = false; 
let score = 0;
let bestScore = 0;

// Biến Timer & Độ Khó
let timeElapsed = 0; 
let timerInterval;   
let baseDropSpeed = 500;
let currentDropSpeed = 500; 
let isExtremeMode = false;  

// Biến Game Loop (rAF)
let dropCounter = 0; 
let lastTime = 0;    
let animationId = null; 

// Biến Quản Lý Gạch (Pieces)
let piece;
let color;
let pieceX;
let pieceY;
let nextPiece;
let nextColor;
let lastActionWasRotate = false;
let comboCount = 0; // Đếm số lần ăn điểm liên tiếp
let pieceCount = 0; // Đếm số khối gạch đã sinh ra (Cho Lõi Thánh I)

// ==========================================
// KHU VỰC 3: CẤU HÌNH GẠCH & MẢNG (PIECES)
// ==========================================
const I_Piece = [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]];
const J_Piece = [[1, 0, 0], [1, 1, 1], [0, 0, 0]];
const L_Piece = [[0, 0, 1], [1, 1, 1], [0, 0, 0]];
const O_Piece = [[1, 1], [1, 1]];
const T_Piece = [[1, 1, 1], [0, 1, 0], [0, 0, 0]];
const S_Piece = [[0, 1, 1], [1, 1, 0], [0, 0, 0]];
const Z_Piece = [[1, 1, 0], [0, 1, 1], [0, 0, 0]];
const Single_Piece = [[1]];

const PIECES = [
    [I_Piece, "cyan"], [J_Piece, "blue"], [L_Piece, "orange"], [O_Piece, "yellow"],
    [T_Piece, "purple"], [S_Piece, "green"], [Z_Piece, "red"], [Single_Piece, "white"]
];

// Khởi tạo bảng trống
for (let r = 0; r < ROW; r++) {
    board[r] = [];
    for (let c = 0; c < COL; c++) {
        board[r][c] = VACANT;
    }
}

// ==========================================
// KHU VỰC 4: HÀM VẼ GIAO DIỆN (RENDER LOGIC)
// ==========================================
function drawSquare(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * SQ, y * SQ, SQ, SQ);
    ctx.strokeStyle = "BLACK";
    ctx.strokeRect(x * SQ, y * SQ, SQ, SQ);
}

function drawBoard() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r < ROW; r++) {
        for (let c = 0; c < COL; c++) {
            if (board[r][c] !== VACANT) drawSquare(c, r, board[r][c]);
        }
    }
}

function drawPiece(pieceToDraw, startX, startY, pieceColor) {
    for (let r = 0; r < pieceToDraw.length; r++) {
        for (let c = 0; c < pieceToDraw.length; c++) {
            if (pieceToDraw[r][c] === 1) drawSquare(startX + c, startY + r, pieceColor);
        }
    }
}

function drawNextPiece() {
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    let pieceSize = nextPiece.length * SQ;
    let offsetX = (nextCanvas.width - pieceSize) / 2;
    let offsetY = (nextCanvas.height - pieceSize) / 2;

    for (let r = 0; r < nextPiece.length; r++) {
        for (let c = 0; c < nextPiece.length; c++) {
            if (nextPiece[r][c] === 1) {
                nextCtx.fillStyle = nextColor;
                nextCtx.fillRect(offsetX + (c * SQ), offsetY + (r * SQ), SQ, SQ);
                nextCtx.strokeStyle = "BLACK";
                nextCtx.strokeRect(offsetX + (c * SQ), offsetY + (r * SQ), SQ, SQ);
            }
        }
    }
}

function getGhostY() {
    let ghostY = pieceY;
    while (!collision(pieceX, ghostY + 1, piece)) ghostY++;
    return ghostY;
}

function drawGhostPiece() {
    const ghostY = getGhostY();
    for (let r = 0; r < piece.length; r++) {
        for (let c = 0; c < piece.length; c++) {
            if (piece[r][c] === 1) {
                ctx.fillStyle = "rgba(255, 255, 255, 0.05)"; 
                ctx.fillRect((pieceX + c) * SQ, (ghostY + r) * SQ, SQ, SQ);
                ctx.strokeStyle = "#aaaaaa"; 
                ctx.lineWidth = 2; 
                ctx.strokeRect((pieceX + c) * SQ, (ghostY + r) * SQ, SQ, SQ);
                ctx.lineWidth = 1; 
            }
        }
    }
}

// ==========================================
// KHU VỰC 5: LÕI CƠ CHẾ GAME (MECHANICS)
// ==========================================
const STANDARD_PIECE_COUNT = 7; // 7 khối Tetris chuẩn (index 0..6); index 7 (1x1) chỉ sinh khi có lõi ky_su

function generateRandomPiece() {
    pieceCount++;
    if (!nextPiece) {
        let r1 = Math.floor(Math.random() * STANDARD_PIECE_COUNT);
        nextPiece = PIECES[r1][0];
        nextColor = PIECES[r1][1];
    }
    piece = nextPiece;
    color = nextColor;
    pieceX = 3;
    pieceY = 0;

    let r2;
    if (hasAugment('thanh_i') && pieceCount % 7 === 0) {
        r2 = 0; // ÉP BUỘC ra khối số 0 (I_Piece)
    }
    else if (hasAugment('ky_su') && Math.random() < 0.15) {
        r2 = 7; // Index của khối 1x1 (Single_Piece)
    } else {
        r2 = Math.floor(Math.random() * STANDARD_PIECE_COUNT);
    }
    nextPiece = PIECES[r2][0];
    nextColor = PIECES[r2][1];
    drawNextPiece();
}
generateRandomPiece(); // Khởi tạo lần đầu

function collision(x, y, pieceToDetect) {
    for (let r = 0; r < pieceToDetect.length; r++) {
        for (let c = 0; c < pieceToDetect.length; c++) {
            if (pieceToDetect[r][c] === 0) continue;
            let newX = x + c;
            let newY = y + r;
            if (newX < 0 || newX >= COL || newY >= ROW) return true;
            if (newY >= 0 && board[newY][newX] !== VACANT) return true;
        }
    }
    return false;
}

function rotatePiece() {
    let rotated = [];
    let len = piece.length;
    for (let r = 0; r < len; r++) {
        rotated[r] = [];
        for (let c = 0; c < len; c++) {
            rotated[r][c] = piece[len - 1 - c][r];
        }
    }
    // Wall Kick
    if (!collision(pieceX, pieceY, rotated)) { piece = rotated; lastActionWasRotate = true; }
    else if (!collision(pieceX - 1, pieceY, rotated)) { pieceX--; piece = rotated; lastActionWasRotate = true; }
    else if (!collision(pieceX + 1, pieceY, rotated)) { pieceX++; piece = rotated; lastActionWasRotate = true; }
    else if (!collision(pieceX, pieceY - 1, rotated)) { pieceY--; piece = rotated; lastActionWasRotate = true; }
}

function checkTSpin() {
    if (color !== "purple" || !lastActionWasRotate) return false;
    let centerC = pieceX + 1;
    let centerR = pieceY + 1;
    let corners = [[centerC - 1, centerR - 1], [centerC + 1, centerR - 1], [centerC - 1, centerR + 1], [centerC + 1, centerR + 1]];
    let filledCorners = 0;
    corners.forEach(corner => {
        let c = corner[0]; let r = corner[1];
        if (c < 0 || c >= COL || r >= ROW || (r >= 0 && board[r][c] !== VACANT)) filledCorners++;
    });
    return filledCorners >= 3; 
}

function drop() {
    if (gameOver) return;
    if (!collision(pieceX, pieceY + 1, piece)) {
        pieceY++;
    } else {
        lock();
        generateRandomPiece();
        if (collision(pieceX, pieceY, piece)) {
            drawBoard(); drawGhostPiece(); drawPiece(piece, pieceX, pieceY, color);
            cancelAnimationFrame(animationId);
            clearInterval(timerInterval);
            gameOver = true;
            bgmMusic.pause();
            gameOverSound.currentTime = 0; gameOverSound.play();
            document.getElementById("finalScoreDisplay").innerText = score;
            updateBestScore(score, timeElapsed); 
            if (typeof window.showGameOverScreen === "function") window.showGameOverScreen();
            return;
        }
    }
    drawBoard(); drawGhostPiece(); drawPiece(piece, pieceX, pieceY, color);
}

function lock() {
    for (let r = 0; r < piece.length; r++) {
        for (let c = 0; c < piece.length; c++) {
            if (piece[r][c] === 0) continue;
            if (pieceY + r < 0) {
                cancelAnimationFrame(animationId); clearInterval(timerInterval); return;
            }
            board[pieceY + r][pieceX + c] = color;
        }
    }
    let linesCleared = 0;
    for (let r = 0; r < ROW; r++) {
        let isRowFull = true;
        for (let c = 0; c < COL; c++) {
            if (board[r][c] === VACANT) { isRowFull = false; break; }
        }
        if (isRowFull) {
            createParticles(r); 
            board.splice(r, 1);
            let emptyRow = [];
            for (let c = 0; c < COL; c++) emptyRow.push(VACANT);
            board.unshift(emptyRow);
            linesCleared++;
        }
    }
    // Xử lý đếm Combo
    if (linesCleared > 0) {
        comboCount++;
    } else {
        comboCount = 0; // Đứt nhịp là mất Combo
    }

    if (linesCleared > 0) {
        clearSound.currentTime = 0; clearSound.play();
        let isTSpin = checkTSpin();
        let pointsEarned = 100 * Math.pow(2, linesCleared - 1);
        
        // 1. Nội tại Bạc: Thu Ngân
        if (hasAugment('thu_ngan') && linesCleared <= 2) pointsEarned = Math.floor(pointsEarned * 1.2); 
        
        // 2. Nội tại Vàng: Vũ Công T-Spin & Phân loại Text
        if (isTSpin) {
            pointsEarned *= hasAugment('vu_cong') ? 3 : 2; // T-Spin x3 nếu có lõi
            createFloatingText("T-SPIN X" + linesCleared, "#bc13fe"); 
        } else {
            if (linesCleared === 1) createFloatingText("CLEAR", "#00f3ff");        
            else if (linesCleared === 2) createFloatingText("DOUBLE CLEAR", "#2bc56e");   
            else if (linesCleared === 3) createFloatingText("TRIPLE CLEAR", "#ff003c");   
            else if (linesCleared >= 4) {
                if (hasAugment('vu_cong')) pointsEarned = Math.floor(pointsEarned * 0.8); // Bị nerf 20% nếu xài Vũ Công
                createFloatingText("TETRIS!!!", "#ffd700");
                if (hasAugment('ho_den')) {
                    let blocksDevoured = 0;
                    for (let r = 0; r < ROW; r++) {
                        for (let c = 0; c < COL; c++) {
                            // Xóa ngẫu nhiên 50% số gạch đang có trên sân
                            if (board[r][c] !== VACANT && Math.random() < 0.5) {
                                board[r][c] = VACANT;
                                blocksDevoured++;
                            }
                        }
                    }
                    if (blocksDevoured > 0) {
                        createFloatingText("BLACK HOLE!", "#bc13fe");
                    }
                }
            }
        }

        // 3. Nội tại Vàng: Combo Cuồng Nhiệt
        if (hasAugment('combo') && comboCount > 1) {
            pointsEarned = Math.floor(pointsEarned * (1 + (comboCount - 1) * 0.2)); // Tăng 20% mỗi stack
            createFloatingText(comboCount + " COMBO!", "#ff9900");
        }

        // 4. Nội tại Vàng: Lưới Điện Neon (Clear 2 hàng trở lên thì giật sập hàng đáy)
        if (hasAugment('luoi_dien') && linesCleared >= 2) {
            board.splice(ROW - 1, 1); // Xóa dòng 19 (đáy cùng)
            let emptyRow = [];
            for (let c = 0; c < COL; c++) emptyRow.push(VACANT);
            board.unshift(emptyRow);
            createFloatingText("NEON SHOCK!", "#00f3ff");
        }

        score += pointsEarned;
        document.getElementById("scoreDisplay").innerText = score;
        checkAugmentMilestones(score); 
    }
}

// ==========================================
// KHU VỰC 6: ĐIỀU KHIỂN & BÀN PHÍM (CONTROLS)
// ==========================================
window.gameKeys = {
    left: localStorage.getItem('keyLeft') || 'ArrowLeft',
    right: localStorage.getItem('keyRight') || 'ArrowRight',
    down: localStorage.getItem('keyDown') || 'ArrowDown',
    rotate: localStorage.getItem('keyRotate') || 'r',
    drop: localStorage.getItem('keyDrop') || ' ' 
};

document.addEventListener("keydown", function (event) {
    const gameScreen = document.getElementById("gameScreen");
    const isGameScreenActive = gameScreen && !gameScreen.classList.contains('hidden');
    if (isGameScreenActive) {
        if (Object.values(window.gameKeys).includes(event.key)) event.preventDefault();
    }

    const pressed = event.key.toLowerCase();
    const activeTag = event.target && event.target.tagName ? event.target.tagName.toUpperCase() : '';
    const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

    if (isGameScreenActive && !gameOver && !isTyping && !window.isListeningForKey && !event.repeat) {
        const isBoundToP = Object.values(window.gameKeys).some(k => k.toLowerCase() === 'p');
        const isPauseKey = event.key === 'Escape' || (pressed === 'p' && !isBoundToP);
        if (isPauseKey) {
            const augmentModal = document.getElementById('augmentModal');
            const quitConfirmModal = document.getElementById('quitConfirmModal');
            const isAugmentOpen = augmentModal && !augmentModal.classList.contains('hidden');
            const isQuitOpen = quitConfirmModal && !quitConfirmModal.classList.contains('hidden');

            if (!isAugmentOpen) {
                event.preventDefault();
                if (isQuitOpen && event.key === 'Escape') {
                    quitConfirmModal.classList.add('hidden');
                    window.resumeGame();
                } else if (!isQuitOpen) {
                    window.togglePause();
                }
            }
            return;
        }
    }

    if (!isGameScreenActive || gameOver || window.isPaused) return;

    const kLeft = window.gameKeys.left.toLowerCase();
    const kRight = window.gameKeys.right.toLowerCase();
    const kDown = window.gameKeys.down.toLowerCase();
    const kRotate = window.gameKeys.rotate.toLowerCase();
    const kDrop = window.gameKeys.drop.toLowerCase();

    if (pressed === kLeft && !collision(pieceX - 1, pieceY, piece)) {
        pieceX--; lastActionWasRotate = false; 
    } else if (pressed === kRight && !collision(pieceX + 1, pieceY, piece)) {
        pieceX++; lastActionWasRotate = false; 
    } else if (pressed === kDown && !collision(pieceX, pieceY + 1, piece)) {
        pieceY++; lastActionWasRotate = false; 
    } else if (pressed === kRotate) {
        rotatePiece();
    } else if (pressed === kDrop || event.key === window.gameKeys.drop) { 
        while (!collision(pieceX, pieceY + 1, piece)) pieceY++;
        lastActionWasRotate = false; 
        drop(); 
        if (hasAugment('ngung_dong')) {
            dropCounter = -2000; // Bộ đếm lùi về âm 2 giây -> Gạch mới sẽ lơ lửng 2s
            createFloatingText("ZA WARUDO!", "#bc13fe"); // Chữ bay lên ngầu lòi
        }
        return; 
    }
    drawBoard(); drawGhostPiece(); drawPiece(piece, pieceX, pieceY, color);
});

// ==========================================
// KHU VỰC 7: HIỆU ỨNG (PARTICLES & NEON TEXT)
// ==========================================
let particles = [];
let floatingTexts = [];

function createParticles(y) {
    const colors = ["#00f3ff", "#ff003c", "#bc13fe", "#ffd700", "#ffffff"];
    for (let c = 0; c < COL; c++) {
        for (let i = 0; i < 4; i++) { 
            particles.push({
                x: c * SQ + Math.random() * SQ, y: y * SQ + Math.random() * SQ,
                vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10,
                life: 1.0, color: colors[Math.floor(Math.random() * colors.length)]
            });
        }
    }
}

function createFloatingText(text, color) {
    floatingTexts.push({ text: text, x: canvas.width / 2, y: canvas.height / 2, life: 1.0, color: color });
}

function updateAndDrawEffects() {
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx; p.y += p.vy; p.life -= 0.03; 
        if (p.life <= 0) particles.splice(i, 1); 
        else {
            ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
            ctx.shadowBlur = 10; ctx.shadowColor = p.color;
            ctx.fillRect(p.x, p.y, 4, 4);
            ctx.shadowBlur = 0; 
        }
    }
    ctx.textAlign = "center"; ctx.font = "15px 'Press Start 2P'";
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        let ft = floatingTexts[i];
        ft.y -= 1.5; ft.life -= 0.015; 
        if (ft.life <= 0) floatingTexts.splice(i, 1);
        else {
            ctx.globalAlpha = ft.life; ctx.fillStyle = ft.color;
            ctx.shadowBlur = 15; ctx.shadowColor = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.shadowBlur = 0; 
        }
    }
    ctx.globalAlpha = 1.0; 
}

// ==========================================
// KHU VỰC 8: VÒNG LẶP GAME & TRẠNG THÁI (GAME LOOP & STATE)
// ==========================================
function gameLoop(timestamp = 0) {
    if (gameOver) return;
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    if (!window.isPaused) {
        dropCounter += deltaTime;
        if (dropCounter > currentDropSpeed) {
            drop(); dropCounter = 0;
        }
        drawBoard(); drawGhostPiece(); drawPiece(piece, pieceX, pieceY, color);
        updateAndDrawEffects();
    }
    animationId = requestAnimationFrame(gameLoop);
}

window.pauseGame = function () {
    const gameScreen = document.getElementById("gameScreen");
    const augmentModal = document.getElementById("augmentModal");
    const quitConfirmModal = document.getElementById("quitConfirmModal");
    if (gameOver || !gameScreen || gameScreen.classList.contains("hidden")) return;
    if (augmentModal && !augmentModal.classList.contains("hidden")) return;
    if (quitConfirmModal && !quitConfirmModal.classList.contains("hidden")) return;

    window.isPaused = true;
    if (bgmMusic) bgmMusic.pause();
    const pauseModal = document.getElementById("pauseModal");
    if (pauseModal) pauseModal.classList.remove("hidden");
    const btnPauseGame = document.getElementById("btnPauseGame");
    if (btnPauseGame) btnPauseGame.innerText = "RESUME";
};

window.resumeGame = function () {
    const augmentModal = document.getElementById("augmentModal");
    const quitConfirmModal = document.getElementById("quitConfirmModal");
    if (gameOver) return;
    if (augmentModal && !augmentModal.classList.contains("hidden")) return;
    if (quitConfirmModal && !quitConfirmModal.classList.contains("hidden")) return;

    window.isPaused = false;
    lastTime = performance.now();
    const pauseModal = document.getElementById("pauseModal");
    if (pauseModal) pauseModal.classList.add("hidden");
    const btnPauseGame = document.getElementById("btnPauseGame");
    if (btnPauseGame) btnPauseGame.innerText = "PAUSE";
    if (bgmMusic) bgmMusic.play().catch(e => console.log(e));
};

window.togglePause = function () {
    const pauseModal = document.getElementById("pauseModal");
    const isPauseOverlayOpen = pauseModal && !pauseModal.classList.contains("hidden");
    if (isPauseOverlayOpen) {
        window.resumeGame();
    } else if (!window.isPaused) {
        window.pauseGame();
    }
};

window.startTetrisGame = function () {
    gameOver = false;
    window.isPaused = false;
    comboCount = 0;
    pieceCount = 0;
    lastActionWasRotate = false;
    currentDropSpeed = baseDropSpeed;
    particles = [];
    floatingTexts = [];
    nextPiece = null;
    nextColor = null;
    const pauseModal = document.getElementById("pauseModal");
    if (pauseModal) pauseModal.classList.add("hidden");
    const btnPauseGame = document.getElementById("btnPauseGame");
    if (btnPauseGame) btnPauseGame.innerText = "PAUSE";
    resetAugments(); 
    score = 0; document.getElementById("scoreDisplay").innerText = score;
    timeElapsed = 0; document.getElementById("timerDisplay").innerText = "00:00";
    
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (!gameOver && !window.isPaused) { 
            timeElapsed++;
            let minutes = String(Math.floor(timeElapsed / 60)).padStart(2, '0');
            let seconds = String(timeElapsed % 60).padStart(2, '0');
            document.getElementById("timerDisplay").innerText = `${minutes}:${seconds}`;
        }
    }, 1000);
    
    loadBestScore(); 
    for (let r = 0; r < ROW; r++) {
        for (let c = 0; c < COL; c++) board[r][c] = VACANT;
    }
    pieceX = 3; pieceY = 0;
    generateRandomPiece();
    drawBoard(); drawGhostPiece(); drawPiece(piece, pieceX, pieceY, color); 
    
    if (nextCanvas) nextCanvas.style.opacity = isExtremeMode ? "0" : "1";
    bgmMusic.currentTime = 0; bgmMusic.play().catch(e => console.log(e));
    
    if (animationId) cancelAnimationFrame(animationId);
    dropCounter = 0; lastTime = performance.now(); 
    gameLoop(lastTime);
};

window.quitGame = function() {
    gameOver = true; 
    window.isPaused = false;
    const pauseModal = document.getElementById("pauseModal");
    if (pauseModal) pauseModal.classList.add("hidden");
    const btnPauseGame = document.getElementById("btnPauseGame");
    if (btnPauseGame) btnPauseGame.innerText = "PAUSE";
    if (animationId) cancelAnimationFrame(animationId);
    if (timerInterval) clearInterval(timerInterval);
    bgmMusic.pause();
    const standbyMusic = document.getElementById('standbySound');
    if (standbyMusic) {
        standbyMusic.volume = localStorage.getItem('volStandby') || 0.4;
        standbyMusic.play().catch(e => console.log(e));
    }
    if (typeof window.showIntroScreen === "function") window.showIntroScreen();
};

window.setGameMode = function (speed, extremeFlag, modeName) {
    baseDropSpeed = speed;
    currentDropSpeed = speed;
    isExtremeMode = extremeFlag;
    window.currentModeName = modeName; 
};

// ==========================================
// KHU VỰC 9: API FIREBASE & LÕI (INTEGRATIONS)
// ==========================================
async function loadBestScore() {
    const user = auth.currentUser;
    if (!user) return; 
    const userRef = doc(db, "users", user.uid); 
    const docSnap = await getDoc(userRef);
    if (docSnap.exists()) {
        const data = docSnap.data();
        let scoreField = (window.currentModeName || "NORMAL") + "_score"; 
        bestScore = data[scoreField] || 0;
        document.getElementById("bestScoreDisplay").innerText = bestScore;
    }
}

async function updateBestScore(currentScore, currentTime) {
    const user = auth.currentUser;
    if (!user) return; 
    const userRef = doc(db, "users", user.uid); 
    try {
        const docSnap = await getDoc(userRef);
        let dbBestScore = 0; let dbBestTime = 0; 
        const modeName = window.currentModeName || "NORMAL";
        let scoreField = modeName + "_score"; let timeField = modeName + "_time";

        if (docSnap.exists()) {
            const data = docSnap.data();
            dbBestScore = data[scoreField] || 0; dbBestTime = data[timeField] || 0;
        }

        let newBestScore = Math.max(currentScore, dbBestScore);
        let newBestTime = Math.max(currentTime, dbBestTime);

        await setDoc(userRef, { [scoreField]: newBestScore, [timeField]: newBestTime }, { merge: true }); 
        bestScore = newBestScore; 
        document.getElementById("bestScoreDisplay").innerText = bestScore;
    } catch(error) {
        if (typeof window.showError === 'function') window.showError("Lỗi hệ thống lưu điểm: " + error.message);
    }
}

window.loadLeaderboard = async function(mode) {
    const tbody = document.getElementById('leaderboardBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="4" style="color: var(--neon-cyan);">Đang tải dữ liệu từ trạm vũ trụ...</td></tr>';
    try {
        const scoreField = mode + "_score"; const timeField = mode + "_time";
        const q = query(collection(db, "users"), orderBy(scoreField, "desc"), limit(10));
        const querySnapshot = await getDocs(q);
        let htmlContent = ''; let rank = 1;

        querySnapshot.forEach((doc) => {
            const data = doc.data();
            const score = data[scoreField] || 0; const time = data[timeField] || 0;
            const username = data.username ? data.username.toUpperCase() : "UNKNOWN";
            if (score === 0) return;

            let rankClass = ''; let rankText = rank + 'TH';
            if (rank === 1) { rankClass = 'rank-1'; rankText = '1ST'; }
            else if (rank === 2) { rankClass = 'rank-2'; rankText = '2ND'; }
            else if (rank === 3) { rankClass = 'rank-3'; rankText = '3RD'; }

            htmlContent += `<tr><td class="${rankClass}">${rankText}</td><td>${username}</td><td style="color: var(--neon-cyan);">${score}</td><td>${time}</td></tr>`;
            rank++;
        });
        if (htmlContent === '') tbody.innerHTML = '<tr><td colspan="4" style="color: #666;">Chưa có kỷ lục nào được ghi nhận ở chế độ này!</td></tr>';
        else tbody.innerHTML = htmlContent; 
    } catch (error) {
        console.error("Lỗi tải Leaderboard: ", error);
        tbody.innerHTML = '<tr><td colspan="4" style="color: var(--neon-red);">Lỗi kết nối máy chủ!</td></tr>';
    }
};

window.modifyDropSpeed = function(multiplier) { currentDropSpeed *= multiplier; };
window.addBonusScore = function(points) { score += points; document.getElementById("scoreDisplay").innerText = score; };
window.showFloatingText = function(text, color) { createFloatingText(text, color); };