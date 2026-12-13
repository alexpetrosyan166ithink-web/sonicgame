import { ocean } from './surfaces.js?v=20261213d';
import { randomSequence, palm, landscape, grasses, foliage } from './terrain.js?v=20261213d';
import { createRouteTrack } from './track.js?v=20261213d';
import { sceneryOffset } from './route.js?v=20261213d';
import { T, group, ball, box, tube, mesh, shadow, ring, batch } from './geometry.js';

const themes = {
    coast:  [0x158bfd, 0x94faff, 0x00a9ed, 0x7bd934, 0x43bb3b, 0xb96638],
    sunset: [0x985ff8, 0xffd585, 0xe77b85, 0xffcf45, 0xf99a35, 0xac485d],
    dusk:   [0x171458, 0xae66dc, 0x4147a0, 0x6750c6, 0x5038a4, 0x352763],
    bloom:  [0x5767fe, 0xffebfb, 0x4eb9eb, 0xffaccd, 0xf279ad, 0xc57652],
    fire:   [0x63145d, 0xff975a, 0xff5625, 0x84649c, 0x634170, 0x402e60],
    lagoon: [0x176cd9, 0x9affd4, 0x00b9b9, 0x38dd9d, 0x15b989, 0x957083],
    ice:    [0x2666cb, 0xeeffff, 0x48bccb, 0xe1ffff, 0x97dfec, 0x5894c1]
};

function flower(g, x, y, z, size, color = 0xffdc21) {
    const plant = group(g, x, y, z);
    plant.scale.setScalar(size);
    plant.rotation.z = Math.sin(x * 5) * .22;
    tube(plant, 0x349828, 0, .35, 0, .028, .046, .76, 6);
    for (const i of [-1,1]) {
        ball(plant, 0x4cba13, i*.129,.28+i*.08,0,.186,.067,.065,8).rotation.z = i * .63;
    }
    for (let i=0; i<10; i++) {
        const a = i * Math.PI / 5;
        ball(plant,color, Math.sin(a)*.199, .77+Math.cos(a)*.199,.02,.094,.156,.088,8).rotation.z = -a;
    }
    ball(plant, color === 0xffdc21 ? 0x923d26 : 0xffb01c, 0, .77, .094, .149, .149, .089, 12);
}

function island(parent, surfaces) {
    const g = group();
    tube(parent,surfaces.grass,0,-.102,0,2.48,2.53,.2,54).receiveShadow = true;
    grasses(parent,true);
    tube(g,0x34b42e,0,-.27,0,2.535,2.52,.177,32);
    tube(parent,surfaces.cliffs,0,-1.48,0,2.43,2.12,2.38,48);
    palm(g,1.23,0,-1.33,1.11,.41);
    const rnd = randomSequence(276);
    for (let i=0; i<58; i++) {
        const a = rnd() * Math.PI * 2;
        const r = 1.99 + rnd()*.42;
        const x = Math.sin(a)*r, z = Math.cos(a)*r;
        if (z > 1.4 && Math.abs(x) < .93) continue;
        const size = (.36+rnd()*.5)*(z>0 ? .65 : 1);
        foliage(g,x,0,z,size);
    }
    flower(g, -1.32,0,.32,.91);
    flower(g, -1.07,0,.52,.52,0xfffaf0);
    flower(g, 1.05,0,.37,1.16);
    flower(g, 1.29,0,.79,.6,0xfd4472);
    flower(g, .98,0,.88,.48,0xfffaf0);
    batch(parent,g).castShadow = true;
    shadow(parent,0,0,1.96,1.078);
    shadow(parent,1,-1,1.53,1.1);
}

