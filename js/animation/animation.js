// ==========================================
// ANIMATION HELPERS
// ==========================================

export function animateScale(mesh, target, duration, onComplete) {
    const start = { x: mesh.scale.x, y: mesh.scale.y, z: mesh.scale.z };
    const t0 = performance.now();
    function update() {
        const t = Math.min((performance.now() - t0) / duration, 1);
        const e = 1 - Math.pow(1 - t, 3);
        mesh.scale.x = start.x + (target.x - start.x) * e;
        mesh.scale.y = start.y + (target.y - start.y) * e;
        mesh.scale.z = start.z + (target.z - start.z) * e;
        if (t < 1) requestAnimationFrame(update);
        else if (onComplete) onComplete();
    }
    update();
}

export function animatePosition(mesh, target, duration) {
    const start = { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z };
    const t0 = performance.now();
    function update() {
        const t = Math.min((performance.now() - t0) / duration, 1);
        const e = 1 - Math.pow(1 - t, 3);
        mesh.position.x = start.x + (target.x - start.x) * e;
        mesh.position.y = start.y + (target.y - start.y) * e;
        mesh.position.z = start.z + (target.z - start.z) * e;
        if (t < 1) requestAnimationFrame(update);
    }
    update();
}
