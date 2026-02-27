// ==========================================
// EVENT HANDLING
// ==========================================
import * as THREE from 'three';
import state, { BLOCK_SIZE, GRID_SIZE, TAP_THRESHOLD, TAP_TIME_LIMIT } from '../state/gameState.js';
import { createBlockMesh, createGhostBlock } from '../blocks/blockMesh.js';
import { animateScale, animatePosition } from '../animation/animation.js';
import { showToast, updateInfoPanel } from '../ui/ui.js';

// ==========================================
// SELECTION
// ==========================================
function selectBlock(blockEntry) {
    deselectBlock();
    state.selectedBlock = blockEntry;
    if (Array.isArray(blockEntry.mesh.material)) {
        blockEntry.mesh.material.forEach(m => { if (m.emissive) m.emissive.set(0x003366); });
    }
}

export function deselectBlock() {
    if (state.selectedBlock) {
        if (Array.isArray(state.selectedBlock.mesh.material)) {
            state.selectedBlock.mesh.material.forEach(m => { if (m.emissive) m.emissive.set(0x000000); });
        }
    }
    state.selectedBlock = null;
}

// ==========================================
// INTERSECTION
// ==========================================
function getIntersection(clientX, clientY) {
    const rect = state.renderer.domElement.getBoundingClientRect();
    state.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    state.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    state.raycaster.setFromCamera(state.mouse, state.camera);

    const blockMeshes = state.placedBlocks.map(b => b.mesh);
    const blockHits = state.raycaster.intersectObjects(blockMeshes);
    const groundHits = state.raycaster.intersectObject(state.groundPlane);
    return { blockHits, groundHits };
}

function getPlacementPosition(hits) {
    const { blockHits, groundHits } = hits;

    if (blockHits.length > 0) {
        const hit = blockHits[0];
        const normal = hit.face.normal.clone();
        normal.applyQuaternion(hit.object.quaternion);
        const blockEntry = state.placedBlocks.find(b => b.mesh === hit.object);
        if (!blockEntry) return null;

        const newX = blockEntry.gridPos.x + Math.round(normal.x);
        const newY = blockEntry.gridPos.y + Math.round(normal.y);
        const newZ = blockEntry.gridPos.z + Math.round(normal.z);

        if (newY < 0) return null;
        const half = GRID_SIZE / 2;
        if (Math.abs(newX) > half || Math.abs(newZ) > half) return null;
        return { x: newX, y: newY, z: newZ };
    }

    if (groundHits.length > 0) {
        const point = groundHits[0].point;
        const gx = Math.round(point.x);
        const gz = Math.round(point.z);
        const half = GRID_SIZE / 2;
        if (Math.abs(gx) > half || Math.abs(gz) > half) return null;

        let maxY = 0;
        for (const b of state.placedBlocks) {
            if (b.gridPos.x === gx && b.gridPos.z === gz) {
                maxY = Math.max(maxY, b.gridPos.y + 1);
            }
        }
        return { x: gx, y: maxY, z: gz };
    }
    return null;
}

// ==========================================
// BLOCK PLACEMENT / REMOVAL
// ==========================================
function placeBlock(gridX, gridZ, heightY) {
    const data = { ...state.currentBlockData };

    const existing = state.placedBlocks.find(b =>
        b.gridPos.x === gridX && b.gridPos.y === heightY && b.gridPos.z === gridZ
    );
    if (existing) return;

    const mesh = createBlockMesh(data);
    mesh.position.set(gridX, heightY + BLOCK_SIZE / 2, gridZ);
    mesh.rotation.y = state.blockRotationY;
    state.scene.add(mesh);

    const entry = {
        mesh, data,
        gridPos: { x: gridX, y: heightY, z: gridZ },
        rotationY: state.blockRotationY
    };
    state.placedBlocks.push(entry);
    state.undoStack.push({ type: 'place', entry });
    if (state.undoStack.length > 50) state.undoStack.shift();

    state.learnedWords.add(data.word);

    mesh.scale.set(0, 0, 0);
    animateScale(mesh, { x: 1, y: 1, z: 1 }, 300);

    showToast(`${data.emoji} ${data.word}!`);
    updateInfoPanel();
    if (window.autoSave) window.autoSave();
}

