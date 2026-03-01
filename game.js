// --- NHẬP KHẨU VŨ KHÍ FIREBASE ---
import { db, auth } from "./firebase-config.js";
import { doc, getDoc, setDoc, collection, query, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
// --- NHẬP KHẨU HỆ THỐNG LÕI NEON ---
import { resetAugments, checkAugmentMilestones, hasAugment } from "./augments.js";
// --- NHẬP KHẨU HỆ THỐNG ÂM THANH ---
const bgmMusic = document.getElementById("bgmMusic");
const clearSound = document.getElementById("clearSound");
const gameOverSound = document.getElementById("gameOverSound");

const canvas = document.getElementById("gameBoard");
const ctx = canvas.getContext("2d");
let gameOver = false;
window.isPaused = false; // Cờ hiệu đóng băng thời gian
let score = 0;
let bestScore = 0;
const ROW = 20;
const COL = 10;
const SQ = 30;
const VACANT = "#ecf0f1";
// --- CODE MỚI: BIẾN CHO TIMER ---
let timeElapsed = 0; // Đếm số giây đã trôi qua
let timerInterval;   // Bộ đếm nhịp đồng hồ
// --- HỆ THỐNG ĐỘ KHÓ ---
let currentDropSpeed = 500; // Tốc độ mặc định
let isExtremeMode = false;  // Cờ đánh dấu chế độ địa ngục
window.gameKeys = {
    left: localStorage.getItem('keyLeft') || 'ArrowLeft',
    right: localStorage.getItem('keyRight') || 'ArrowRight',
    down: localStorage.getItem('keyDown') || 'ArrowDown',
    rotate: localStorage.getItem('keyRotate') || 'r',
    drop: localStorage.getItem('keyDrop') || ' ' // Mặc định Space là ' '
};

// Hàm để UI truyền lệnh thay đổi chế độ vào Game
window.setGameMode = function (speed, extremeFlag, modeName) {
    currentDropSpeed = speed;
    isExtremeMode = extremeFlag;
    window.currentModeName = modeName; // Lưu tên chế độ hiện tại để dùng trong UI
};

function drawSquare(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * SQ, y * SQ, SQ, SQ);
    ctx.strokeStyle = "BLACK";
    ctx.strokeRect(x * SQ, y * SQ, SQ, SQ);
}

let board = [];
for (let r = 0; r < ROW; r++) {
    board[r] = [];
    for (let c = 0; c < COL; c++) {
        board[r][c] = VACANT;
    }
}

function drawBoard() {
    // 1. Dọn dẹp sạch sẽ Canvas trước khi vẽ frame mới để lộ nền CSS Neon!
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let r = 0; r < ROW; r++) {
        for (let c = 0; c < COL; c++) {
            // 2. CHỈ vẽ gạch nếu ô đó CÓ GẠCH (Khác VACANT)
            if (board[r][c] !== VACANT) {
                drawSquare(c, r, board[r][c]);
            }
        }
    }
}

const I_Piece = [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
];

const J_Piece = [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0]
];

const L_Piece = [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0]
];

const O_Piece = [
    [1, 1],
    [1, 1]
];

const T_Piece = [
    [1, 1, 1],
    [0, 1, 0],
    [0, 0, 0]
];

// 1. Khối chữ S (Màu xanh lá theo yêu cầu)
const S_Piece = [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0]
];

// 2. Khối chữ Z (Màu đỏ - Tặng kèm cho đủ bộ)
const Z_Piece = [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0]
];

// 3. Khối 1x1 (Cứu tinh nhân loại)
const Single_Piece = [
    [1]
];

const PIECES = [
    [I_Piece, "cyan"],
    [J_Piece, "blue"],
    [L_Piece, "orange"],
    [O_Piece, "yellow"],
    [T_Piece, "purple"],
    [S_Piece, "green"],
    [Z_Piece, "red"],
    [Single_Piece, "white"]
];

let piece;
let color;
let pieceX;
let pieceY;
let lastActionWasRotate = false;

