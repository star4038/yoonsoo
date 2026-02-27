// ==========================================
// GAME STATE
// ==========================================
import BLOCK_DATA from '../data/blockData.js';

// 상수 (named export)
export const BLOCK_SIZE = 1;
export const GRID_SIZE = 20;
export const TAP_THRESHOLD = 15;     // px movement to distinguish tap vs drag
export const TAP_TIME_LIMIT = 300;   // ms

// 전역 상태 객체
const state = {
    // Three.js core
    scene: null,
    camera: null,
    renderer: null,
    controls: null,

    // Raycaster
    raycaster: null,
    mouse: null,

    // Ground
    groundPlane: null,
    gridHelper: null,

    // Blocks
    placedBlocks: [],
    ghostBlock: null,
    selectedBlock: null,

    // Mode & category
    currentMode: 'place',           // 'place', 'move', 'delete', 'camera'
    currentCategory: 'animals',
    currentBlockData: BLOCK_DATA.animals[0],
    blockRotationY: 0,

    // Learning
    learnedWords: new Set(),

    // Undo
    undoStack: [],

    // UI
    paletteOpen: false,

    // Touch state
    isTouching: false,
    touchStartPos: { x: 0, y: 0 },
    touchStartTime: 0,

    // Device detection
    isMobile: /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth < 769,
};

export default state;