function removeBlock(blockEntry) {
    if (blockEntry._removing) return;
    blockEntry._removing = true;
    animateScale(blockEntry.mesh, { x: 0, y: 0, z: 0 }, 200, () => {
        state.scene.remove(blockEntry.mesh);
        if (Array.isArray(blockEntry.mesh.material)) {
            blockEntry.mesh.material.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
        }
        blockEntry.mesh.geometry.dispose();
        state.placedBlocks = state.placedBlocks.filter(b => b !== blockEntry);
        updateInfoPanel();
        if (window.autoSave) window.autoSave();
    });
}

function removeBlockImmediate(blockEntry) {
    state.scene.remove(blockEntry.mesh);
    if (Array.isArray(blockEntry.mesh.material)) {
        blockEntry.mesh.material.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
    }
    blockEntry.mesh.geometry.dispose();
    state.placedBlocks = state.placedBlocks.filter(b => b !== blockEntry);
}

// ==========================================
// INTERACTION HANDLER
// ==========================================
function handleInteraction(clientX, clientY) {
    if (state.currentMode === 'camera') return;

    const hits = getIntersection(clientX, clientY);

    if (state.currentMode === 'place') {
        const pos = getPlacementPosition(hits);
        if (pos) {
            placeBlock(pos.x, pos.z, pos.y);
        }
    } else if (state.currentMode === 'delete') {
        if (hits.blockHits.length > 0) {
            const hitMesh = hits.blockHits[0].object;
            const entry = state.placedBlocks.find(b => b.mesh === hitMesh);
            if (entry) {
                state.undoStack.push({
                    type: 'delete',
                    data: {...entry.data},
                    gridPos: {...entry.gridPos},
                    rotationY: entry.rotationY
                });
                if (state.undoStack.length > 50) state.undoStack.shift();
                removeBlock(entry);
            }
        }
    } else if (state.currentMode === 'move') {
        if (hits.blockHits.length > 0) {
            const hitMesh = hits.blockHits[0].object;
            const entry = state.placedBlocks.find(b => b.mesh === hitMesh);
            if (entry) {
                if (state.selectedBlock === entry) {
                    deselectBlock();
                } else {
                    selectBlock(entry);
                    showToast(`${entry.data.emoji} 선택됨 - 빈 곳을 탭하면 이동`);
                }
            }
        } else if (state.selectedBlock) {
            const pos = getPlacementPosition(hits);
            if (pos) {
                const occupied = state.placedBlocks.find(b =>
                    b !== state.selectedBlock &&
                    b.gridPos.x === pos.x && b.gridPos.y === pos.y && b.gridPos.z === pos.z
                );
                if (!occupied) {
                    const prevPos = {...state.selectedBlock.gridPos};
                    state.undoStack.push({ type: 'move', entry: state.selectedBlock, prevPos });
                    if (state.undoStack.length > 50) state.undoStack.shift();
                    state.selectedBlock.gridPos = { x: pos.x, y: pos.y, z: pos.z };
                    animatePosition(state.selectedBlock.mesh, {
                        x: pos.x, y: pos.y + BLOCK_SIZE / 2, z: pos.z
                    }, 200);
                    showToast(`${state.selectedBlock.data.emoji} 이동 완료!`);
                    if (window.autoSave) window.autoSave();
                }
            }
            deselectBlock();
        }
    }
}

// ==========================================
// MOUSE EVENTS
// ==========================================
function onMouseMove(event) {
    if (state.currentMode !== 'place') {
        state.ghostBlock.visible = false;
        const hits = getIntersection(event.clientX, event.clientY);
        state.placedBlocks.forEach(b => {
            if (b !== state.selectedBlock && Array.isArray(b.mesh.material)) {
                b.mesh.material.forEach(m => m.emissive && m.emissive.set(0x000000));
            }
        });
        if (hits.blockHits.length > 0 && (state.currentMode === 'delete' || state.currentMode === 'move')) {
            const hitMesh = hits.blockHits[0].object;
            if (Array.isArray(hitMesh.material)) {
                hitMesh.material.forEach(m => {
                    if (m.emissive) m.emissive.set(state.currentMode === 'delete' ? 0x440000 : 0x002244);
                });
            }
        }
        return;
    }

    const hits = getIntersection(event.clientX, event.clientY);
    const pos = getPlacementPosition(hits);
    if (pos) {
        state.ghostBlock.visible = true;
        state.ghostBlock.position.set(pos.x, pos.y + BLOCK_SIZE / 2, pos.z);
        state.ghostBlock.rotation.y = state.blockRotationY;
    } else {
        state.ghostBlock.visible = false;
    }
}