// --- KHU VỰC COPY THIẾU: Thêm lại các biến cho Next Block ---
let nextPiece;
let nextColor;
const nextCanvas = document.getElementById("nextBoard");
const nextCtx = nextCanvas.getContext("2d");

// --- HÀM NÂNG CẤP: TẠO KHỐI RANDOM CÓ TÍNH NEXT BLOCK ---
function generateRandomPiece() {
    // Nếu game mới mở (chưa có khối next nào) thì bốc ngẫu nhiên 1 khối làm Next trước
    if (!nextPiece) {
        let r1 = Math.floor(Math.random() * PIECES.length);
        nextPiece = PIECES[r1][0];
        nextColor = PIECES[r1][1];
    }

    // Đẩy khối Next hiện tại vào sân chơi (Thành Current)
    piece = nextPiece;
    color = nextColor;
    pieceX = 3;
    pieceY = 0;

    // Bốc thêm 1 khối ngẫu nhiên MỚI để dự bị cho lượt sau (Thành Next mới)
    let r2 = Math.floor(Math.random() * PIECES.length);
    nextPiece = PIECES[r2][0];
    nextColor = PIECES[r2][1];

    // Vẽ cái khối dự bị đó ra cái bảng nhỏ bên phải
    drawNextPiece();
}

// --- HÀM NÂNG CẤP: VẼ KHỐI NEXT CĂN GIỮA TUYỆT ĐỐI ---
function drawNextPiece() {
    // Dọn dẹp bảng nhỏ
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);

    // Tính toán khoảng cách để căn giữa
    let pieceSize = nextPiece.length * SQ;
    let offsetX = (nextCanvas.width - pieceSize) / 2;
    let offsetY = (nextCanvas.height - pieceSize) / 2;

    // Vẽ khối dự bị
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
generateRandomPiece();

function drawPiece(pieceToDraw, startX, startY, pieceColor) {
    for (let r = 0; r < pieceToDraw.length; r++) {
        for (let c = 0; c < pieceToDraw.length; c++) {
            if (pieceToDraw[r][c] === 1) {
                drawSquare(startX + c, startY + r, pieceColor);
            }
        }
    }
}

// --- HÀM XOAY NÂNG CẤP (CÓ WALL KICK) ---
function rotatePiece() {
    let rotated = [];
    let len = piece.length;

    for (let r = 0; r < len; r++) {
        rotated[r] = [];
        for (let c = 0; c < len; c++) {
            rotated[r][c] = piece[len - 1 - c][r];
        }
    }

    // THUẬT TOÁN WALL KICK (ĐÁ TƯỜNG)
    if (!collision(pieceX, pieceY, rotated)) {
        piece = rotated;               // Xoay bình thường
        lastActionWasRotate = true;
    } else if (!collision(pieceX - 1, pieceY, rotated)) {
        pieceX--; piece = rotated;     // Kẹt? Thử văng sang trái 1 ô
        lastActionWasRotate = true;
    } else if (!collision(pieceX + 1, pieceY, rotated)) {
        pieceX++; piece = rotated;     // Kẹt? Thử văng sang phải 1 ô
        lastActionWasRotate = true;
    } else if (!collision(pieceX, pieceY - 1, rotated)) {
        pieceY--; piece = rotated;     // Kẹt? Thử văng lên trên 1 ô (Lách đáy)
        lastActionWasRotate = true;
    }
    // Nếu vẫn kẹt thì hủy xoay, giữ nguyên
}

function collision(x, y, pieceToDetect) {
    for (let r = 0; r < pieceToDetect.length; r++) {
        for (let c = 0; c < pieceToDetect.length; c++) {
            if (pieceToDetect[r][c] === 0) continue;

            let newX = x + c;
            let newY = y + r;

            if (newX < 0 || newX >= COL || newY >= ROW) {
                return true;
            }
            if (newY >= 0 && board[newY][newX] !== VACANT) {
                return true;
            }
        }
    }
    return false;
}

// ==========================================
// --- HỆ THỐNG HIỆU ỨNG (PARTICLES & NEON TEXT) ---
// ==========================================
let particles = [];
let floatingTexts = [];

