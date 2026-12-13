import { T, group, mesh, ball, box, batch } from './geometry.js';
import { palm, foliage, grasses } from './terrain.js?v=20261213d';
import { routeFrame } from './route.js?v=20261213d';

const gold = new T.MeshStandardMaterial({ color: 0xeec45a, roughness: .5, metalness: .35 });
const chalk = new T.MeshStandardMaterial({ color: 0xfff7bf, roughness: .9 });
let grassTemplate;
function ribbon(route, start, end, left, right, lift = 0, dashed = false) {
    const xyz = [], uv = [], indices = [];
    const count = Math.ceil((end - start) / .6);
    for (let i = 0; i <= count; i++) {
        const d = start + (end - start) * i / count;
        const f = routeFrame(d, route);
        for (const x of [left, right]) {
            xyz.push(x, f.y + lift * Math.cos(f.angle), -f.forward + lift * Math.sin(f.angle));
            uv.push((x - left) / (right - left), d / 24);
        }
        if (i < count && (!dashed || Math.floor(d / 1.5) % 2 === 0)) {
            const n = i * 2;
            indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
}
function wall(route, start, end, side) {
    const xyz = [], uv = [], indices = [];
    const count = Math.ceil((end - start) / .6);
    for (let i = 0; i <= count; i++) {
        const d = start + (end - start) * i / count;
        const f = routeFrame(d, route);
        const bottomY = f.loop ? f.y - .45 * Math.cos(f.angle) : -2.5;
        const bottomZ = -f.forward - (f.loop ? .45 * Math.sin(f.angle) : 0);
        xyz.push(side * 5.42, f.y, -f.forward, side * 5.42, bottomY, bottomZ);
        uv.push(d / 24, (f.y - bottomY) / 2.5, d / 24, 0);
        if (i < count) {
            const n = i * 2;
            if (side > 0) indices.push(n,n+1,n+2,n+1,n+3,n+2);
            else indices.push(n,n+2,n+1,n+1,n+2,n+3);
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
}
function bendGrass(route, middle) {
    if (!grassTemplate) grassTemplate = grasses(group(), false);
    const geo = grassTemplate.geometry.clone();
    const p = geo.attributes.position, n = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) {
        const f = routeFrame(middle - p.getZ(i), route);
        const c = Math.cos(f.angle), s = Math.sin(f.angle), y = p.getY(i) + .006;
        p.setXYZ(i, p.getX(i), f.y + y*c, -f.forward + y*s);
        const ny = n.getY(i), nz = n.getZ(i);
        n.setXYZ(i, n.getX(i), ny*c-nz*s, ny*s+nz*c);
    }
    geo.computeBoundingSphere();
    return new T.Mesh(geo,grassTemplate.material);
}

export function createRouteTrack(parent, surfaces, route) {
    const root = group(parent);
    root.name = 'curved-track';
    const rock = surfaces.cliffs.clone();
    rock.side = T.DoubleSide;
    for (let start = -48; start < route.length + 48; start += 24) {
        const end = start + 24, tile = group(root);
        mesh(tile, ribbon(route,start,end,-5.42,5.42), surfaces.road, 0,0,0).receiveShadow = true;
        for (const side of [-1,1]) {
            mesh(tile, wall(route,start,end,side), rock, 0,0,0).receiveShadow = true;
            mesh(tile, ribbon(route,start,end,side*4.03-.085,side*4.03+.085,.035), gold, 0,0,0);
            mesh(tile, ribbon(route,start,end,side*1.275-.032,side*1.275+.032,.025,true), chalk, 0,0,0);
        }
        const looping = route.loops.some(l => l.start < end+3 && l.end > start-3);
        if (looping) {
            mesh(tile,ribbon(route,start,end,-5.42,5.42,-.45),rock,0,0,0);
        } else {
            const grass = bendGrass(route,start+12);
            grass.receiveShadow = true;
            tile.add(grass);
        }
        const plants = group();
        for (let d = start + 2; d < end; d += 4) {
            const f = routeFrame(d,route);
            if (f.focus > .65) continue;
            const patch = group(plants,0,f.y,-f.forward);
            patch.rotation.x = f.angle;
            for (const side of [-1,1]) foliage(patch,side*4.9,0,0,.55+.22*Math.sin(d));
            if (Math.floor(d/4)%5 === 0) palm(patch,-5.05,0,0,1.08,.45);
            else if (Math.floor(d/4)%3 === 0) {
                box(patch,0x478837,-4.5,.29,0,.035,.58,.035);
                for (let j=0;j<8;j++) {
                    const a=j*Math.PI/4;
                    ball(patch,0xffdb40,-4.5+Math.sin(a)*.16,.63+Math.cos(a)*.16,0,.085,.1,.05,7);
                }
                ball(patch,0x7a4828,-4.5,.63,.04,.1,.1,.05,8);
            }
        }
        if (plants.children.length) batch(tile,plants).castShadow = true;
    }
    return {
        root,
        dispose() {
            root.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
            rock.dispose();
            root.removeFromParent();
        }
    };
}
