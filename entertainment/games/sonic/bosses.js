import { T, group, mesh, ball, tube, box, hoop, stroke } from './geometry.js';
const steel = new T.MeshStandardMaterial({color:0xb5c5d0,metalness:.82,roughness:.29});
const blue = new T.MeshStandardMaterial({color:0x0755d7,metalness:.76,roughness:.3});
const brass = new T.MeshStandardMaterial({color:0xe6b843,metalness:.65,roughness:.35});
const red = 0xc82231, dark = 0x182033, white = 0xfff5dd;
const flame = new T.MeshBasicMaterial({color:0x57dcff});

function spike(g, color, from, to, radius) {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), direction = b.clone().sub(a);
    const part = tube(g,color,0,0,0,0,radius,direction.length(),16);
    part.position.copy(a.add(b).multiplyScalar(.5));
    part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
    return part;
}
function pilot(parent, scale=1) {
    const eggman = group(parent);
    eggman.scale.setScalar(scale);
    eggman.rotation.y = .5;
    ball(eggman,red,0,0,0,.56,.65,.41,24);
    for (const side of [-1,1]) {
        box(eggman,white,side*.22,.08,.37,.12,.62,.08);
        ball(eggman,white,side*.62,-.04,.29,.19,.2,.21);
    }
    ball(eggman,0xf0bf91,0,.65,.04,.4,.49,.35,24);
    ball(eggman,0xecad86,0,.64,.4,.18,.16,.24);
    for (const side of [-1,1]) {
        ball(eggman,dark,side*.17,.83,.337,.169,.11,.055);
        ball(eggman,0x69d9ff,side*.17,.85,.385,.12,.065,.021);
        for (let i=0;i<3;i++) spike(eggman,0x6a3020,[side*.12,.53,.37],
            [side*(.76+i*.09),.51-i*.11,.35-i*.035],.13-i*.015);
    }
    return eggman;
}
function eggMobile(parent) {
    const pod = group(parent);
    ball(pod,steel,0,0,0,1.42,.52,1.14,28);
    ball(pod,dark,0,.31,0,1.17,.17,.91,24);
    const rim=hoop(pod,brass,0,.31,0,1,.07,40);
    rim.rotation.x=Math.PI/2;rim.scale.x*=1.37;rim.scale.y*=1.08;
    pilot(pod,.95).position.set(0,.83,.03);
    for(const side of [-1,1]) {
        box(pod,red,side*1.3,-.03,.07,.16,.33,.93);
        for(let j=0;j<3;j++)box(pod,brass,side*1.4,-.06,-.33+j*.31,.025,.15,.15);
    }
    ball(pod,dark,0,-.12,-1.07,.46,.32,.23);
    spike(pod,flame,[0,-.12,-1.12],[0,-.12,-2.03],.26);
    return pod;
}
function wreckingBall(parent, radius=.72) {
    const geo = new T.SphereGeometry(radius,24,16), colors=[];
    const p=geo.attributes.position;
    const a=new T.Color(0x292d39),b=new T.Color(0xa58b65);
    for(let i=0;i<p.count;i++) {
        const u=Math.floor((Math.atan2(p.getZ(i),p.getX(i))+Math.PI)*4/Math.PI);
        const v=Math.floor(Math.acos(Math.max(-1,Math.min(1,p.getY(i)/radius)))*6/Math.PI);
        const c=(u+v)%2?a:b;colors.push(c.r,c.g,c.b);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return mesh(parent,geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.64,roughness:.38}),0,0,0);
}
function drill(parent, size=1) {
    const rotor=group(parent);rotor.scale.setScalar(size);
    spike(rotor,steel,[0,0,0],[0,0,1.8],.62);
    const points=[];
    for(let i=0;i<=96;i++){
        const t=i/96,r=(1-t)*.63;
        points.push(new T.Vector3(Math.sin(t*Math.PI*10)*r,Math.cos(t*Math.PI*10)*r,t*1.8));
    }
    mesh(rotor,new T.TubeGeometry(new T.CatmullRomCurve3(points),96,.048,7,false),brass,0,0,0);
    return rotor;
}
function fist(parent, size=1) {
    const hand=group(parent);hand.scale.setScalar(size);
    ball(hand,steel,0,0,0,.57,.55,.57,20);
    for(const x of [-.3,0,.3])spike(hand,steel,[x,0,.3],[x,0,1.1],.16);
    return hand;
}