// 1. Hàm tạo hạt văng tung tóe khi nổ gạch
function createParticles(y) {
    const colors = ["#00f3ff", "#ff003c", "#bc13fe", "#ffd700", "#ffffff"];
    for (let c = 0; c < COL; c++) {
        for (let i = 0; i < 4; i++) { // 4 hạt cho mỗi ô gạch
            particles.push({
                x: c * SQ + Math.random() * SQ,
                y: y * SQ + Math.random() * SQ,
                vx: (Math.random() - 0.5) * 10, // Văng ngang
                vy: (Math.random() - 0.5) * 10, // Văng dọc
                life: 1.0,                      // Độ mờ giảm dần
                color: colors[Math.floor(Math.random() * colors.length)]
            });
        }
    }
}

// 2. Hàm tạo chữ nổi Neon (Clear, T-Spin...)
function createFloatingText(text, color) {
    floatingTexts.push({
        text: text,
        x: canvas.width / 2,
        y: canvas.height / 2, // Hiện ra từ giữa màn hình
        life: 1.0,
        color: color
    });
}

// 3. Hàm Render hiệu ứng (Sẽ được gọi liên tục mỗi khung hình)
function updateAndDrawEffects() {
    // Vẽ Hạt
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.03; // Hạt mờ dần
        
        if (p.life <= 0) {
            particles.splice(i, 1); // Chết thì xóa
        } else {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.shadowBlur = 10;
            ctx.shadowColor = p.color;
            ctx.fillRect(p.x, p.y, 4, 4);
            ctx.shadowBlur = 0; 
        }
    }

    // Vẽ Chữ Neon
    ctx.textAlign = "center";
    ctx.font = "15px 'Press Start 2P'";
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        let ft = floatingTexts[i];
        ft.y -= 1.5; // Chữ bay từ từ lên trên
        ft.life -= 0.015; // Chữ mờ dần
        
        if (ft.life <= 0) {
            floatingTexts.splice(i, 1);
        } else {
            ctx.globalAlpha = ft.life;
            ctx.fillStyle = ft.color;
            ctx.shadowBlur = 15;
            ctx.shadowColor = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.shadowBlur = 0; 
        }
    }
    ctx.globalAlpha = 1.0; // Reset lại Alpha cho game
}

// --- MÁY QUÉT T-SPIN ---
function checkTSpin() {
    // 1. Phải là khối chữ T (màu purple) và hành động cuối phải là Xoay
    if (color !== "purple" || !lastActionWasRotate) return false;

    // 2. Tìm tọa độ tâm của khối T (ô vuông ở giữa ma trận 3x3)
    let centerC = pieceX + 1;
    let centerR = pieceY + 1;

    // 3. Quét 4 góc chéo quanh tâm
    let corners = [
        [centerC - 1, centerR - 1], // Góc trên trái
        [centerC + 1, centerR - 1], // Góc trên phải
        [centerC - 1, centerR + 1], // Góc dưới trái
        [centerC + 1, centerR + 1]  // Góc dưới phải
    ];

    let filledCorners = 0;
    corners.forEach(corner => {
        let c = corner[0];
        let r = corner[1];
        // Tính là "bị chặn" nếu đụng tường hoặc đụng gạch đã khóa
        if (c < 0 || c >= COL || r >= ROW || (r >= 0 && board[r][c] !== VACANT)) {
            filledCorners++;
        }
    });

    // Nếu 3/4 góc bị chặn -> Chính là T-Spin!
    return filledCorners >= 3; 
}

