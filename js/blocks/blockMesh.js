import * as THREE from 'three';
import { createBlockTexture } from './blockTexture.js';
import state, { BLOCK_SIZE } from '../state/gameState.js';

/**
 * createBlockMesh - BoxGeometry + 6면 material로 블록 메쉬 생성
 * @param {Object} data - { color: string, emoji: string, word: string }
 * @param {boolean} [isGhost=false] - 고스트 블록 여부
 * @returns {THREE.Mesh}
 */
export function createBlockMesh(data, isGhost = false) {
    const geo = new THREE.BoxGeometry(BLOCK_SIZE * 0.95, BLOCK_SIZE * 0.95, BLOCK_SIZE * 0.95);
    let mats;

    if (isGhost) {
        const m = new THREE.MeshStandardMaterial({
            color: new THREE.Color(data.color),
            transparent: true, opacity: 0.4, roughness: 0.5,
        });
        mats = [m, m, m, m, m, m];
    } else {
        const faces = ['side', 'side', 'top', 'bottom', 'front', 'back'];
        mats = faces.map(f =>
            new THREE.MeshStandardMaterial({
                map: createBlockTexture(data, f),
                roughness: 0.6, metalness: 0.05
            })
        );
    }

    const mesh = new THREE.Mesh(geo, mats);
    mesh.castShadow = !isGhost;
    mesh.receiveShadow = !isGhost;
    return mesh;
}

/**
 * createGhostBlock - 현재 블록 데이터로 고스트 블록을 생성하고 state.ghostBlock 업데이트
 */
export function createGhostBlock() {
    if (state.ghostBlock) {
        state.scene.remove(state.ghostBlock);
        // dispose old ghost
        if (Array.isArray(state.ghostBlock.material)) {
            state.ghostBlock.material.forEach(m => m.dispose());
        } else {
            state.ghostBlock.material.dispose();
        }
        state.ghostBlock.geometry.dispose();
    }
    state.ghostBlock = createBlockMesh(state.currentBlockData, true);
    state.ghostBlock.visible = false;
    state.scene.add(state.ghostBlock);
}
