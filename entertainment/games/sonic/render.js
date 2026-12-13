import { T, group, ball, tube, box, hoop, ring, shadow } from './geometry.js';
import { createHero } from './hero.js?v=20261213d';
import { createWorld } from './world.js?v=20261213d';
import { loadSurfaces } from './surfaces.js?v=20261213d';
import { HAZARDS, SHOTS, ZONES } from './runner.js?v=20261213d';
import { routePoint } from './route.js?v=20261213d';
import { createBoss, createBossAttack } from './bosses.js?v=20261213d';

export async function createView(canvas) {
    const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance'});
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const surfaces = await loadSurfaces();
    const scene = new T.Scene();
    scene.environment = surfaces.sky;
    scene.fog = new T.Fog(0xa4efff, 28, 106);
    const camera = new T.PerspectiveCamera(38, 1, .08, 145);
    const sun = new T.DirectionalLight(0xffe4b9, 3.1);
    sun.position.set(-9,15,10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048,2048);
    Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.5,far:45});
    sun.shadow.normalBias = .025;
    sun.shadow.bias = -.00012;
    const rim = new T.DirectionalLight(0xb2eaff, .85);
    rim.position.set(2,4,-6);
    scene.add(new T.HemisphereLight(0xc1ddff,0x574128,.55), sun, rim);
    const footing = group(scene);
    const hero = createHero(footing);
    const world = createWorld(scene,surfaces);
    const contact = shadow(footing, 0, 0, 1.78, 1.028);
    const course = group(scene);
    const items = createItems(course);
    let aspect, compact;
    function resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        aspect = w/h;
        compact = aspect < .96;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2600000/(w*h))));
        renderer.setSize(w,h,false);
        camera.aspect = aspect;
    }
    resize();
    new ResizeObserver(resize).observe(canvas);
    function draw(time, run, skin, events) {
        const menu = !run;
        world.update(run ? ZONES[run.zone].theme : 'coast', time, run, compact);
        footing.position.y = run?.ground.y || 0;
        footing.rotation.x = run?.ground.angle || 0;
        course.visible = contact.visible = !menu;
        hero.update(time,run,skin);
        if (menu) {
            scene.fog.near = 28;
            scene.fog.far = 106;
            camera.far = 145;
            camera.fov = compact ? 49 : 38;
            const distance = compact ? Math.max(6.85,3.52/aspect) : Math.max(5.48,7.4/aspect);
            camera.position.set(0,compact ? 2.48 : 1.788,distance);
            camera.lookAt(0,compact ? 1.2 : 1.45,0);
            const offset = compact ? 0 : Math.min(.247, .22 * 1.95 / aspect);
            camera.setViewOffset(aspect,1,-offset*aspect,0,aspect,1);
        } else {
            const p = run.player;
            camera.clearViewOffset();
            // Look across the track: forward motion reads left to right.
            // Keep enough space ahead for hazards and the whole boss on phones.
            camera.fov = compact ? 48 : 45;
            const focus = run.ground.focus;
            const halfWidth = (compact && !run.boss ? 12.7 : 17.1) + focus * 1.2;
            const ahead = (compact && !run.boss ? 6.2 : 7.5) * (1 - focus * .8);
            const height = 1.2 + run.ground.y * (.75 - focus * .3) + focus * 1.8;
            const distance = halfWidth / (aspect * Math.tan(camera.fov * Math.PI / 360));
            camera.far = Math.max(145,distance+125);
            scene.fog.near = distance + 12;
            scene.fog.far = distance + 95;
            const tilt = .352 * (1-focus) + .055 * focus;
            camera.position.set(p.x * .2 + distance * Math.sqrt(1-tilt*tilt), height + distance * tilt, -ahead);
            camera.lookAt(p.x * .2, height, -ahead);
            contact.position.x = p.x;
            contact.scale.set(1.78-p.y*.29,1.028-p.y*.16,1);
            items.draw(run,events);
        }
        camera.updateProjectionMatrix();
        sun.position.y = 15 + footing.position.y;
        sun.target.position.y = footing.position.y;
        sun.target.updateMatrixWorld();
        world.followCamera(camera);
        renderer.render(scene,camera);
    }
    return {draw};
}