function lock() {
    for (let r = 0; r < piece.length; r++) {
        for (let c = 0; c < piece.length; c++) {
            if (piece[r][c] === 0) continue;

            if (pieceY + r < 0) {
                alert("GAME OVER!");
                cancelAnimationFrame(animationId);
                clearInterval(timerInterval);
                return;
            }

            board[pieceY + r][pieceX + c] = color;
        }
    }
    let linesCleared = 0;
    for (let r = 0; r < ROW; r++) {
        let isRowFull = true;

        for (let c = 0; c < COL; c++) {
            if (board[r][c] === VACANT) {
                isRowFull = false;
                break;
            }
        }

        if (isRowFull) {
            createParticles(r); // Tạo hiệu ứng nổ khi xóa hàng
            board.splice(r, 1);

            let emptyRow = [];
            for (let c = 0; c < COL; c++) {
                emptyRow.push(VACANT);
            }

            board.unshift(emptyRow);
            linesCleared++;
        }
    }
    // 3. Cộng điểm (Nâng cấp Level 1: Nhân đôi điểm)
    if (linesCleared > 0) {
        clearSound.currentTime = 0;
        clearSound.play();
        let isTSpin = checkTSpin();
        let pointsEarned = 100 * Math.pow(2, linesCleared - 1);
        if (hasAugment('thu_ngan') && linesCleared <= 2) {
            pointsEarned = Math.floor(pointsEarned * 1.2); // Tăng 20% cho Clear 1 hoặc 2 hàng
        }
        if (isTSpin) {
            pointsEarned *= 2; // T-Spin nhân đôi điểm
            createFloatingText("T-SPIN X" + linesCleared, "#bc13fe"); // Hiện chữ T-Spin màu Tím
        } else {
            // Hiện chữ theo Combo
            if (linesCleared === 1) createFloatingText("CLEAR", "#00f3ff");        // Cyan
            else if (linesCleared === 2) createFloatingText("DOUBLE CLEAR", "#2bc56e");   // Xanh lá tươi mát
            else if (linesCleared === 3) createFloatingText("TRIPLE CLEAR", "#ff003c");   // Red
            else if (linesCleared >= 4) createFloatingText("TETRIS!!!", "#ffd700");// Vàng
        }
        score += pointsEarned;
        document.getElementById("scoreDisplay").innerText = score;
        checkAugmentMilestones(score); // Kiểm tra nếu đạt mốc điểm để mở khóa Augment
    }
}

document.addEventListener("keydown", function (event) {
    // 1. CẢN TRÌNH DUYỆT CUỘN TRANG KHI ĐANG CHƠI GAME
    const gameScreen = document.getElementById("gameScreen");
    if (gameScreen && !gameScreen.classList.contains('hidden')) {
        if (Object.values(window.gameKeys).includes(event.key)) {
            event.preventDefault(); // Tuyệt kỹ chặn cuộn trang!
        }
    }

    if (gameOver || window.isPaused) return;

    // 2. CHUẨN HÓA PHÍM (Để user gõ 'r' hay 'R' đều nhận)
    const pressed = event.key.toLowerCase();
    const kLeft = window.gameKeys.left.toLowerCase();
    const kRight = window.gameKeys.right.toLowerCase();
    const kDown = window.gameKeys.down.toLowerCase();
    const kRotate = window.gameKeys.rotate.toLowerCase();
    const kDrop = window.gameKeys.drop.toLowerCase();

    // 3. XỬ LÝ LOGIC CHUYỂN ĐỘNG
    if (pressed === kLeft && !collision(pieceX - 1, pieceY, piece)) {
        pieceX--; lastActionWasRotate = false; // Reset cờ xoay khi di chuyển ngang
    } else if (pressed === kRight && !collision(pieceX + 1, pieceY, piece)) {
        pieceX++; lastActionWasRotate = false; // Reset cờ xoay khi di chuyển ngang
    } else if (pressed === kDown && !collision(pieceX, pieceY + 1, piece)) {
        pieceY++; lastActionWasRotate = false; // Reset cờ xoay khi di chuyển xuống
    } else if (pressed === kRotate) {
        rotatePiece();
    } else if (pressed === kDrop || event.key === window.gameKeys.drop) { 
        // HARD DROP: Rơi cái vèo xuống đáy thay vì rơi từng nấc
        while (!collision(pieceX, pieceY + 1, piece)) {
            pieceY++;
        }
        lastActionWasRotate = false; // Reset cờ xoay khi hard drop
        drop(); // Gọi hàm drop() để khóa gạch và tính điểm
        return; 
    }

    drawBoard();
    drawGhostPiece(); // Vẽ bóng mờ trước khi vẽ gạch thật để nó nằm dưới
    drawPiece(piece, pieceX, pieceY, color);
});

