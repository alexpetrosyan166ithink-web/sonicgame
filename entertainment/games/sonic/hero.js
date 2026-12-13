import { T, group, mesh, ball, tube, box, stroke, hoop } from './geometry.js';
import { SKINS, LANE } from './runner.js?v=20261213d';

function detailMap() {
    const pixels = new Uint8Array(256*256*4);
    for (let y=0;y<256;y++) for (let x=0;x<256;x++) {
        const n = Math.sin(x*127.1+y*311.7)*43758.5453;
        const v = 90 + (n-Math.floor(n))*55 + 30*Math.sin(x*2.4+Math.sin(y*.3));
        const i = (y*256+x)*4;
        pixels[i] = pixels[i+1] = pixels[i+2] = v;
        pixels[i+3] = 255;
    }
    const texture = new T.DataTexture(pixels,256,256);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.magFilter = T.LinearFilter;
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.repeat.set(7,7);
    texture.needsUpdate = true;
    return texture;
}
const grain = detailMap();
const ivory = new T.MeshPhysicalMaterial({color:0xfdf9ee,roughness:.69,bumpMap:grain,bumpScale:.007,sheen:.4});
const tan = new T.MeshPhysicalMaterial({color:0xf8b279,roughness:.7,bumpMap:grain,bumpScale:.0035,sheen:.2});
const ink = new T.MeshPhysicalMaterial({color:0x071027,roughness:.18,clearcoat:.8,clearcoatRoughness:.13});
const red = new T.MeshPhysicalMaterial({color:0xc90d24,roughness:.4,bumpMap:grain,bumpScale:.003,clearcoat:.32});
const eyeWhite = new T.MeshPhysicalMaterial({color:0xffffff,roughness:.2,clearcoat:.8});

// Sculpt the swept silhouette, curled shoes and pointing pose from the site's sonic.svg.
function quill(g, coat, origin, tip, width) {
    const start = new T.Vector3(...origin);
    const vector = new T.Vector3(...tip).sub(start);
    const geometry = new T.SphereGeometry(1, 24, 18);
    const v = geometry.attributes.position;
    for (let i = 0; i < v.count; i++) {
        const t = (v.getY(i) + 1) / 2;
        const taper = width * (1.22 - 1.12 * t);
        v.setXYZ(i, v.getX(i) * taper, vector.length() * t, v.getZ(i) * taper);
    }
    geometry.computeVertexNormals();
    const part = mesh(g, geometry, coat, ...origin);
    part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vector.normalize());
}

function makeHead(parent, coat) {
    const head = group(parent, 0, 1.88, .045);
    ball(head, coat, 0, 0, 0, .72, .705, .69, 48);
    quill(head, coat, [0,.22,.22], [0,.57,-1.23], .57);
    quill(head, coat, [0,-.02,.05], [0,-.52,-1.19], .57);
    const eyes = [];
    for (const side of [-1, 1]) {
        quill(head, coat, [side*.26,.11,.15], [side*.845,-.24,-1.05], .47);
        quill(head, coat, [side*.23,-.16,.17], [side*.67,-.7,-.62], .39);
        const ear = group(head, side*.438, .525, .09);
        ear.rotation.z = -side * .34;
        ear.rotation.x = -.17;
        tube(ear, coat, 0, 0, 0, .02, .276, .62, 24).scale.z *= .72;
        ball(ear, coat, 0, .303, 0, .022);
        tube(ear, tan, 0, -.01, .1, .01, .157, .386, 18).scale.z *= .55;

        const eye = group(head, side*.228, .052, .55);
        eye.rotation.y = side * .34;
        eye.rotation.z = -side * .26;
        ball(eye, eyeWhite, 0, 0, 0, .252, .385, .154, 36);
        const pupil = group(eye, -side*.036, -.033, .144);
        pupil.rotation.z = side * .2;
        ball(pupil, ink, 0, 0, 0, .077, .18, .026, 24);
        ball(pupil, 0xffffff, -.018, .077, .026, .023, .042, .01);
        eyes.push(eye);

        ball(head, tan, side*.206, -.239, .504, .343, .202, .228, 32);
    }
    ball(head, eyeWhite, 0, -.078, .608, .235, .16, .119, 32);
    ball(head, tan, 0, -.286, .482, .44, .227, .27, 36);
    ball(head, ink, 0, -.155, .775, .132, .086, .118, 32).rotation.x = -.22;
    ball(head, 0x829cd9, -.028, -.119, .876, .044, .016, .012);
    stroke(head, 0x64213a, [[.095,-.348,.736],[.219,-.352,.704],[.348,-.309,.693],[.409,-.246,.682]], .014);
    head.userData.eyes = eyes;
    return head;
}

