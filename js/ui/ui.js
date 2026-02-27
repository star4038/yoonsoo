// ==========================================
// UI FUNCTIONS
// ==========================================
import BLOCK_DATA from '../data/blockData.js';
import state from '../state/gameState.js';
import { createGhostBlock } from '../blocks/blockMesh.js';

export function updateCurrentBlockUI() {
    document.getElementById('cb-emoji').textContent = state.currentBlockData.emoji;
    document.getElementById('cb-word').textContent = state.currentBlockData.word;
}

export function updateInfoPanel() {
    document.getElementById('block-count').textContent = state.placedBlocks.length;
    document.getElementById('word-count').textContent = state.learnedWords.size;
}

export function renderPalette() {
    const container = document.getElementById('palette-items');
    container.innerHTML = '';

    BLOCK_DATA[state.currentCategory].forEach(data => {
        const div = document.createElement('div');
        div.className = 'palette-block' + (data.word === state.currentBlockData.word && data.emoji === state.currentBlockData.emoji ? ' selected' : '');
        div.style.background = data.color;
        div.innerHTML = `
            <div class="block-emoji">${data.emoji}</div>
            <div class="block-word">${data.word}</div>
        `;
        div.onclick = () => {
            state.currentBlockData = data;
            createGhostBlock();
            renderPalette();
            updateCurrentBlockUI();
            if (state.isMobile && state.paletteOpen) togglePalette();
        };
        container.appendChild(div);
    });
}

let currentToast = null;
export function showToast(message) {
    if (currentToast) currentToast.remove();
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    currentToast = toast;
    setTimeout(() => {
        if (currentToast === toast) {
            toast.remove();
            currentToast = null;
        }
    }, 2000);
}

export function togglePalette() {
    if (!state.isMobile) return; // 데스크탑에서는 항상 열려있음
    state.paletteOpen = !state.paletteOpen;
    document.getElementById('block-palette').classList.toggle('open', state.paletteOpen);
    document.getElementById('palette-overlay').classList.toggle('visible', state.paletteOpen);
}

export function setMode(mode) {
    state.currentMode = mode;
    // eventHandler.js의 deselectBlock()을 커스텀 이벤트로 호출 (순환 참조 방지)
    document.dispatchEvent(new CustomEvent('deselect-block'));
    if (state.ghostBlock) state.ghostBlock.visible = false;

    document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
    const btn = document.getElementById(`btn-${mode}`);
    if (btn) btn.classList.add('active');

    if (state.isMobile) {
        state.controls.enabled = (mode === 'camera');
    }
}

export function setCategory(category, btnEl) {
    state.currentCategory = category;
    state.currentBlockData = BLOCK_DATA[category][0];
    createGhostBlock();
    renderPalette();
    updateCurrentBlockUI();

    document.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
}