function drop() {
    if (gameOver) return;

    if (!collision(pieceX, pieceY + 1, piece)) {
        pieceY++;
    } else {
        lock();
        generateRandomPiece();

        if (collision(pieceX, pieceY, piece)) {
            drawBoard();
            drawGhostPiece(); // Vẽ bóng mờ trước khi vẽ gạch thật để nó nằm dưới
            drawPiece(piece, pieceX, pieceY, color);
            cancelAnimationFrame(animationId);
            clearInterval(timerInterval);
            gameOver = true;
            bgmMusic.pause();
            gameOverSound.currentTime = 0;
            gameOverSound.play();
            document.getElementById("finalScoreDisplay").innerText = score;
            updateBestScore(score, timeElapsed); // Gửi cả điểm số và thời gian đã chơi lên Firebase
            if (typeof window.showGameOverScreen === "function") {
                window.showGameOverScreen();
            }
            return;
        }
    }

    drawBoard();
    drawGhostPiece(); // Vẽ bóng mờ trước khi vẽ gạch thật để nó nằm dưới
    drawPiece(piece, pieceX, pieceY, color);
}

// --- HỆ THỐNG GHOST BLOCK (BÓNG MỜ) ---

// 1. Hàm tính toán tọa độ đáy (Mô phỏng rơi)
function getGhostY() {
    let ghostY = pieceY;
    // Cứ thử tăng Y lên từng nấc cho đến khi phát hiện va chạm
    while (!collision(pieceX, ghostY + 1, piece)) {
        ghostY++;
    }
    return ghostY;
}

// 2. Hàm vẽ bóng mờ chuẩn phong cách Neon
function drawGhostPiece() {
    const ghostY = getGhostY();
    
    for (let r = 0; r < piece.length; r++) {
        for (let c = 0; c < piece.length; c++) {
            if (piece[r][c] === 1) {
                // Tô màu nền trong suốt (chỉ hơi mờ mờ)
                ctx.fillStyle = "rgba(255, 255, 255, 0.05)"; 
                ctx.fillRect((pieceX + c) * SQ, (ghostY + r) * SQ, SQ, SQ);
                
                // Kẻ viền (Stroke) phát sáng theo màu của viên gạch
                ctx.strokeStyle = "#aaaaaa"; // Màu xám sáng cho viền bóng mờ
                ctx.lineWidth = 2; // Viền dày một chút cho ngầu
                ctx.strokeRect((pieceX + c) * SQ, (ghostY + r) * SQ, SQ, SQ);
                
                // Trả lại viền mỏng bình thường để không ảnh hưởng đến vẽ gạch thật
                ctx.lineWidth = 1; 
            }
        }
    }
}

// --- BOSS CUỐI: LOGIC LƯU ĐIỂM FIREBASE ---

// 1. Hàm lấy điểm từ mây về khi bắt đầu chơi
async function loadBestScore() {
    const user = auth.currentUser;
    if (!user) return; // Không đăng nhập thì bỏ qua

    const userRef = doc(db, "users", user.uid); // Tìm đúng ngăn kéo của user này
    const docSnap = await getDoc(userRef);

    if (docSnap.exists()) {
        const data = docSnap.data();
        
        // Tự động nối tên: Nếu đang chơi EASY -> tìm cột "EASY_score"
        let scoreField = currentModeName + "_score"; 
        
        // Lấy điểm tương ứng, nếu chưa có (user cũ) thì gán = 0
        bestScore = data[scoreField] || 0;
        document.getElementById("bestScoreDisplay").innerText = bestScore;
    }
}

