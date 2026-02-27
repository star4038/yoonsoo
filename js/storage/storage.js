// js/storage/storage.js
// 저장/불러오기 모듈

import state, { BLOCK_SIZE } from '../state/gameState.js';
import { createBlockMesh } from '../blocks/blockMesh.js';
import { showToast, updateInfoPanel } from '../ui/ui.js';

const AUTOSAVE_KEY = 'yoonsoo-blocks-autosave';
const SAVE_VERSION = 1;

/**
 * 공통 블록 복원 함수
 * saveScene의 파일 불러오기와 autoLoad에서 공통으로 사용
 */
function restoreBlocks(blocksData) {
    // 기존 블록 정리
    state.placedBlocks.forEach(b => {
        state.scene.remove(b.mesh);
        if (Array.isArray(b.mesh.material)) {
            b.mesh.material.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
        }
        b.mesh.geometry.dispose();
    });
    state.placedBlocks = [];
    state.undoStack = [];
    state.learnedWords.clear();
    state.selectedBlock = null;

    blocksData.forEach(saved => {
        if (!saved.data || !saved.gridPos) return;
        const mesh = createBlockMesh(saved.data);
        mesh.position.set(
            saved.gridPos.x,
            saved.gridPos.y + BLOCK_SIZE / 2,
            saved.gridPos.z
        );
        mesh.rotation.y = saved.rotationY || 0;
        state.scene.add(mesh);
        state.placedBlocks.push({
            mesh, data: saved.data,
            gridPos: saved.gridPos, rotationY: saved.rotationY || 0
        });
        state.learnedWords.add(saved.data.word);
    });
}

/**
 * 현재 씬의 블록 배치를 JSON 파일로 저장(다운로드)
 */
export function saveScene() {
    const saveData = {
        version: SAVE_VERSION,
        blocks: state.placedBlocks.map(b => ({
            data: b.data, gridPos: b.gridPos, rotationY: b.rotationY
        })),
        learnedWords: [...state.learnedWords]
    };
    const json = JSON.stringify(saveData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const dateStr = new Date().toISOString().slice(0, 10);
    a.download = `윤수의블록_${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('저장 완료!');
}

/**
 * JSON 파일에서 블록 배치를 불러와 씬에 복원
 */
export function loadScene() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const raw = JSON.parse(ev.target.result);
                // 새 형식 (version 포함) vs 구 형식 (배열) 호환
                const blocks = Array.isArray(raw) ? raw : (raw.blocks || []);
                if (!Array.isArray(blocks)) throw new Error('Invalid format');

                restoreBlocks(blocks);
                if (raw.learnedWords && Array.isArray(raw.learnedWords)) {
                    raw.learnedWords.forEach(w => state.learnedWords.add(w));
                }
                updateInfoPanel();
                showToast(`불러오기 완료! 블록 ${blocks.length}개`);
            } catch (err) {
                showToast('파일을 읽을 수 없어요');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

/**
 * 블록 배치/삭제/이동 시 자동으로 localStorage에 저장
 */
export function autoSave() {
    const saveData = {
        version: SAVE_VERSION,
        blocks: state.placedBlocks.map(b => ({
            data: b.data, gridPos: b.gridPos, rotationY: b.rotationY
        })),
        learnedWords: [...state.learnedWords]
    };
    try {
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(saveData));
    } catch (e) {
        // localStorage full or unavailable
    }
}

/**
 * 페이지 로드 시 localStorage에서 자동 복원
 */
export function autoLoad() {
    try {
        const raw = localStorage.getItem(AUTOSAVE_KEY);
        if (!raw) return false;
        const saveData = JSON.parse(raw);
        if (!saveData || saveData.version !== SAVE_VERSION || !Array.isArray(saveData.blocks)) return false;

        restoreBlocks(saveData.blocks);
        if (Array.isArray(saveData.learnedWords)) {
            saveData.learnedWords.forEach(w => state.learnedWords.add(w));
        }
        updateInfoPanel();
        return true;
    } catch (e) {
        return false;
    }
}