const SEGMENT = 24;
function track(parent,surfaces) {
    const tiles = [];
    // The same strip repeats along the route. Keep the centre free of props.
    const pattern = group();
    const rnd = randomSequence(521);
    for (const side of [-1,1]) {
        for (let i=0; i<12; i++) {
            const z = i * 2 - 11;
            box(pattern,0xfefdb0,side*1.275,.013,z,.063,.017,.96);
            box(pattern,i%2 ? 0xf0be63 : 0xfff3ab,side*4.03,.008,z,.15,.048,2);
            foliage(pattern,side*(4.64+rnd()*.76),0,z,.47 + rnd()*.88);
            if (i%2) flower(pattern,side*4.53,0,z-.32,.69+rnd()*.6,i%3 ? 0xffdc21 : 0xfffbf1);

        }
        if (side < 0) {
            palm(pattern,side*5.07,0,side*6,1.45,side*.93);
            palm(pattern,side*5.09,0,-side*4,.96,side*.78);
        }

    }
    const props = batch(group(),pattern);
    props.castShadow = props.receiveShadow = true;
    const turf = surfaces.road;
    const grass = grasses(group(),false);
    for (let i=0; i<4; i++) {
        const tile = group(parent);
        tile.add(props.clone());
        tile.add(grass.clone());
        box(tile,surfaces.cliffs,0,-1.25,0,10.83,2.47,SEGMENT);
        const road = mesh(tile,new T.PlaneGeometry(10.84,SEGMENT),turf,0,0,0);
        road.rotation.x = -Math.PI/2;
        road.receiveShadow = true;
        tiles.push(tile);
    }
    return {tiles,turf};
}

export function createWorld(scene,surfaces) {
    const sea = ocean(scene,surfaces.sky);
    const horizon = group(scene);
    const shores = landscape(horizon,surfaces);
    const backdrop = group(scene);
    backdrop.name = 'moving-scenery';
    const layers = [];
    for (const [depth, speed, period] of [[0,.48,120],[-32,.18,168]]) {
        for (let i=0;i<3;i++) {
            const land = shores.far.clone();
            land.name = depth ? 'distant-islands' : 'near-islands';
            land.position.x = depth;
            land.scale.set(1,depth ? .6 : .85,depth ? 1.4 : 1);
            backdrop.add(land);
            layers.push({land,speed,period,index:i});
        }
    }
    const home = group(scene);
    island(home,surfaces);
    const runway = group(scene);
    const {tiles,turf} = track(runway,surfaces);
    const coins = [-1,0,1].map(()=>ring(home,.195));
    let current, curved, currentRoute;
    function update(theme,time,run,compact) {
        const menu = !run;
        const metres = run?.metres || 0;
        if (current !== theme) {
            current = theme;
            const [blue,haze,water,grass,edge,rock] = themes[theme];
            sea.tint.value.setHex(haze).lerp(new T.Color(0xffffff),.6);
            sea.water.value.setHex(water);
            scene.fog.color.setHex(haze).lerp(new T.Color(0xcadad4),.7);
            scene.environmentIntensity = theme === 'dusk' ? .35 : .75;
            turf.color.setHex(grass).lerp(new T.Color(0xffffff),theme === 'ice' ? .55 : .23);
        }
        home.visible = menu;
        horizon.visible = menu;
        backdrop.visible = !menu;
        shores.near.visible = menu;
        runway.visible = !menu && !!run.boss;
        if (!menu && !run.boss && currentRoute !== run.route) {
            curved?.dispose();
            curved = createRouteTrack(scene,surfaces,run.route);
            currentRoute = run.route;
        }
        if (curved) {
            curved.root.visible = !menu && !run.boss;
            if (!menu) curved.root.position.z = run.ground.forward;
        }
        horizon.position.set(0,menu ? -1.1 : 0,menu ? -20 : 0);
        horizon.scale.set(1,menu ? .6 : .85,1);
        sea.time.value = time;
        sea.menu.value = menu ? 1 : 0;
        if (menu) {
            for (let i=0; i<coins.length; i++) {
                const coin = coins[i];
                coin.position.set(-2.38+i*.466,2.374+(2-i)*.341+.058*Math.sin(time*1.6+i),-1.33);
                coin.rotation.y = .49 * Math.sin(time*1.52+i*.65);
                coin.rotation.z = .125;
                coin.visible = !compact;
            }
        } else {
            for (const {land,speed,period,index} of layers) {
                land.position.z = sceneryOffset(run.travel,speed,index,period);
            }
            for (let i=0; i<tiles.length; i++) {
                tiles[i].position.z = (metres + i * SEGMENT) % (tiles.length*SEGMENT) - (tiles.length-1)*SEGMENT;
            }
        }
    }
    function followCamera(camera) {
        sea.dome.position.copy(camera.position);
        sea.hazeNear.value = scene.fog.near - 8;
        sea.hazeFar.value = scene.fog.far - 20;
    }
    return {update, followCamera};
}