function robot(g, boss) {
    const shell = group(g);
    const red = 0xf43839, dark = 0x191a3b;
    shell.scale.setScalar(boss ? 2.1 : .77);
    ball(shell,red,0,0,0,.86,.752,.67,24);
    ball(shell,dark,0,-.035,.33,.848,.39,.521,24);
    for (const side of [-1,1]) {
        ball(shell,0xffd835,side*.294,.011,.805,.166,.09,.041).rotation.z = side*.3;
        tube(shell,dark,side*.9,0,0,.238,.278,.58);
        tube(shell,0xffca20,side*.9,.13,0,.26,.26,.136);
        ball(shell,0x39f6fc,side*.9,-.312,0,.167,.21,.167);
        if (boss) {
            ball(shell,0xb5d7f0,side*1.31,-.03,0,.42,.458,.46);
            ball(shell,red,side*1.36,-.44,.1,.448,.432,.49);
            tube(shell,0xffcb20,side*.476,.68,0,.01,.238,.672);
        }
    }
    ball(shell,0xc1d6e3,0,.568,0,.481,.267,.4);
    return shell;
}

function bonus(g, kind) {
    const ink = {shield:0x178bff, magnet:0xb04cfd, star:0xff9a05, boost:0x09bea3, heart:0xfb3863}[kind];
    ball(g,ink,0,0,0,.55,.55,.55,24);
    hoop(g,0xffffff,0,0,.064,.536,.038);
    const white = new T.MeshBasicMaterial({color:0xffffff});
    if (kind === 'shield') {
        box(g,white,0,.073,.538,.422,.288,.084);
        tube(g,white,0,-.16,.538,.275,.012,.246,4).scale.z *= .25;
    } else if (kind === 'heart') {
        for (const side of [-1,1]) ball(g,white,side*.098,0,.535,.145,.274,.091).rotation.z = -side*.665;
    } else if (kind === 'magnet') {
        for (const side of [-1,1]) box(g,white,side*.189,.028,.536,.122,.39,.065);
        box(g,white,0,-.154,.53,.499,.118,.082);
    } else if (kind === 'boost') {
        for (const side of [-1,1]) {
            for (let j=0;j<2;j++) box(g,white,side*.1,j*.21-.132,.534,.264,.105,.063).rotation.z = -side*.685;
        }
    } else {
        for (let i=0;i<5;i++) {
            const ray = group(g,0,0,.54);
            ray.rotation.z = i*Math.PI*.4;
            tube(ray,white,0,.113,0,.008,.132,.36,6);
        }
    }
}

function makeItem(parent, kind) {
    const model = group(parent);
    const body = group(model);
    const red = 0xf3263b, yellow = 0xffc72b;
    if (kind === 'ring') ring(body,.365);
    else if (kind === 'spikes') {
        box(body,0x9c2540,0,.111,0,1.619,.226,1.2);
        for (let i=-1;i<=1;i++) {
            tube(body,red,i*.51,.723,0,.031,.271,1.02,10);
            tube(body,0xffe8c1,i*.51,1.09,0,.025,.115,.32,10);
        }
    } else if (kind === 'barrier') {
        for (const side of [-1,1]) box(body,0x212447,side*.62,.481,0,.17,.95,.27);
        box(body,red,0,.75,0,1.894,.811,.29);
        for (let j=-2;j<=2;j++) box(body,0xfff9dd,j*.35,.75,.158,.162,.735,.04).rotation.z = -.45;
        for (const side of [-1,1]) ball(body,yellow,side*.755,1.188,0,.125);
    } else if (kind.startsWith('boss:')) {
        model.userData.boss = createBoss(body,kind.slice(5));
    } else if (kind.startsWith('attack:')) createBossAttack(body,kind.slice(7));
    else if (kind === 'bug') robot(body,false);
    else if (kind === 'spring') {
        tube(body,0x1b2a62,0,.085,0,.6,.65,.17);
        for (let i=0;i<3;i++) hoop(body,0xe3feff,0,.173+i*.111,0,.336,.053).rotation.x = Math.PI/2;
        tube(body,red,0,.538,0,.605,.615,.167);
        tube(body,yellow,0,.633,0,.437,.437,.04);
    } else if (kind === 'orb') {
        ball(body,0xf51d4c,0,0,0,.428);
        hoop(body,0xffc365,0,0,0,.442,.06);
    } else if (kind === 'marker') {
        box(body,new T.MeshBasicMaterial({ color:0xff2c2c, transparent:true, opacity:.36, depthWrite:false }),0,.03,-8,1.85,.008,17);
    } else if (kind.startsWith('shot:')) {
        const color = SHOTS[kind.slice(5)].color;
        hoop(body,new T.MeshBasicMaterial({color}),0,0,0,.257,.079);
        ball(body,0xffffe7,0,0,0,.139);
    } else bonus(body,kind);
    if (HAZARDS.includes(kind)) {
        // Keep the edges of the danger zone visible as the runner passes in front.
        for (const side of [-1,1]) {
            box(model,red,side*1.139,.033,0,.132,.026,1.61);
            box(model,red,0,.033,side*.73,2.27,.026,.153);
        }
    }
    if (kind !== 'marker' && kind !== 'ring' && !kind.startsWith('shot:')) {
        const size = kind.startsWith('boss:') ? 5.5 : 2;
        shadow(model,0,0,size,size*.58);
    }
    return { model, body };
}

