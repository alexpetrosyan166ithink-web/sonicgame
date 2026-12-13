import { T, group, mesh, ball, tube, batch } from './geometry.js';

export function randomSequence(seed) {
    return () => {
        seed = seed * 16807 % 2147483647;
        return seed / 2147483647;
    };
}

// Curved leaves have a raised central vein and tapered tips, sharing one mesh.
const leafGeometry = (() => {
    const xyz = [], indices = [];
    for (let i = 0; i <= 9; i++) {
        const t = i / 9, width = Math.pow(Math.sin(t * Math.PI), .8) * .12;
        const y = t * .91, bend = t * t * .44;
        xyz.push(-width, y, bend, 0, y + width * .16, bend - width * .35, width, y, bend);
        if (i < 9) {
            const a = i * 3;
            indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4,
                a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
        }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
})();

export function foliage(parent, x, y, z, size) {
    const plant = group(parent, x, y, z);
    plant.scale.setScalar(size);
    plant.rotation.y = x * 3.7 + z;
    for (let i = 0; i < 11; i++) {
        const leaf = mesh(plant, leafGeometry, [0x287844, 0x4c982e, 0x71ad36, 0x358137][i % 4], 0, 0, 0);
        leaf.rotation.set(.12 + (i % 4) * .19, i * 2.4, .18 * Math.sin(i * 2));
        leaf.scale.set(.72 + (i % 3) * .21, .55 + (i % 5) * .12, 1);
    }
}

// Folded, tapered leaflets follow each arched palm stem.
export function palm(g,x,y,z,size,lean) {
    const tree = group(g,x,y,z);
    tree.scale.setScalar(size);
    const random = randomSequence(274);
    for (let j=0;j<21;j++) {
        const t = j/21, r = .175-.087*t+.034*Math.sin(t*4.4);
        tube(tree,j%2 ? 0x855339 : 0x9d6e46,lean*t*t,.07+j*.16,0,
            r*.936,r*1.125,.196,11).rotation.z = -lean*t*.61;
    }
    const crown = group(tree,lean,3.32,0);
    for (let i=0;i<14;i++) {
        const frond = group(crown);
        frond.rotation.y = i*2.4;
        frond.rotation.z = i/14*1.43-.56;
        frond.scale.setScalar((1.09-random()*.19)*(i>10 ? .75 : 1));
        const xyz = [], indices = [];
        const leaf = t => t*(1.94-t*2.45);
        for (let j=0;j<23;j++) {
            const t = j/23, h = leaf(t), a = xyz.length/3, w = .016*(1.36-t);
            xyz.push(t*2,h,-w,t*2,h,w,(j+1)*2/23,leaf(t+1/23),0);
            indices.push(a,a+1,a+2);
            for (const side of [-1,1]) {
                const r = (.056+.42*Math.pow(Math.sin(t*Math.PI),.8))*(1-random()*.23);
                const b = xyz.length/3, drop = .064+random()*.28;
                xyz.push(t*2,h,0,t*2+.115,h+.032,side*r*.46,
                    t*2+.122,h-.04,0,t*2+.16+r*.51,h-drop,side*r);
                indices.push(b,b+1,b+2,b+1,b+3,b+2);
            }
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
        geo.setIndex(indices);
        const faces = geo.toNonIndexed();
        faces.setIndex(Array.from({length:faces.attributes.position.count},(_,j)=>j));
        faces.computeVertexNormals();
        mesh(frond,faces,[0x35762b,0x61a02b,0x77ab2b,0x237832][i%4],0,0,0);
    }
    for (let j=-1;j<=1;j++) ball(crown,0x684025,j*.178,-.133,.13,.14,.175,.142,8);
}

export function landscape(parent,surfaces) {
    const rnd = randomSequence(412);
    const shores = { near: group(parent), far: group(parent) };
    const plants = { near: group(), far: group() };
    function headland(x,z,radius,height,seed) {
        const bank = x > 0 ? 'near' : 'far';
        const geo = new T.CylinderGeometry(.67,1,1,32,12);
        const v = geo.attributes.position;
        for (let i=0;i<v.count;i++) {
            const y = v.getY(i)+.5;
            const angle = Math.atan2(v.getZ(i),v.getX(i));
            const ledge = 1+.17*Math.sin(angle*4+seed)+.071*Math.cos(angle*7-y*4)
                +.07*Math.cos(y*18+4*angle+seed)+Math.max(0,.41-y)*.86;
            const radial = Math.min(1, Math.hypot(v.getX(i), v.getZ(i)) / .67);
            const h = y*(1+radial*(.035*Math.sin(angle*3+seed)+.017*Math.cos(angle*9)));
            v.setXYZ(i,v.getX(i)*ledge+.23*y,h,v.getZ(i)*ledge);
        }
        geo.computeVertexNormals();
        geo.computeBoundingBox();
        // Size and erosion change each rock's silhouette. Keep its entire width
        // beyond the 5.42 m road edge, with a visible strip of water between.
        if (x > 0) x = Math.max(x, 6.9 - geo.boundingBox.min.x * radius);
        else x = Math.min(x, -6.9 - geo.boundingBox.max.x * radius);
        const rock = mesh(shores[bank],geo,surfaces.cliffs,x,-3.1,z);
        // Cylinder material groups keep the cliff faces rocky and the actual cap grassy.
        rock.material = [surfaces.cliffs, surfaces.grass, surfaces.cliffs];
        rock.scale.set(radius,height,radius);
        rock.receiveShadow = true;
        const top = height-3.1;
        if (z>-35) {
            for (let j=0;j<12;j++) {
                const a = rnd()*Math.PI*2, r = Math.sqrt(rnd())*radius*.47;
                const dx = Math.sin(a)*r, dz = Math.cos(a)*r;
                const angle = Math.atan2(dz,dx);
                const rise = height * r / (radius*.67) * (.035*Math.sin(angle*3+seed)+.017*Math.cos(angle*9));
                foliage(plants[bank],x+radius*.23+dx,top+rise-.025,z+dz,.4+rnd()*.62);
            }
            palm(plants[bank],x+radius*.23,top-.025,z,.52+radius*.13,.59*Math.sin(x));
        }
    }
    for (let i=0;i<19;i++) {
        headland((i%2 ? 1 : -1)*(9+rnd()*47),-28-rnd()*46,4+rnd()*7,6+rnd()*14,i*1.2);
    }
    for (const side of [-1,1]) {
        for (let i=0;i<7;i++) headland(side*(11.75+rnd()*7),5-i*6.7,2.35+rnd()*3.1,3.67+rnd()*5.29,i);
    }
    headland(-7.4,-17,2.19,5.64,8);
    headland(7.9,-22,2.38,6.7,12);
    for (const bank of ['near', 'far']) batch(shores[bank],plants[bank]);
    return shores;
}

// Grass blades along the verges leave running lanes and shoes clear.
export function grasses(parent,title) {
    const random = randomSequence(title ? 45 : 275);
    const xyz = [], rgb = [];
    for (let i=0;i<(title ? 16800 : 11250);i++) {
        let x,z,h;
        if (title) {
            const a = random()*Math.PI*2, r = Math.sqrt(random())*2.485;
            x = Math.sin(a)*r;
            z = Math.cos(a)*r;
            h = .017+random()*.07+Math.max(0,r-1.42)*random()*.114;
        } else {
            x = (3.79+random()*1.57)*(i%2?1:-1);
            z = random()*24-12;
            h = .051+random()*.235;
        }
        const a = random()*Math.PI*2, w = h*.058+.006, dx = Math.cos(a)*w, dz = Math.sin(a)*w;
        xyz.push(x+dx,0,z+dz,x-dx,0,z-dz,x+dz*3,h,z+dx*5);
        const v = .24+random()*.55;
        rgb.push(.065,.16,.022,.08,.21,.03,v*.56,v,v*.12);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.computeVertexNormals();
    const field = mesh(parent,geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),0,.004,0);
    field.receiveShadow = true;
    return field;
}
