// Distances are in metres, time is in seconds. The renderer never advances play.
import { createRoute, pathDistance, routeFrame } from './route.js?v=20261213d';
export const STEP = 1 / 60;
export const LANE = 2.55;
export const SKINS = {
    classic:  { name: 'Classic',  color: 0x1461f5, price: 0,   perk: 'Steady pace' },
    speed:    { name: 'Speed',    color: 0xe52e45, price: 100, perk: 'A little faster' },
    jumper:   { name: 'Sky',      color: 0xff8c22, price: 150, perk: 'Double jump' },
    tank:     { name: 'Tank',     color: 0x11af68, price: 200, perk: 'Extra heart' },
    gunner:   { name: 'Gunner',   color: 0x8e46f6, price: 180, perk: 'Rapid fire' },
    ultimate: { name: 'Ultimate', color: 0xffc31a, price: 500, perk: 'All powers' }
};
export const SHOTS = {
    ring:      { name: 'Ring',      color: 0xffc600, damage: 5, delay: .38, speed: 27 },
    fireball:  { name: 'Fireball',  color: 0xff541a, damage: 8, delay: .48, speed: 24 },
    lightning: { name: 'Lightning', color: 0x22ecff, damage: 6, delay: .34, speed: 38 },
    laser:     { name: 'Laser',     color: 0xff34e9, damage: 10, delay: .63, speed: 22 },
    star:      { name: 'Star',      color: 0xffea48, damage: 7, delay: .41, speed: 28 },
    ice:       { name: 'Ice',       color: 0x85c6ff, damage: 4, delay: .22, speed: 33 }
};
export const ZONES = [
    { name: 'Green Hill', theme: 'coast' },
    { name: 'Marble Zone', theme: 'sunset' },
    { name: 'Egg Wrecker', theme: 'dusk', boss: 40, machine: 'wrecker', altitude: 4.2 },
    { name: 'Spring Yard', theme: 'bloom' },
    { name: 'Labyrinth', theme: 'lagoon' },
    { name: 'Egg Drillster', theme: 'fire', boss: 80, machine: 'drillster', altitude: 1.25 },
    { name: 'Star Light', theme: 'dusk' },
    { name: 'Scrap Brain', theme: 'fire' },
    { name: 'Sky Sanctuary', theme: 'coast' },
    { name: 'Metal Sonic', theme: 'lagoon', boss: 160, machine: 'metal', altitude: 2.5 },
    { name: 'Lava Reef', theme: 'fire' },
    { name: 'Ice Cap', theme: 'ice' },
    { name: 'Sandopolis', theme: 'sunset' },
    { name: 'Death Egg', theme: 'dusk' },
    { name: 'Death Egg Robot', theme: 'fire', boss: 320, machine: 'death-egg', altitude: 3.1 }
];
export const HAZARDS = ['spikes', 'barrier', 'bug'];

// Each section has one hazard. Both other lanes are always open.
export function course(zone) {
    const objects = [];
    const place = (kind, lane, d, y) => objects.push({ kind, x: lane * LANE, d, y });
    const trail = (lane, start, count) => {
        for (let n = 0; n < count; n++) place('ring', lane, start + 3 * n, .83);
    };
    const sections = 3 + Math.floor(zone / 4);
    const spacing = 33;
    const lanes = [0, 1, -1, 0, -1, 1, 0];
    const rewards = ['shield', 'spring', 'magnet', 'heart', 'boost', 'star'];
    trail(0, 10, 3);
    for (let i = 0; i < sections; i++) {
        const d = 38 + spacing * i;
        const lane = lanes[(i + zone) % lanes.length];
        place(HAZARDS[(i + zone) % HAZARDS.length], lane, d, 0);
        // A ring arc marks the jump. The next trail points to a free lane.
        for (let j = -1; j <= 1; j++) place('ring', lane, d + j * 1.8, 2.25 - .42 * j * j);
        const reward = rewards[(zone + i) % rewards.length];
        const safe = lane === 0 ? (i % 2 ? -1 : 1) : 0;
        // A bonus every other section makes each power-up worth seeking out.
        if (i % 2 === 1) place(reward, safe, d + 10, reward === 'spring' ? 0 : 1);
        trail(safe, d + 16, 2);
    }
    const route = createRoute(38 + (sections - 1) * spacing + 30, zone);
    for (const obj of objects) obj.d = pathDistance(obj.d, route);
    return { objects, length: route.length, route };
}