function onClickOrTap(event) {
    if (event.target.closest('#top-bar') || event.target.closest('#bottom-toolbar') ||
        event.target.closest('#block-palette') || event.target.closest('#palette-overlay') ||
        event.target.closest('#current-block') || event.target.closest('#info-badge') ||
        event.target.closest('#desktop-help')) return;

    handleInteraction(event.clientX, event.clientY);
}

// ==========================================
// TOUCH EVENTS
// ==========================================
function onTouchStart(event) {
    if (event.touches.length >= 2) {
        state.controls.enabled = true;
        return;
    }

    const touch = event.touches[0];
    state.touchStartPos = { x: touch.clientX, y: touch.clientY };
    state.touchStartTime = performance.now();
    state.isTouching = true;

    if (state.currentMode === 'camera') {
        state.controls.enabled = true;
        return;
    }

    state.controls.enabled = false;
}

function onTouchMove(event) {
    if (event.touches.length >= 2) {
        state.controls.enabled = true;
        return;
    }

    if (!state.isTouching) return;
    const touch = event.touches[0];
    const dx = touch.clientX - state.touchStartPos.x;
    const dy = touch.clientY - state.touchStartPos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > TAP_THRESHOLD && state.currentMode !== 'camera') {
        state.controls.enabled = true;
    }
}

function onTouchEnd(event) {
    if (!state.isTouching) return;
    state.isTouching = false;

    const elapsed = performance.now() - state.touchStartTime;

    if (event.changedTouches.length > 0) {
        const touch = event.changedTouches[0];
        const dx = touch.clientX - state.touchStartPos.x;
        const dy = touch.clientY - state.touchStartPos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < TAP_THRESHOLD && elapsed < TAP_TIME_LIMIT) {
            const el = document.elementFromPoint(touch.clientX, touch.clientY);
            if (el && (el.closest('#top-bar') || el.closest('#bottom-toolbar') ||
                el.closest('#block-palette') || el.closest('#palette-overlay') ||
                el.closest('#current-block') || el.closest('#info-badge'))) {
                return;
            }

            handleInteraction(touch.clientX, touch.clientY);
        }
    }

    if (state.currentMode !== 'camera') {
        state.controls.enabled = false;
    }
}

function onResize() {
    state.camera.aspect = window.innerWidth / window.innerHeight;
    state.camera.updateProjectionMatrix();
    state.renderer.setSize(window.innerWidth, window.innerHeight);
}

function onKeyDown(event) {
    switch (event.key) {
        case 'q': case 'Q':
            state.blockRotationY -= Math.PI / 2;
            if (state.ghostBlock) state.ghostBlock.rotation.y = state.blockRotationY;
            break;
        case 'e': case 'E':
            state.blockRotationY += Math.PI / 2;
            if (state.ghostBlock) state.ghostBlock.rotation.y = state.blockRotationY;
            break;
        case 'w': case 'W':
            if (state.selectedBlock) moveSelectedY(1);
            break;
        case 's': case 'S':
            if (state.selectedBlock) moveSelectedY(-1);
            break;
        case 'Delete': case 'Backspace':
            if (state.selectedBlock) {
                state.undoStack.push({
                    type: 'delete',
                    data: {...state.selectedBlock.data},
                    gridPos: {...state.selectedBlock.gridPos},
                    rotationY: state.selectedBlock.rotationY
                });
                if (state.undoStack.length > 50) state.undoStack.shift();
                removeBlock(state.selectedBlock);
                state.selectedBlock = null;
            }
            break;
        case 'z': case 'Z':
            if (event.ctrlKey || event.metaKey) { event.preventDefault(); undoLast(); }
            else undoLast();
            break;
        case '1': window.setMode('place'); break;
        case '2': window.setMode('move'); break;
        case '3': window.setMode('delete'); break;
        case '4': window.setMode('camera'); break;
        case 'Escape': deselectBlock(); break;
    }
}

