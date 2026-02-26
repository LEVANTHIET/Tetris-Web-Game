const canvas = document.getElementById("gameBoard");
const ctx = canvas.getContext("2d");
let gameOver = false;
const ROW = 20; // 20 hàng
const COL = 10; // 10 cột
const SQ = 30;  // Kích thước 1 ô vuông
const VACANT = "#ecf0f1"; // Màu của ô trống (màu nền)

// Hàm vẽ 1 ô vuông (giữ nguyên)
function drawSquare(x, y, color) {
    ctx.fillStyle = color; 
    ctx.fillRect(x * SQ, y * SQ, SQ, SQ); 
    ctx.strokeStyle = "BLACK"; 
    ctx.strokeRect(x * SQ, y * SQ, SQ, SQ); 
}

// --- 1. TẠO BỘ NHỚ CHO BẢNG GAME (BOARD) ---
let board = [];
for (let r = 0; r < ROW; r++) {
    board[r] = [];
    for (let c = 0; c < COL; c++) {
        board[r][c] = VACANT; // Ban đầu tất cả đều là ô trống
    }
}

// Hàm vẽ lại TOÀN BỘ cái bảng dựa trên bộ nhớ
function drawBoard() {
    for (let r = 0; r < ROW; r++) {
        for (let c = 0; c < COL; c++) {
            drawSquare(c, r, board[r][c]);
        }
    }
}

// --- BỘ SƯU TẬP 5 LOẠI GẠCH ---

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

const PIECES = [
    [I_Piece, "cyan"],     // Xanh lơ
    [J_Piece, "blue"],     // Xanh dương
    [L_Piece, "orange"],   // Cam
    [O_Piece, "yellow"],   // Vàng
    [T_Piece, "purple"]    // Tím
];

// Khai báo biến nhưng KHÔNG gán cứng giá trị ban đầu nữa
let piece;
let color;
let pieceX;
let pieceY;

// --- HÀM MỚI: TẠO KHỐI RANDOM ---
function generateRandomPiece() {
    // Math.random() tạo số thập phân từ 0 đến < 1. 
    // Nhân với PIECES.length (là 5) sẽ ra số từ 0 đến 4.99...
    // Math.floor() sẽ làm tròn xuống thành số nguyên: 0, 1, 2, 3, hoặc 4
    let r = Math.floor(Math.random() * PIECES.length); 

    piece = PIECES[r][0]; // Lấy bản vẽ hình khối (I, J, L, O, T)
    color = PIECES[r][1]; // Lấy màu sắc tương ứng
    
    // Đặt lại tọa độ xuất phát trên nóc màn hình
    pieceX = 3;
    pieceY = 0;
}

// Gọi hàm này ngay 1 lần để tạo ra viên gạch đầu tiên khi vừa mở web
generateRandomPiece(); 

// Hàm vẽ khối đang rơi (giữ nguyên)
function drawPiece(pieceToDraw, startX, startY, pieceColor) {
    for (let r = 0; r < pieceToDraw.length; r++) {
        for (let c = 0; c < pieceToDraw.length; c++) {
            if (pieceToDraw[r][c] === 1) {
                drawSquare(startX + c, startY + r, pieceColor);
            }
        }
    }
}

// --- HÀM MỚI: XOAY KHỐI GẠCH 90 ĐỘ ---
function rotatePiece() {
    let rotated = []; // Tạo một cuốn sổ nháp để chứa hình sau khi xoay
    let len = piece.length; // Kích thước của khối (ví dụ 3x3 thì len = 3)

    // Dùng 2 vòng lặp để biến đổi hàng thành cột (xoay 90 độ)
    for (let r = 0; r < len; r++) {
        rotated[r] = [];
        for (let c = 0; c < len; c++) {
            // Công thức chuẩn để xoay 90 độ cùng chiều kim đồng hồ
            rotated[r][c] = piece[len - 1 - c][r];
        }
    }

    // QUAN TRỌNG: "Nhìn trước khi bước"
    // Phải kiểm tra xem CÁI HÌNH MỚI sau khi xoay có bị vướng tường hay vướng gạch cũ không!
    if (!collision(pieceX, pieceY, rotated)) {
        // Nếu an toàn (không va chạm) thì mới chính thức cập nhật hình dáng mới
        piece = rotated;
    }
}