// 2. Hàm kiểm tra và lưu điểm lên mây khi Game Over
// Thay đổi tham số nhận vào để nhận cả điểm số và thời gian
// 2. Hàm kiểm tra và lưu điểm lên mây khi Game Over (Đã nâng cấp theo Mode)
async function updateBestScore(currentScore, currentTime) {
    const user = auth.currentUser;
    if (!user) return; 

    const userRef = doc(db, "users", user.uid); 
    
    try {
        const docSnap = await getDoc(userRef);
        let dbBestScore = 0;
        let dbBestTime = 0; 
        
        // Tạo biến tên cột linh hoạt (VD: "HARD_score" và "HARD_time")
        let scoreField = currentModeName + "_score";
        let timeField = currentModeName + "_time";

        if (docSnap.exists()) {
            const data = docSnap.data();
            dbBestScore = data[scoreField] || 0;
            dbBestTime = data[timeField] || 0;
        }

        // So sánh: Lấy điểm cao hơn giữa ván vừa chơi và kỷ lục cũ của Mode này
        let newBestScore = Math.max(currentScore, dbBestScore);
        let newBestTime = Math.max(currentTime, dbBestTime);

        // Bắn lên Firestore dùng cú pháp [biến_động]
        await setDoc(userRef, { 
            [scoreField]: newBestScore,
            [timeField]: newBestTime
            // Xóa dòng bestMode cũ đi vì giờ mình đã chia cột rõ ràng rồi
        }, { merge: true }); 
        
        bestScore = newBestScore; 
        document.getElementById("bestScoreDisplay").innerText = bestScore;

    } catch(error) {
        if (typeof window.showError === 'function') {
            window.showError("Lỗi hệ thống lưu điểm: " + error.message);
        }
    }
}

// --- HỆ THỐNG LEADERBOARD ---
window.loadLeaderboard = async function(mode) {
    const tbody = document.getElementById('leaderboardBody');
    if (!tbody) return;

    // Hiển thị trạng thái đang tải cực ngầu
    tbody.innerHTML = '<tr><td colspan="4" style="color: var(--neon-cyan);">Đang tải dữ liệu từ trạm vũ trụ...</td></tr>';

    try {
        const scoreField = mode + "_score";
        const timeField = mode + "_time";

        // Lệnh truy vấn: Vào bảng users, xếp điểm từ cao xuống thấp (desc), lấy Top 10
        const q = query(collection(db, "users"), orderBy(scoreField, "desc"), limit(10));
        const querySnapshot = await getDocs(q);

        let htmlContent = '';
        let rank = 1;

        querySnapshot.forEach((doc) => {
            const data = doc.data();
            const score = data[scoreField] || 0;
            const time = data[timeField] || 0;
            const username = data.username ? data.username.toUpperCase() : "UNKNOWN";

            // Bỏ qua không in ra những user có điểm = 0 (Chưa từng chơi Mode này)
            if (score === 0) return;

            // Tạo hiệu ứng màu sắc cho Top 1, 2, 3
            let rankClass = '';
            let rankText = rank + 'TH';
            if (rank === 1) { rankClass = 'rank-1'; rankText = '1ST'; }
            else if (rank === 2) { rankClass = 'rank-2'; rankText = '2ND'; }
            else if (rank === 3) { rankClass = 'rank-3'; rankText = '3RD'; }

            // Lắp ráp từng hàng (Row) của bảng
            htmlContent += `
                <tr>
                    <td class="${rankClass}">${rankText}</td>
                    <td>${username}</td>
                    <td style="color: var(--neon-cyan);">${score}</td>
                    <td>${time}</td>
                </tr>
            `;
            rank++;
        });

        // Nếu rỗng (chưa ai chơi)
        if (htmlContent === '') {
            tbody.innerHTML = '<tr><td colspan="4" style="color: #666;">Chưa có kỷ lục nào được ghi nhận ở chế độ này!</td></tr>';
        } else {
            tbody.innerHTML = htmlContent; // Đổ dữ liệu thật vào bảng
        }

    } catch (error) {
        console.error("Lỗi tải Leaderboard: ", error);
        tbody.innerHTML = '<tr><td colspan="4" style="color: var(--neon-red);">Lỗi kết nối máy chủ!</td></tr>';
    }
};

// --- HỆ THỐNG GAME LOOP MỚI (requestAnimationFrame) ---
let dropCounter = 0; // Bộ đếm thời gian tích lũy
let lastTime = 0;    // Lưu lại thời điểm của frame trước đó
let animationId = null; // Biến giữ ID để dừng vòng lặp khi Game Over