// ==========================================
// GLOBAL ACTIONS
// ==========================================
export function rotateSelected() {
    if (state.selectedBlock) {
        const prevRotation = state.selectedBlock.rotationY || 0;
        state.selectedBlock.rotationY = prevRotation + Math.PI / 2;
        state.selectedBlock.mesh.rotation.y = state.selectedBlock.rotationY;
        state.undoStack.push({ type: 'rotate', entry: state.selectedBlock, prevRotation });
        if (state.undoStack.length > 50) state.undoStack.shift();
    } else {
        state.blockRotationY += Math.PI / 2;
        if (state.ghostBlock) state.ghostBlock.rotation.y = state.blockRotationY;
    }
}

export function moveSelectedY(dir) {
    if (!state.selectedBlock) return;
    const newY = state.selectedBlock.gridPos.y + dir;
    if (newY < 0) return;
    const occupied = state.placedBlocks.find(b =>
        b !== state.selectedBlock &&
        b.gridPos.x === state.selectedBlock.gridPos.x &&
        b.gridPos.y === newY &&
        b.gridPos.z === state.selectedBlock.gridPos.z
    );
    if (occupied) return;
    state.selectedBlock.gridPos.y = newY;
    animatePosition(state.selectedBlock.mesh, {
        x: state.selectedBlock.gridPos.x,
        y: newY + BLOCK_SIZE / 2,
        z: state.selectedBlock.gridPos.z
    }, 150);
}

export function undoLast() {
    if (state.undoStack.length === 0) return;
    const action = state.undoStack.pop();

    if (action.type === 'place') {
        // 배치 취소 = 블록 제거 (undo 기록 없이)
        removeBlockImmediate(action.entry);
        // learnedWords 복원: 같은 단어의 다른 블록이 없으면 제거
        const wordStillExists = state.placedBlocks.some(b => b.data.word === action.entry.data.word);
        if (!wordStillExists) state.learnedWords.delete(action.entry.data.word);
        showToast('↩️ 취소!');
    } else if (action.type === 'delete') {
        // 삭제 취소 = 블록 복원
        const mesh = createBlockMesh(action.data);
        mesh.position.set(action.gridPos.x, action.gridPos.y + BLOCK_SIZE / 2, action.gridPos.z);
        mesh.rotation.y = action.rotationY || 0;
        state.scene.add(mesh);
        const entry = { mesh, data: action.data, gridPos: {...action.gridPos}, rotationY: action.rotationY || 0 };
        state.placedBlocks.push(entry);
        state.learnedWords.add(action.data.word);
        animateScale(mesh, {x:1,y:1,z:1}, 300);
        mesh.scale.set(0,0,0);
        showToast('↩️ 복원!');
    } else if (action.type === 'move') {
        // 이동 취소 = 원래 위치로
        action.entry.gridPos = {...action.prevPos};
        animatePosition(action.entry.mesh, {
            x: action.prevPos.x, y: action.prevPos.y + BLOCK_SIZE / 2, z: action.prevPos.z
        }, 200);
        showToast('↩️ 이동 취소!');
    } else if (action.type === 'rotate') {
        action.entry.rotationY = action.prevRotation;
        action.entry.mesh.rotation.y = action.prevRotation;
        showToast('↩️ 회전 취소!');
    }
    updateInfoPanel();
    if (window.autoSave) window.autoSave();
}

export function clearAll() {
    if (state.placedBlocks.length === 0) return;
    if (!confirm('모든 블록을 지울까요?')) return;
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
    updateInfoPanel();
    showToast('새로 시작!');
    if (window.autoSave) window.autoSave();
}

// ==========================================
// SETUP
// ==========================================
export function setupEvents() {
    const canvas = state.renderer.domElement;

    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('click', onClickOrTap);
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);

    // Listen for deselect events from UI module
    document.addEventListener('deselect-block', () => deselectBlock());
}

