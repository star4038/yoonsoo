import * as THREE from 'three';

/**
 * drawBrickPattern - 벽돌 패턴을 캔버스에 그리는 내부 헬퍼
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} r - red (0-255)
 * @param {number} g - green (0-255)
 * @param {number} b - blue (0-255)
 */
function drawBrickPattern(ctx, r, g, b) {
    const brickH = 32, brickW = 64, mortar = 3;
    ctx.save();
    ctx.globalAlpha = 0.15;

    for (let row = 0; row < 8; row++) {
        const offsetX = (row % 2) * (brickW / 2);
        for (let col = -1; col < 5; col++) {
            const x = col * brickW + offsetX;
            const y = row * brickH;
            ctx.fillStyle = `rgba(${Math.min(255, r + 30)}, ${Math.min(255, g + 30)}, ${Math.min(255, b + 30)}, 1)`;
            ctx.fillRect(x + mortar, y + mortar, brickW - mortar * 2, brickH - mortar * 2);
            ctx.fillStyle = `rgba(${Math.max(0, r - 40)}, ${Math.max(0, g - 40)}, ${Math.max(0, b - 40)}, 1)`;
            ctx.fillRect(x, y, brickW, mortar);
            ctx.fillRect(x, y, mortar, brickH);
        }
    }

    ctx.globalAlpha = 0.12;
    for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
            const cx = 64 + sx * 128, cy = 64 + sy * 128;
            ctx.beginPath();
            ctx.arc(cx, cy, 16, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${Math.min(255, r + 60)}, ${Math.min(255, g + 60)}, ${Math.min(255, b + 60)}, 1)`;
            ctx.fill();
            ctx.strokeStyle = `rgba(${Math.max(0, r - 20)}, ${Math.max(0, g - 20)}, ${Math.max(0, b - 20)}, 1)`;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }
    ctx.restore();
}

/**
 * createBlockTexture - CanvasTexture로 이모지+단어를 렌더링한 텍스처 생성
 * @param {Object} data - { color: string, emoji: string, word: string }
 * @param {string} face - 'front' | 'back' | 'top' | 'side' | 'bottom' 등
 * @returns {THREE.CanvasTexture}
 */
export function createBlockTexture(data, face) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const color = data.color;
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);

    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 256, 256);
    drawBrickPattern(ctx, r, g, b);

    if (face === 'front') {
        ctx.font = '90px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(data.emoji, 128, 100);

        ctx.font = 'bold 40px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 4;
        ctx.strokeText(data.word, 128, 205);
        ctx.fillText(data.word, 128, 205);
    } else if (face === 'back') {
        ctx.font = 'bold 52px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 4;
        ctx.strokeText(data.word, 128, 128);
        ctx.fillText(data.word, 128, 128);
    } else if (face === 'top') {
        ctx.font = '100px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(data.emoji, 128, 128);
    } else {
        ctx.font = '60px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(data.emoji, 128, 128);
    }

    ctx.strokeStyle = `rgba(${Math.min(255, r + 40)}, ${Math.min(255, g + 40)}, ${Math.min(255, b + 40)}, 0.6)`;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 250);

    return new THREE.CanvasTexture(canvas);
}