// Hàm cốt lõi đếm nhịp cho toàn bộ Game
function gameLoop(timestamp = 0) {
    if (gameOver) return;

    // Tính toán thời gian trôi qua giữa 2 khung hình (Delta Time)
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    if (!window.isPaused) {
        dropCounter += deltaTime;
        if (dropCounter > currentDropSpeed) {
            drop();
            dropCounter = 0;
        }

        drawBoard();
        drawGhostPiece();
        drawPiece(piece, pieceX, pieceY, color);
        updateAndDrawEffects();
    }

    animationId = requestAnimationFrame(gameLoop);
}

window.startTetrisGame = function () {
    gameOver = false;
    window.isPaused = false;
    resetAugments(); // Đặt lại Augments về trạng thái ban đầu khi bắt đầu ván mới
    score = 0;
    document.getElementById("scoreDisplay").innerText = score;
    timeElapsed = 0;
    document.getElementById("timerDisplay").innerText = "00:00";
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (!gameOver && !window.isPaused) { // Chỉ tính thời gian khi game chưa kết thúc và không bị đóng băng
            timeElapsed++;
            let minutes = String(Math.floor(timeElapsed / 60)).padStart(2, '0');
            let seconds = String(timeElapsed % 60).padStart(2, '0');
            document.getElementById("timerDisplay").innerText = `${minutes}:${seconds}`;
        }
    }, 1000);
    loadBestScore(); // Tải điểm cao nhất của user về khi bắt đầu chơi
    for (let r = 0; r < ROW; r++) {
        for (let c = 0; c < COL; c++) {
            board[r][c] = VACANT;
        }
    }
    pieceX = 3;
    pieceY = 0;
    generateRandomPiece();
    drawBoard();
    drawGhostPiece();
    drawPiece(piece, pieceX, pieceY, color); 
    const nextCanvas = document.getElementById("nextBoard");
    if (nextCanvas) {
        // Dùng opacity = 0 để làm nó trong suốt (tàng hình) nhưng vẫn giữ nguyên vị trí, không làm méo UI
        nextCanvas.style.opacity = isExtremeMode ? "0" : "1";
    }
    // Bật nhạc nền xập xình khi bắt đầu chơi, đồng thời reset lại từ đầu để đảm bảo không bị lệch nhạc
    bgmMusic.currentTime = 0;
    bgmMusic.play().catch(e => console.log("Chờ user tương tác mới được bật nhạc"));
    // --- KHỞI ĐỘNG VÒNG LẶP rAF ---
    if (animationId) cancelAnimationFrame(animationId);
    dropCounter = 0;
    lastTime = performance.now(); // Lấy mốc thời gian siêu chính xác lúc bắt đầu
    gameLoop(lastTime);
};

// --- API CHO AUGMENTS.JS SỬ DỤNG ---
window.modifyDropSpeed = function(multiplier) {
    currentDropSpeed *= multiplier;
};

window.addBonusScore = function(points) {
    score += points;
    document.getElementById("scoreDisplay").innerText = score;
};

window.showFloatingText = function(text, color) {
    createFloatingText(text, color);
};

// --- HÀM THOÁT GAME GIỮA CHỪNG (QUIT GAME) ---
window.quitGame = function() {
    // 1. Khóa game lại để chặn gạch rơi và tính điểm
    gameOver = true; 
    
    // 2. Tắt vòng lặp requestAnimationFrame và đồng hồ Timer
    if (animationId) cancelAnimationFrame(animationId);
    if (timerInterval) clearInterval(timerInterval);
    
    // 3. Tắt nhạc trong trận, bật lại nhạc sảnh (Standby)
    bgmMusic.pause();
    const standbyMusic = document.getElementById('standbySound');
    if (standbyMusic) {
        standbyMusic.volume = localStorage.getItem('volStandby') || 0.4;
        standbyMusic.play().catch(e => console.log("Lỗi bật nhạc sảnh: ", e));
    }
    
    // 4. Đá về màn hình chính
    if (typeof window.showIntroScreen === "function") {
        window.showIntroScreen();
    }
};