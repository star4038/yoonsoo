// js/main.js
// 메인 진입점 - 게임 초기화 오케스트레이터

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import BLOCK_DATA from './data/blockData.js';
import state, { BLOCK_SIZE, GRID_SIZE } from './state/gameState.js';
import { setupLights, setupGround, setupGrid } from './scene/sceneSetup.js';
import { createGhostBlock } from './blocks/blockMesh.js';
import { setupEvents, rotateSelected, moveSelectedY, undoLast, clearAll } from './events/eventHandler.js';
import { renderPalette, updateCurrentBlockUI, togglePalette, setMode, setCategory, showToast } from './ui/ui.js';
import { saveScene, loadScene, autoSave, autoLoad } from './storage/storage.js';

/**
 * 게임 초기화 - 씬, 카메라, 렌더러, 컨트롤 생성 및 각 모듈 셋업
 */
function init() {
    // Scene
    state.scene = new THREE.Scene();
    state.scene.background = new THREE.Color(0x87CEEB);
    state.scene.fog = new THREE.Fog(0x87CEEB, 30, 80);

    // Camera
    state.camera = new THREE.PerspectiveCamera(
        50,
        window.innerWidth / window.innerHeight,
        0.1,
        200
    );
    state.camera.position.set(8, 8, 8);
    state.camera.lookAt(0, 0, 0);

    // Renderer
    state.renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance'
    });
    state.renderer.setSize(window.innerWidth, window.innerHeight);
    state.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    state.renderer.shadowMap.enabled = true;
    state.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    state.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    state.renderer.toneMappingExposure = 1.2;
    document.getElementById('canvas-container').appendChild(state.renderer.domElement);

    // OrbitControls
    state.controls = new OrbitControls(state.camera, state.renderer.domElement);
    state.controls.enableDamping = true;
    state.controls.dampingFactor = 0.08;
    state.controls.maxPolarAngle = Math.PI / 2.1;
    state.controls.minDistance = 3;
    state.controls.maxDistance = 40;
    state.controls.target.set(0, 0, 0);

    // 모바일/데스크탑별 컨트롤 설정
    if (state.isMobile) {
        state.controls.enabled = (state.currentMode === 'camera');
        state.controls.touches = {
            ONE: THREE.TOUCH.ROTATE,
            TWO: THREE.TOUCH.DOLLY_PAN
        };
    } else {
        // Desktop: right-click rotate, scroll zoom
        state.controls.mouseButtons = {
            LEFT: null,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.ROTATE
        };
    }

    // Raycaster
    state.raycaster = new THREE.Raycaster();
    state.mouse = new THREE.Vector2();

    // 각 모듈 초기화
    setupLights(state.scene, state.isMobile);
    state.groundPlane = setupGround(state.scene, GRID_SIZE);
    state.gridHelper = setupGrid(state.scene, GRID_SIZE);
    createGhostBlock();
    renderPalette();
    setupEvents();
    updateCurrentBlockUI();

    // 애니메이션 루프 시작
    animate();

    // 자동 저장 불러오기
    const loaded = autoLoad();
    if (loaded) showToast('이전 작업을 불러왔어요!');
}

/**
 * 애니메이션 루프 - 매 프레임 렌더링
 */
function animate() {
    requestAnimationFrame(animate);
    state.controls.update();
    state.renderer.render(state.scene, state.camera);
}

// ==========================================
// window 바인딩 (HTML onclick에서 호출)
// ==========================================
window.togglePalette = togglePalette;
window.setMode = setMode;
window.setCategory = setCategory;
window.rotateSelected = rotateSelected;
window.moveSelectedY = moveSelectedY;
window.undoLast = undoLast;
window.clearAll = clearAll;
window.saveScene = saveScene;
window.loadScene = loadScene;
window.autoSave = autoSave;

// 게임 시작
init();