// --- 2. NÂNG CẤP HÀM VA CHẠM (Kiểm tra xem có đụng gạch cũ không) ---
function collision(x, y, pieceToDetect) {
    for (let r = 0; r < pieceToDetect.length; r++) {
        for (let c = 0; c < pieceToDetect.length; c++) {
            if (pieceToDetect[r][c] === 0) continue;
            
            let newX = x + c;
            let newY = y + r;
            
            // Đụng tường trái, phải, đáy
            if (newX < 0 || newX >= COL || newY >= ROW) {
                return true; 
            }
            // Đụng phải cục gạch cũ đã "đổ bê tông"
            // (Nếu màu của ô đó khác màu VACANT nghĩa là đã có gạch)
            if (newY >= 0 && board[newY][newX] !== VACANT) {
                return true;
            }
        }
    }
    return false; 
}

// --- HÀM LOCK NÂNG CẤP: VỪA ĐỔ BÊ TÔNG, VỪA KIỂM TRA XÓA HÀNG ---
function lock() {
    // 1. ĐỔ BÊ TÔNG (Phần này giữ nguyên)
    for (let r = 0; r < piece.length; r++) {
        for (let c = 0; c < piece.length; c++) {
            if (piece[r][c] === 0) continue; 
            
            // Lưu ý nhỏ xíu: Nếu nó đổ bê tông ở tít trên nóc (pieceY < 0) 
            // thì nghĩa là game over cmnr, nhưng tạm thời mình cứ khóa lại đã
            if (pieceY + r < 0) {
                alert("GAME OVER NHÁ EM TRAI!");
                // Dừng Game Loop lại
                clearInterval(gameInterval);
                return;
            }
            
            board[pieceY + r][pieceX + c] = color;
        }
    }

    // 2. KIỂM TRA VÀ XÓA HÀNG ĐẦY (Logic của em đây)
    for (let r = 0; r < ROW; r++) {
        let isRowFull = true; // Giả sử ban đầu hàng r là đầy
        
        // Quét qua tất cả các cột trong hàng r
        for (let c = 0; c < COL; c++) {
            if (board[r][c] === VACANT) {
                isRowFull = false; // Phát hiện có 1 ô trống -> Hàng chưa đầy!
                break; // Thoát vòng lặp cột ngay, đỡ mất công tìm thêm
            }
        }

        // Nếu quét xong mà isRowFull vẫn là true (tức là không có ô VACANT nào)
        if (isRowFull) {
            // CẮT HÀNG ĐÓ ĐI!
            board.splice(r, 1); // Cắt 1 hàng tại vị trí r
            
            // TẠO 1 HÀNG TRỐNG MỚI TAI TRÊN CÙNG
            let emptyRow = []; // Chuẩn bị 1 mảng mới
            for(let c = 0; c < COL; c++) {
                emptyRow.push(VACANT); // Bơm 10 ô trống vào
            }
            
            // NHÉT HÀNG TRỐNG ĐÓ VÀO ĐẦU BẢNG BOARD
            board.unshift(emptyRow);
            
            // Xong! Tự động các hàng cũ bị tụt xuống 1 ô.
        }
    }
}

// Điều khiển bàn phím (Nâng cấp vẽ lại Board thay vì clearBoard)
document.addEventListener("keydown", function(event) {
    if (gameOver) return;
    if (event.key === "ArrowLeft" && !collision(pieceX - 1, pieceY, piece)) {
        pieceX--; 
    } else if (event.key === "ArrowRight" && !collision(pieceX + 1, pieceY, piece)) {
        pieceX++; 
    } else if (event.key === "ArrowDown" && !collision(pieceX, pieceY + 1, piece)) {
        pieceY++;
    } else if (event.key === "r" || event.key === "R") { // Bắt thêm phím R hoặc r
        rotatePiece(); // Gọi hàm xoay
    }
    
    drawBoard(); 
    drawPiece(piece, pieceX, pieceY, color); 
});

// Cập nhật lại hàm rơi xuống
function drop() {
    if (gameOver) return; // Nếu game over rồi thì ngưng rơi

    if (!collision(pieceX, pieceY + 1, piece)) {
        pieceY++; 
    } else {
        lock(); // 1. Đổ bê tông
        generateRandomPiece(); // 2. Sinh khối mới

        // 3. KIỂM TRA GAME OVER NGAY LẬP TỨC
        // Nếu khối mới sinh ra mà đã đụng luôn vào đống gạch cũ -> Chết!
        if (collision(pieceX, pieceY, piece)) {
            drawBoard(); 
            drawPiece(piece, pieceX, pieceY, color); // Vẽ nốt viên cuối
            
            alert("GAME OVER NHÁ EM TRAI! TRÌNH CÒN NON LẮM =)))");
            clearInterval(gameInterval); // Dừng vòng lặp thời gian
            gameOver = true; // Bật công tắc kết thúc game
            return; // Dừng hàm lại ngay
        }
    }

    drawBoard(); 
    drawPiece(piece, pieceX, pieceY, color); 
}

// Cho game chạy
let gameInterval = setInterval(drop, 500);