// Reuse meshes across the whole run, including retries.
function createItems(parent) {
    const pools = new Map();
    const flecks = Array.from({length:48},(_,i)=>box(parent,[0xffffec,0xffab15,0xffee34][i%3],0,0,0,.085,.085,.085));
    let cursor = 0;
    let previousRun;
    function place(kind,x,y,d,time,s) {
        if (!pools.has(kind)) pools.set(kind,{list:[],count:0});
        const pool = pools.get(kind);
        if (pool.count === pool.list.length) pool.list.push(makeItem(parent,kind));
        const {model,body} = pool.list[pool.count++];
        model.visible = true;
        const point = routePoint(s,x,0,d);
        model.position.set(point.x,point.y,point.z);
        model.rotation.x = point.angle;
        body.position.y = y;
        if (kind === 'ring') body.rotation.y = Math.sin(time*3+d*.17)*1.03;
        if (kind === 'bug') body.position.y = .87 + .095*Math.sin(time*3);
        if (kind.startsWith('boss:')) model.userData.boss.update(time);
        if (kind.startsWith('attack:')) body.rotation.z = time * 13;
    }
    function draw(s,events) {
        if (previousRun !== s) {
            previousRun = s;
            for (const f of flecks) f.userData = {};
        }
        for (const pool of pools.values()) pool.count = 0;
        for (const o of s.objects) if (o.d < 62) place(o.kind,o.x,o.y,o.d,s.time,s);
        for (const b of s.shots) place('shot:'+s.shot,b.x,b.y,b.d,s.time,s);
        for (const b of s.incoming) place('attack:'+b.machine,b.x,b.y,b.d,s.time,s);
        if (s.boss) {
            place('boss:'+ZONES[s.zone].machine,s.boss.x,s.boss.y,s.boss.d,s.time,s);
            if (s.boss.target !== null) place('marker',s.boss.target,0,0,s.time,s);
        }
        for (const pool of pools.values()) {
            for (let i=pool.count;i<pool.list.length;i++) pool.list[i].model.visible = false;
        }
        for (const e of events) {
            if (!['ring','bonus','hit','burst','clear'].includes(e.type)) continue;
            const count = e.type === 'ring' ? 6 : 16;
            for (let i=0; i<count; i++) {
                const f = flecks[cursor++ % flecks.length];
                f.userData = {start:s.time,e,at:s.distance+e.d,angle:i*2.4};
            }
        }

        for (const f of flecks) {
            const {start,e,at,angle} = f.userData;
            const t = s.time-start;
            f.visible = t >= 0 && t < .45;
            if (!f.visible) continue;
            const point = routePoint(s,e.x,e.y,at-s.distance);
            f.position.set(point.x+Math.cos(angle)*t*3,point.y+t*(Math.sin(angle)*3+3)-7*t*t,point.z+t*1.8);
            f.rotation.z = angle + t*4;
            f.scale.setScalar(.103*(1-t/.45));
        }
    }
    return {draw};
}
