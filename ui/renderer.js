import { ROW, COL, VACANT } from '../core/board.js';
import { computeFittedFontSize } from '../core/engine.js';

const SQ = 30;
const PARTICLE_COLORS = ['#00f3ff', '#ff003c', '#bc13fe', '#ffd700', '#ffffff'];
const PHOENIX_COLORS = ['#ff4500', '#ffd700', '#ff003c', '#ff8c00', '#ffffff'];

function drawCell(ctx, x, y, color, size = SQ) {
    ctx.fillStyle = color;
    ctx.fillRect(x * size, y * size, size, size);
    ctx.strokeStyle = 'BLACK';
    ctx.strokeRect(x * size, y * size, size, size);
}

function drawMatrix(ctx, matrix, startX, startY, color, size = SQ) {
    for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c] === 1) drawCell(ctx, startX + c, startY + r, color, size);
        }
    }
}

function drawBoardCells(ctx, board) {
    if (!board) return;
    for (let r = 0; r < ROW; r++) {
        for (let c = 0; c < COL; c++) {
            const cell = board[r][c];
            if (cell !== VACANT) drawCell(ctx, c, r, cell);
        }
    }
}

function drawGhostPiece(ctx, activePiece, ghostY) {
    if (!activePiece || typeof ghostY !== 'number') return;
    const { matrix, x } = activePiece;
    for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c] !== 1) continue;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.fillRect((x + c) * SQ, (ghostY + r) * SQ, SQ, SQ);
            ctx.strokeStyle = '#aaaaaa';
            ctx.lineWidth = 2;
            ctx.strokeRect((x + c) * SQ, (ghostY + r) * SQ, SQ, SQ);
            ctx.lineWidth = 1;
        }
    }
}

function getOccupiedBounds(matrix) {
    let minR = matrix.length;
    let maxR = -1;
    let minC = matrix[0].length;
    let maxC = -1;
    for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c] !== 1) continue;
            if (r < minR) minR = r;
            if (r > maxR) maxR = r;
            if (c < minC) minC = c;
            if (c > maxC) maxC = c;
        }
    }
    return { minR, maxR, minC, maxC };
}

function drawPieceInSlot(ctx, piece, canvasWidth, slotTop, slotHeight, cellSize) {
    if (!piece || !piece.matrix) return;
    const { matrix, color } = piece;
    const { minR, maxR, minC, maxC } = getOccupiedBounds(matrix);
    if (maxR < minR || maxC < minC) return;
    const drawW = (maxC - minC + 1) * cellSize;
    const drawH = (maxR - minR + 1) * cellSize;
    const offsetX = (canvasWidth - drawW) / 2;
    const offsetY = slotTop + (slotHeight - drawH) / 2;
    for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
            if (matrix[r][c] !== 1) continue;
            ctx.fillStyle = color;
            ctx.fillRect(offsetX + (c - minC) * cellSize, offsetY + (r - minR) * cellSize, cellSize, cellSize);
            ctx.strokeStyle = 'BLACK';
            ctx.strokeRect(offsetX + (c - minC) * cellSize, offsetY + (r - minR) * cellSize, cellSize, cellSize);
        }
    }
}

function drawSlotDivider(ctx, width, y, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(6, y);
    ctx.lineTo(width - 6, y);
    ctx.stroke();
    ctx.restore();
}

function drawPreviewStack(ctx, targetCanvas, pieces, slotCount, dividerColor) {
    const slots = Math.min(2, Math.max(1, slotCount));
    const slotHeight = targetCanvas.height / slots;
    const cellSize = slots === 1 ? 26 : 13;
    if (slots === 2) drawSlotDivider(ctx, targetCanvas.width, slotHeight, dividerColor);
    if (!Array.isArray(pieces)) return;
    for (let i = 0; i < Math.min(slots, pieces.length); i++) {
        drawPieceInSlot(ctx, pieces[i], targetCanvas.width, i * slotHeight, slotHeight, cellSize);
    }
}

function drawHiddenPreviewLabel(ctx, targetCanvas) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = "11px 'Press Start 2P'";
    ctx.fillStyle = 'rgba(255, 0, 60, 0.65)';
    ctx.fillText('HIDDEN', targetCanvas.width / 2, targetCanvas.height / 2);
    ctx.restore();
}

function drawFogOverlay(ctx, canvas, fogStartRow) {
    if (typeof fogStartRow !== 'number') return;
    const fogY = Math.max(0, Math.min(ROW, fogStartRow)) * SQ;
    const gradient = ctx.createLinearGradient(0, fogY, 0, canvas.height);
    gradient.addColorStop(0, 'rgba(13, 14, 21, 0.82)');
    gradient.addColorStop(0.25, 'rgba(10, 4, 24, 0.96)');
    gradient.addColorStop(1, 'rgba(5, 2, 12, 0.99)');
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.fillRect(0, fogY, canvas.width, canvas.height - fogY);
    ctx.strokeStyle = 'rgba(188, 19, 254, 0.85)';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#00f3ff';
    ctx.beginPath();
    ctx.moveTo(0, fogY);
    ctx.lineTo(canvas.width, fogY);
    ctx.stroke();
    ctx.restore();
}

