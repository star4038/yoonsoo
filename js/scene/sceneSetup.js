import * as THREE from 'three';

/**
 * setupLights - AmbientLight, DirectionalLight(shadow 포함), HemisphereLight 추가
 * @param {THREE.Scene} scene
 * @param {boolean} isMobile
 */
export function setupLights(scene, isMobile) {
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(8, 15, 8);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = isMobile ? 1024 : 2048;
    dirLight.shadow.mapSize.height = isMobile ? 1024 : 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    const s = 15;
    dirLight.shadow.camera.left = -s;
    dirLight.shadow.camera.right = s;
    dirLight.shadow.camera.top = s;
    dirLight.shadow.camera.bottom = -s;
    dirLight.shadow.bias = -0.001;
    scene.add(dirLight);

    scene.add(new THREE.HemisphereLight(0x87CEEB, 0x98D898, 0.4));
}

/**
 * setupGround - 잔디 패턴 CanvasTexture를 입힌 PlaneGeometry 생성
 * @param {THREE.Scene} scene
 * @param {number} gridSize
 * @returns {THREE.Mesh} groundPlane
 */
export function setupGround(scene, gridSize) {
    const groundGeo = new THREE.PlaneGeometry(gridSize, gridSize);
    const groundCanvas = document.createElement('canvas');
    groundCanvas.width = 512;
    groundCanvas.height = 512;
    const gCtx = groundCanvas.getContext('2d');

    gCtx.fillStyle = '#7ec850';
    gCtx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 2000; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        gCtx.fillStyle = `hsl(${100 + Math.random() * 30}, ${50 + Math.random() * 30}%, ${40 + Math.random() * 25}%)`;
        gCtx.fillRect(x, y, 2, 2);
    }

    const groundTex = new THREE.CanvasTexture(groundCanvas);
    const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.9 });
    const groundPlane = new THREE.Mesh(groundGeo, groundMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.receiveShadow = true;
    groundPlane.name = 'ground';
    scene.add(groundPlane);

    return groundPlane;
}

/**
 * setupGrid - GridHelper 생성
 * @param {THREE.Scene} scene
 * @param {number} gridSize
 * @returns {THREE.GridHelper} gridHelper
 */
export function setupGrid(scene, gridSize) {
    const gridHelper = new THREE.GridHelper(gridSize, gridSize, 0x000000, 0x444444);
    gridHelper.position.y = 0.01;
    if (Array.isArray(gridHelper.material)) {
        gridHelper.material.forEach(m => {
            m.opacity = 0.15;
            m.transparent = true;
        });
    } else {
        gridHelper.material.opacity = 0.15;
        gridHelper.material.transparent = true;
    }
    scene.add(gridHelper);

    return gridHelper;
}