function enterZone(s) {
    const boss = ZONES[s.zone].boss;
    const path = boss ? { objects: [], length: 0, route: createRoute(0, s.zone, true) } : course(s.zone);
    Object.assign(s, path, {
        distance: 0, zoneTime: 0, shots: [], incoming: [],
        boss: boss ? { hp: boss, x: 0, y: ZONES[s.zone].altitude, d: 17, next: 2.8, target: null } : null,
        message: '', messageTime: 0
    });
    // Let the runner land naturally at a boundary. No obstacles next to the start.
    s.player.boost = 0;
    s.ground = routeFrame(0, s.route);
}

export function newRun(skin = 'classic', shot = 'ring', zone = 0) {
    const s = {
        zone, skin, shot, time: 0, metres: 0, travel: 0, rings: 0, status: 'playing',
        lives: skin === 'tank' || skin === 'ultimate' ? 4 : 3,
        player: { x: 0, y: 0, lane: 0, vy: 0, jumps: 0, roll: 0, recovery: 0,
            reload: 0, guard: 0, shield: false, magnet: 0, boost: 0, jumpBuffer: 0 },
        events: []
    };
    enterZone(s);
    return s;
}

function emit(s, type, x = s.player.x, y = s.player.y + 1, d = 0) {
    s.events.push({ type, x, y, d });
}

function say(s, text) {
    s.message = text;
    s.messageTime = 1.35;
}

function leap(s, velocity) {
    s.player.vy = velocity;
    s.player.jumps++;
    s.player.jumpBuffer = 0;
    emit(s, 'jump');
}

export function act(s, action) {
    if (s.status !== 'playing') return;
    const p = s.player;
    switch (action) {
        case 'left': p.lane = Math.max(-1, p.lane - 1); break;
        case 'right': p.lane = Math.min(1, p.lane + 1); break;
        case 'jump':
            if (s.ground.loop) break;
            if (!p.jumps) leap(s, 9);
            else if (p.jumps === 1 && (s.skin === 'jumper' || s.skin === 'ultimate') && p.vy < 4) leap(s, 8);
            else if (p.vy < 0) p.jumpBuffer = .13;
            break;
        case 'spin':
            if (p.recovery > 0) break;
            p.roll = 1.1;
            p.recovery = 1.65;
            emit(s, 'spin');
            break;
        case 'shoot':
            if (p.reload > 0) break;
            p.reload = SHOTS[s.shot].delay * (s.skin === 'gunner' || s.skin === 'ultimate' ? .6 : 1);
            s.shots.push({ d: .75, x: p.x, y: p.y + .95 });
            emit(s, 'shoot');
            break;
    }
}

export function pace(s) {
    const base = 12 + s.zone * .15;
    const extra = (s.skin === 'speed' || s.skin === 'ultimate') ? .75 : 0;
    return Math.min(24, base + extra + (s.player.roll > 0 || s.ground.loop ? 7 : 0) + (s.player.boost > 0 ? 2 : 0));
}

function collect(s, obj) {
    const p = s.player;
    switch (obj.kind) {
        case 'ring': s.rings++; break;
        case 'shield': p.shield = true; say(s, 'Shield'); break;
        case 'magnet': p.magnet = 8; say(s, 'Ring magnet'); break;
        case 'boost': p.boost = 3; say(s, 'Speed up'); break;
        case 'star': p.guard = 6; say(s, 'Invincible'); break;
        case 'heart': s.lives = Math.min(5, s.lives + 1); say(s, 'Heart'); break;
        case 'spring': leap(s, 10); break;
    }
    emit(s, obj.kind === 'ring' ? 'ring' : 'bonus', obj.x, obj.y, obj.d);
}

function hit(s) {
    const p = s.player;
    if (p.guard > 0 || p.roll > 0) return;
    if (p.shield) {
        p.shield = false;
        say(s, 'Shield saved you');
    } else {
        s.lives--;
        if (!s.lives) s.status = 'lost';
    }
    p.guard = 2;
    emit(s, 'hit');
}