function glove(parent, pointing) {
    const hand = group(parent);
    ball(hand, ivory, 0, 0, 0, .204, .185, .176, 24);
    for (let i = 0; i < (pointing ? 3 : 4); i++) {
        ball(hand, ivory, (i - 1.5) * .079, -.042, .083, .083, .136, .116);
    }
    ball(hand, ivory, .13, .039, .127, .093, .132, .097).rotation.z = .63;
    if (pointing) {
        stroke(hand, ivory, [[-.09,.04,0],[-.11,.22,.025],[-.14,.393,.04]], .081);
        ball(hand, ivory, -.14, .39, .04, .082);
    }
    return hand;
}

function makeLeg(parent, coat, side) {
    const hip = group(parent, side*.141, .875, 0);
    tube(hip, coat, 0, -.166, 0, .076, .07, .332);
    const knee = group(hip, 0, -.32, 0);
    ball(knee, coat, 0, 0, 0, .074);
    tube(knee, coat, 0, -.147, 0, .07, .077, .3);
    const foot = group(knee, 0, -.28, 0);
    ball(foot, red, 0, -.088, .126, .188, .168, .407, 28);
    ball(foot, 0xfbfcff, 0, -.201, .148, .193, .065, .397, 28);
    ball(foot, 0xfffbf5, 0, -.065, .126, .194, .159, .084, 24);
    box(foot, 0xffba18, side*.189, -.043, .132, .04, .124, .158);
    box(foot, 0xfff1cb, side*.212, -.043, .132, .013, .068, .096);
    ball(foot, ivory, 0, .066, -.01, .181, .104, .164);
    ball(foot, ivory, 0, .155, 0, .174, .076, .154).rotation.z = side*.13;
    return { hip, knee, foot, side };
}

function makeArm(parent, side) {
    const shoulder = group(parent, side*.25, 1.309, 0);
    ball(shoulder, tan, 0, 0, 0, .076);
    tube(shoulder, tan, 0, -.17, 0, .076, .069, .34);
    const elbow = group(shoulder, 0, -.34, 0);
    ball(elbow, tan, 0, 0, 0, .07);
    tube(elbow, tan, 0, -.165, 0, .07, .079, .33);
    const cuff = group(elbow, 0, -.31, 0);
    ball(cuff, ivory, 0, 0, 0, .178, .09, .161);
    ball(cuff, ivory, 0, .089, 0, .159, .072, .149);
    const fist = glove(cuff, false);
    fist.position.y = -.162;
    fist.scale.x = side;
    return { shoulder, elbow, side };
}

// The menu uses a relaxed bent elbow and an extended index finger.
function makePose(parent) {
    const pose = group(parent);
    stroke(pose, tan, [[-.21,1.31,0],[-.59,1.102,.08],[-.8,1.33,.28]], .076);
    const cuff = group(pose, -.767,1.292,.245);
    cuff.rotation.z = .66;
    ball(cuff, ivory, 0, 0, 0, .162, .094, .163);
    ball(cuff, ivory, 0, .1, 0, .174, .084, .177);
    const pointer = glove(pose, true);
    pointer.position.set(-.94, 1.485, .35);
    pointer.rotation.z = .08;
    stroke(pose, tan, [[.23,1.34,0],[.612,1.15,-.025],[.465,1.029,.222]], .075);
    ball(pose, ivory, .491, 1.057, .198, .141, .159, .134);
    glove(pose, false).position.set(.384,1.006,.308);
    return pose;
}

