import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from './geometry.js';
import { landscape } from './terrain.js';

test('every background cliff leaves the whole road and a strip of water clear', () => {
    const scene = new T.Group();
    const surfaces = { cliffs: new T.MeshStandardMaterial(), grass: new T.MeshStandardMaterial() };
    landscape(scene, surfaces);
    const cliffs = [];
    scene.traverse(part => { if (Array.isArray(part.material)) cliffs.push(part); });
    assert.equal(cliffs.length, 35);
    for (const cliff of cliffs) {
        const bounds = new T.Box3().setFromObject(cliff);
        const gap = bounds.min.x > 0 ? bounds.min.x - 5.42 : -5.42 - bounds.max.x;
        assert.ok(gap >= 1.4, `Cliff at ${cliff.position.x}, ${cliff.position.z} intrudes into the road or shore`);
    }
});