function stepAndDrawParticles(ctx, particles) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay || 0.03;
        if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.fillRect(p.x, p.y, p.size || 4, p.size || 4);
        ctx.shadowBlur = 0;
    }
}

function resolveFittedFontSize(ctx, text, maxWidth, baseSize = 15, minSize = 8) {
    ctx.font = `${baseSize}px 'Press Start 2P'`;
    const measuredWidth = ctx.measureText(text).width;
    const fittedSize = computeFittedFontSize(measuredWidth, maxWidth, baseSize, minSize);
    ctx.font = `${fittedSize}px 'Press Start 2P'`;
    return fittedSize;
}

function stepAndDrawTexts(ctx, floatingTexts, canvasWidth = 300) {
    const maxWidth = Math.max(80, canvasWidth - 16);
    ctx.textAlign = 'center';
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y -= 1.5;
        ft.life -= 0.015;
        if (ft.life <= 0) {
            floatingTexts.splice(i, 1);
            continue;
        }
        resolveFittedFontSize(ctx, ft.text, maxWidth, 15, 8);
        ctx.globalAlpha = ft.life;
        ctx.fillStyle = ft.color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.shadowBlur = 0;
    }
}

function spawnRowParticles(particles, row) {
    for (let c = 0; c < COL; c++) {
        for (let i = 0; i < 4; i++) {
            particles.push({
                x: c * SQ + Math.random() * SQ,
                y: row * SQ + Math.random() * SQ,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                life: 1.0,
                color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)]
            });
        }
    }
}

function spawnPhoenixBurst(particles, rowsToClear = 6) {
    const startRow = Math.max(0, ROW - rowsToClear);
    for (let r = startRow; r < ROW; r++) {
        for (let c = 0; c < COL; c++) {
            particles.push({
                x: c * SQ + Math.random() * SQ,
                y: r * SQ + Math.random() * SQ,
                vx: (Math.random() - 0.5) * 9,
                vy: -2 - Math.random() * 8,
                life: 1.0,
                decay: 0.02,
                size: 5,
                color: PHOENIX_COLORS[Math.floor(Math.random() * PHOENIX_COLORS.length)]
            });
        }
    }
}

function renderNextPreview(state, nextPieces, visibleNextCount) {
    const { nextCanvas, nextCtx } = state;
    if (!nextCanvas || !nextCtx) return;
    nextCanvas.style.opacity = '1';
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (!visibleNextCount || visibleNextCount <= 0) {
        drawHiddenPreviewLabel(nextCtx, nextCanvas);
        return;
    }
    drawPreviewStack(nextCtx, nextCanvas, nextPieces, visibleNextCount, 'rgba(255, 0, 60, 0.55)');
}

function renderHoldPreview(state, holdPieces, maxHoldSlots = 1) {
    const { holdCanvas, holdCtx } = state;
    if (!holdCanvas || !holdCtx) return;
    holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
    drawPreviewStack(holdCtx, holdCanvas, holdPieces, maxHoldSlots, 'rgba(0, 243, 255, 0.45)');
}

function drawFrame(state, snapshot, advanceEffects) {
    const { canvas, ctx } = state;
    if (!canvas || !ctx || !snapshot) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBoardCells(ctx, snapshot.board);
    drawGhostPiece(ctx, snapshot.activePiece, snapshot.ghostY);
    if (snapshot.isPieceVisible !== false && snapshot.activePiece) {
        const p = snapshot.activePiece;
        drawMatrix(ctx, p.matrix, p.x, p.y, p.color);
    }
    drawFogOverlay(ctx, canvas, snapshot.fogStartRow);
    renderNextPreview(state, snapshot.nextPieces, snapshot.visibleNextCount);
    renderHoldPreview(state, snapshot.holdPieces, snapshot.maxHoldSlots);
    if (advanceEffects) {
        stepAndDrawParticles(ctx, state.particles);
        stepAndDrawTexts(ctx, state.floatingTexts, canvas.width);
        ctx.globalAlpha = 1.0;
    }
}

export function createRenderer(canvas, nextCanvas, holdCanvas = null) {
    const state = {
        canvas,
        ctx: canvas ? canvas.getContext('2d') : null,
        nextCanvas,
        nextCtx: nextCanvas ? nextCanvas.getContext('2d') : null,
        holdCanvas,
        holdCtx: holdCanvas ? holdCanvas.getContext('2d') : null,
        particles: [],
        floatingTexts: []
    };
    return {
        render: (snapshot) => drawFrame(state, snapshot, true),
        renderStatic: (snapshot) => drawFrame(state, snapshot, false),
        addLineParticles: (rowOrRows) => {
            const rows = Array.isArray(rowOrRows) ? rowOrRows : [rowOrRows];
            rows.forEach((row) => spawnRowParticles(state.particles, row));
        },
        spawnPhoenixParticles: (rowsToClear = 6) => spawnPhoenixBurst(state.particles, rowsToClear),
        addFloatingText: (text, color) => {
            if (!state.canvas) return;
            state.floatingTexts.push({ text, x: state.canvas.width / 2, y: state.canvas.height / 2, life: 1.0, color });
        },
        resetEffects: () => {
            state.particles = [];
            state.floatingTexts = [];
        }
    };
}