export function createHero(parent) {
    const root = group(parent);
    const runner = group(root);
    const coat = new T.MeshPhysicalMaterial({
        color: SKINS.classic.color, roughness:.8, sheen:.28, sheenRoughness:.86,
        sheenColor:0x246bff, bumpMap:grain, bumpScale:.003
    });
    const torso = group(runner);
    ball(torso, coat, 0, 1.181, 0, .364, .438, .343, 32);
    ball(torso, tan, 0, 1.155, .204, .285, .349, .172, 32);
    quill(torso, coat, [0,1.35,-.06], [0,1.11,-.712], .276);
    quill(torso, coat, [0,1.12,-.06], [0,.85,-.64], .22);
    const head = makeHead(torso, coat);
    const pose = makePose(torso);
    const arms = [-1,1].map(side => makeArm(torso, side));
    const legs = [-1,1].map(side => makeLeg(runner, coat, side));

    const roll = group(root, 0, .756, 0);
    ball(roll, coat, 0, 0, 0, .676, .74, .74, 36);
    for (let i = 0; i < 6; i++) {
        const ridge = group(roll);
        ridge.rotation.x = i * Math.PI / 3;
        quill(ridge, coat, [0,.36,-.23], [0,.678,.461], .345);
    }
    for (const side of [-1,1]) {
        const stripe = hoop(roll, ivory, side*.528, 0, 0, .445, .045);
        stripe.rotation.y = Math.PI / 2;
        ball(roll, red, side*.583, 0, 0, .107, .39, .39, 24);
        box(roll, ivory, side*.692, .12, .05, .025, .13, .38);
    }
    root.traverse(part => {
        if (!part.isMesh) return;
        part.castShadow = part.receiveShadow = true;
    });
    const shield = ball(root, new T.MeshPhongMaterial({
        transparent: true, opacity: .21, depthWrite: false, color: 0x59edff, specular: 0xffffff
    }), 0, 1.295, 0, 1.43, 1.43, 1.43, 30);
    const aura = hoop(root, new T.MeshBasicMaterial({ color: 0xb4fbff }), 0, 1.295, 0, 1.43, .018, 54);
    const dash = group(root);
    const streak = new T.MeshBasicMaterial({ color: 0x9deaff, transparent: true, opacity: .65, depthWrite: false });
    for (let i = 0; i < 5; i++) {
        ball(dash, streak, (i % 2 ? -1 : 1) * .48, .3 + i * .21, -1.4 - (i % 3) * .5,
            .025, .025, .55 + (i % 3) * .22, 8);
    }

    function update(time, s, skin) {
        const show = !s;
        const p = s?.player;
        coat.color.setHex(SKINS[skin].color);
        coat.sheenColor.copy(coat.color);
        root.position.set(p?.x || 0, show ? -.047 : p.y, 0);
        const lean = show ? 0 : (p.x - p.lane * LANE) / LANE;
        root.rotation.y = show ? -.735 : Math.PI + lean * .28;
        root.rotation.z = show ? 0 : -lean * .16;
        roll.visible = !show && (p.roll > 0 || s.ground.loop);
        roll.rotation.x = show ? 0 : s.metres * 3.4;
        dash.visible = roll.visible;
        dash.scale.z = 1 + Math.sin(time * 38) * .13;
        runner.visible = !roll.visible;
        shield.visible = aura.visible = !show && (p.shield || p.guard > 0);
        aura.material.color.setHex(p?.guard > 0 ? 0xffea51 : 0x87f6ff);
        shield.material.opacity = .155 + Math.sin(time * 5) * .055;
        const stride = show ? 0 : s.metres * 2.2;
        const jumping = !show && p.y > 0;
        runner.position.y = !show && !jumping ? Math.sin(stride) ** 2 * .086 : 0;
        torso.position.y = show ? Math.sin(time * 2) * .015 : 0;
        torso.rotation.x = show ? 0 : .146;
        torso.rotation.y = show ? .092 : .11 * Math.sin(stride);
        head.rotation.set(show ? .035 : -.15, show ? .015 + Math.sin(time * 1.2) * .052 : 0, show ? .05 : 0);
        for (const eye of head.userData.eyes) {
            eye.scale.y = show ? 1 - .92 * Math.max(0, 1 - Math.abs(time % 4.3 - 3.75) * 11) : 1;
        }
        pose.visible = show;
        for (const { shoulder, elbow, side } of arms) {
            shoulder.visible = !show;
            shoulder.rotation.z = side * .37;
            shoulder.rotation.x = jumping ? .65 + side * .85 : .83 + side * Math.sin(stride) * 1.21;
            elbow.rotation.x = jumping ? -1.03 : -1.47;
        }
        for (const { hip, knee, foot, side } of legs) {
            const swing = side * Math.sin(stride);
            hip.rotation.z = side * (show ? .317 : .138);
            hip.rotation.x = show ? side * .095 : jumping ? -.39 + side * .88 : swing * 1.08 - .19;
            knee.rotation.x = show ? 0 : jumping ? 1.17 : .27 + Math.max(0, side * Math.cos(stride)) * 1.08;
            foot.rotation.y = show ? side * .35 : side * .1;
            foot.rotation.z = -hip.rotation.z;
            foot.rotation.x = show ? -hip.rotation.x : -.36 + .13 * Math.max(0, swing);
        }
    }
    return { root, update };
}