export function createBoss(parent, kind) {
    const root=group(parent);root.name='boss-'+kind;root.rotation.y=.3;
    let update=()=>{};
    if(kind==='wrecker'){
        eggMobile(root);
        const chain=group(root,0,-.3,0);
        for(let i=0;i<8;i++){
            const link=hoop(chain,steel,0,-i*.28,0,.13,.045,12);
            link.rotation.y=i%2?Math.PI/2:0;
        }
        wreckingBall(chain).position.y=-2.56;
        update=t=>{chain.rotation.x=Math.sin(t*2.1)*.67};
    }else if(kind==='drillster'){
        box(root,steel,0,-.48,0,2.28,.25,3.2);
        ball(root,red,0,-.05,0,1.04,.58,1.52,24);
        ball(root,dark,0,.37,-.43,.75,.15,.73);
        pilot(root,.88).position.set(0,.9,-.4);
        const wheels=[];
        for(const side of [-1,1])for(const z of [-1.02,1.03]){
            const wheel=group(root,side*1.12,-.69,z);wheels.push(wheel);
            ball(wheel,0x171b24,0,0,0,.24,.55,.55,20);
            const hub=hoop(wheel,steel,side*.2,0,0,.27,.07,20);hub.rotation.y=Math.PI/2;
            box(wheel,brass,side*.24,0,0,.03,.4,.08);
        }
        const rotor=drill(root);rotor.position.set(0,-.04,1.27);
        update=t=>{rotor.rotation.z=t*19;for(const w of wheels)w.rotation.x=-t*12};
    }else if(kind==='metal'){
        ball(root,blue,0,-.22,0,.46,.57,.38,24);
        hoop(root,brass,0,-.23,.36,.27,.09,28);
        ball(root,dark,0,-.23,.4,.2,.2,.04);
        ball(root,blue,0,.6,0,.66,.65,.59,28);
        ball(root,dark,0,.63,.43,.54,.36,.23,24);
        for(const side of [-1,1]){
            ball(root,new T.MeshBasicMaterial({color:0xff263e}),side*.23,.67,.64,.12,.17,.025,16);
            spike(root,blue,[side*.43,1.01,-.04],[side*.58,1.53,-.1],.2);
            spike(root,blue,[side*.32,.6,-.22],[side*.74,.37,-1.07],.33);
            stroke(root,steel,[[side*.44,-.22,0],[side*.7,-.64,.05],[side*.65,-1.01,.23]],.075);
            ball(root,steel,side*.65,-1.03,.25,.14,.17,.16);
            for(let j=0;j<3;j++)spike(root,steel,[side*(.55+j*.1),-1.06,.28],[side*(.56+j*.1),-1.38,.43],.055);
            stroke(root,steel,[[side*.23,-.6,0],[side*.29,-1.09,-.05],[side*.29,-1.52,.12]],.09);
            ball(root,red,side*.3,-1.55,.28,.23,.17,.46);
            box(root,white,side*.3,-1.43,.34,.39,.045,.12);
        }
        spike(root,blue,[0,.72,-.3],[0,.64,-1.25],.38);
        spike(root,steel,[0,.43,.52],[0,.37,.91],.18);
        const jet=spike(root,flame,[0,-.12,-.42],[0,-.12,-1.6],.28);
        update=t=>{jet.scale.y=1+Math.sin(t*31)*.18;root.rotation.z=Math.sin(t*3)*.07};
    }else{
        ball(root,red,0,-.05,0,1.36,1.67,1.15,32);
        ball(root,brass,0,1.53,.1,.9,.66,.79,24);
        ball(root,red,0,1.99,-.04,.89,.26,.7,24);
        ball(root,dark,0,1.58,.7,.7,.23,.15,20);
        for(const side of [-1,1]){
            ball(root,new T.MeshBasicMaterial({color:0xff2832}),side*.28,1.59,.84,.15,.09,.035);
            spike(root,steel,[side*.12,1.32,.72],[side*.96,1.14,.55],.21);
            ball(root,steel,side*1.45,.54,0,.54,.57,.55);
            stroke(root,steel,[[side*1.45,.51,0],[side*1.8,-.12,.05],[side*1.8,-.46,.62]],.25);
            const hand=fist(root);hand.position.set(side*1.8,-.48,1);
            stroke(root,steel,[[side*.79,-1.36,0],[side*.85,-2.16,-.05]],.25);
            ball(root,red,side*.85,-2.54,.28,.73,.4,.92,24);
            box(root,steel,side*.85,-2.87,.31,1.27,.12,1.47);
        }
        spike(root,steel,[0,1.38,.68],[0,1.29,1.18],.22);
        box(root,brass,0,-.52,1.1,1.53,.74,.14);
        for(const side of [-1,1])for(const y of [-.73,-.3])ball(root,steel,side*.57,y,1.2,.055);
        update=t=>{root.rotation.z=Math.sin(t*2)*.025};
    }
    root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
    return {root,update};
}
export function createBossAttack(parent, kind) {
    if(kind==='wrecker')return wreckingBall(parent,.48);
    if(kind==='drillster'){const rotor=drill(parent,.55);rotor.position.z=-.4;return rotor}
    if(kind==='death-egg')return fist(parent,.65);
    const energy=group(parent);
    ball(energy,flame,0,0,0,.33);
    hoop(energy,blue,0,0,0,.44,.065);
    return energy;
}
