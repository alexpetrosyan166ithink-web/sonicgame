import * as T from '../reef-rover/vendor/three.module.min.js';
export { T };

const shapes = new Map();
const paints = new Map();
function cached(key, make) {
    if (!shapes.has(key)) shapes.set(key, make());
    return shapes.get(key);
}

export function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    if (parent) parent.add(g);
    return g;
}

export function mesh(parent, geometry, color, x, y, z) {
    if (!color.isMaterial && !paints.has(color)) {
        paints.set(color, new T.MeshStandardMaterial({ color, roughness: .62, metalness: .03 }));
    }
    const obj = new T.Mesh(geometry, color.isMaterial ? color : paints.get(color));
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
}

export function ball(g, c, x, y, z, rx, ry = rx, rz = rx, n = 16) {
    const obj = mesh(g, cached('ball' + n, () => new T.SphereGeometry(1, n, Math.ceil(n * .7))), c, x, y, z);
    obj.scale.set(rx, ry, rz);
    return obj;
}

export function box(g, c, x, y, z, w, h, d) {
    const obj = mesh(g, cached('box', () => new T.BoxGeometry()), c, x, y, z);
    obj.scale.set(w, h, d);
    return obj;
}

export function tube(g, c, x, y, z, top, base, height, n = 12) {
    const ratio = top / base;
    const geo = cached('tube' + n + '/' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, n));
    const obj = mesh(g, geo, c, x, y, z);
    obj.scale.set(base, height, base);
    return obj;
}

export function hoop(g, c, x, y, z, radius, width, n = 32) {
    const ratio = width / radius;
    const geo = cached('hoop' + n + '/' + ratio, () => new T.TorusGeometry(1, ratio, 10, n));
    const obj = mesh(g, geo, c, x, y, z);
    obj.scale.setScalar(radius);
    return obj;
}

export function stroke(g, c, points, radius) {
    const path = new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)));
    return mesh(g, new T.TubeGeometry(path, 16, radius, 8, false), c, 0, 0, 0);
}

// Bake static scenery into one indexed mesh, keeping smooth normals and per-part colours.
const scenery = new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, side: T.DoubleSide });
export function batch(parent, source) {
    source.updateMatrixWorld(true);
    const positions = [], normals = [], colors = [], indices = [];
    const vec = new T.Vector3();
    const normalMatrix = new T.Matrix3();
    source.traverse(part => {
        if (!part.isMesh) return;
        const { attributes, index } = part.geometry;
        const offset = positions.length / 3;
        const { r, g, b } = part.material.color;
        normalMatrix.getNormalMatrix(part.matrixWorld);
        for (let i = 0; i < attributes.position.count; i++) {
            vec.fromBufferAttribute(attributes.position, i).applyMatrix4(part.matrixWorld);
            positions.push(vec.x, vec.y, vec.z);
            vec.fromBufferAttribute(attributes.normal, i).applyNormalMatrix(normalMatrix);
            normals.push(vec.x, vec.y, vec.z);
            colors.push(r, g, b);
        }
        for (let i = 0; i < index.count; i++) indices.push(offset + index.getX(i));
    });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    return mesh(parent, geometry, scenery, 0, 0, 0);
}

let shade;
export function shadow(parent, x, z, width, depth) {
    if (!shade) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 64;
        const ctx = canvas.getContext('2d');
        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, 'rgba(13,26,68,.6)');
        gradient.addColorStop(.58, 'rgba(13,33,65,.39)');
        gradient.addColorStop(1, 'rgba(5,40,77,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);
        shade = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false });
    }
    const obj = mesh(parent, cached('plane', () => new T.PlaneGeometry()), shade, x, .022, z);
    obj.rotation.x = -Math.PI / 2;
    obj.scale.set(width, depth, 1);
    return obj;
}

export const gold = new T.MeshStandardMaterial({
    color: 0xffc13d, roughness: .2, metalness: .84, emissive: 0x311900, envMapIntensity: 1.4
});
export function ring(g, size = .4) {
    const model = group(g);
    hoop(model, gold, 0, 0, 0, size, .225 * size, 40);
    hoop(model, 0xffec62, 0, 0, size * .155, size * 1.08, size * .054, 40);
    return model;
}