function advanceCourse(s, distance) {
    const p = s.player;
    for (const obj of s.objects) {
        obj.d -= distance;
        if (obj.d > 45 || obj.d < -1) continue;
        const dx = Math.abs(obj.x - p.x);
        if (HAZARDS.includes(obj.kind)) {
            const shot = s.shots.find(b => !b.used && Math.abs(b.x - obj.x) < 1 &&
                Math.abs(b.d - obj.d) < .8 && b.y < 1.75);
            if (shot) shot.used = true;
            else if (dx < .97 && Math.abs(obj.d) < .65 && p.y < 1.05) hit(s);
            else continue;
            obj.used = true;
            emit(s, 'burst', obj.x, .7, obj.d);
        } else {
            const magnet = obj.kind === 'ring' && p.magnet > 0 && obj.d < 3;
            if (!magnet && (dx > 1 || Math.abs(obj.d) > .8 || (obj.kind === 'ring' && Math.abs(p.y + .9 - obj.y) > 1.2))) continue;
            collect(s, obj);
            obj.used = true;
        }
    }
    s.objects = s.objects.filter(o => !o.used && o.d > -5);
}

function advanceBoss(s, dt) {
    const b = s.boss;
    const p = s.player;
    b.x = Math.sin(s.zoneTime * 1.12) * LANE;
    const machine = ZONES[s.zone].machine;
    b.y = ZONES[s.zone].altitude + Math.sin(s.zoneTime * 2) * (machine === 'metal' ? .4 : machine === 'wrecker' ? .18 : .045);
    b.d = machine === 'drillster' ? 16 + Math.sin(s.zoneTime * 1.3) : 17;
    b.next -= dt;
    if (b.target === null && b.next < .85) b.target = p.lane * LANE;
    if (b.next <= 0) {
        s.incoming.push({ x: b.target, y: .75, d: b.d, machine });
        b.next = 3.5 - s.zone * .05;
        b.target = null;
    }
    for (const orb of s.incoming) {
        orb.d -= 9 * dt;
        if (Math.abs(orb.d) < .65 && Math.abs(orb.x - p.x) < .9 && p.y < 1.1) {
            if (p.roll > 0) s.shots.push({ x: p.x, y: .8, d: 1 });
            else hit(s);
            orb.used = true;
            emit(s, 'burst', orb.x, orb.y);
        }
    }
    s.incoming = s.incoming.filter(o => !o.used && o.d > -4);
    for (const shot of s.shots) {
        // Guide shots toward the moving boss so players can focus on dodging.
        const aim = Math.min(1, SHOTS[s.shot].speed * dt / Math.max(.01, b.d - shot.d));
        shot.x += (b.x - shot.x) * aim;
        shot.y += (b.y - shot.y) * aim;
        if (shot.d >= b.d - 1) {
            shot.used = true;
            b.hp = Math.max(0, b.hp - SHOTS[s.shot].damage);
            emit(s, 'burst', b.x, b.y, b.d - 1);
        }
    }
}

export function tick(s, dt = STEP) {
    if (s.status !== 'playing') return;
    s.time += dt;
    s.zoneTime += dt;
    s.messageTime -= dt;
    const p = s.player;
    for (const key of ['recovery', 'roll', 'reload', 'guard', 'magnet', 'boost', 'jumpBuffer']) {
        p[key] = Math.max(0, p[key] - dt);
    }
    const delta = p.lane * LANE - p.x;
    p.x += Math.sign(delta) * Math.min(Math.abs(delta), dt * 11);
    if (s.ground.loop) {
        p.y = Math.max(0, p.y - 12 * dt);
        p.vy = p.jumpBuffer = 0;
        p.jumps = p.y > 0 ? 1 : 0;
    } else if (p.jumps) {
        p.y += p.vy * dt - 10 * dt * dt;
        p.vy -= 20 * dt;
        if (p.y <= 0) {
            p.y = p.vy = p.jumps = 0;
            if (p.jumpBuffer) leap(s, 9);
        }
    }
    const distance = pace(s) * dt;
    s.distance += distance;
    s.metres += distance;
    const ground = routeFrame(s.distance, s.route);
    s.travel += ground.forward - s.ground.forward;
    s.ground = ground;
    for (const b of s.shots) b.d += SHOTS[s.shot].speed * dt;
    if (s.boss) advanceBoss(s, dt);
    else advanceCourse(s, distance);
    s.shots = s.shots.filter(o => !o.used && o.d < 45);

    const clear = s.boss ? !s.boss.hp : s.distance >= s.length;
    if (clear && s.status === 'playing') {
        if (s.boss) s.rings += 20;
        emit(s, 'clear');
        if (s.zone === ZONES.length - 1) s.status = 'won';
        else {
            s.zone++;
            enterZone(s);
        }
    }
}
