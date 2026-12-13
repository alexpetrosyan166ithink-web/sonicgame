import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEP, LANE, ZONES, HAZARDS, SKINS, act, newRun, tick, pace, course } from './runner.js';

function advance(run, seconds) {
    for (let n = 0; n < Math.round(seconds / STEP); n++) tick(run);
}

test('all courses have two open lanes, a gentle start and time to recover even with boosts', () => {
    for (const [zone, spec] of ZONES.entries()) {
        if (spec.boss) continue;
        const { objects, length } = course(zone);
        const hazards = objects.filter(o => HAZARDS.includes(o.kind));
        const fastest = newRun('ultimate', 'ring', zone);
        fastest.player.boost = 3;
        act(fastest, 'spin');
        assert.ok(hazards.length >= 3 && hazards.length <= 6);
        let last = 0;
        for (const h of hazards) {
            assert.ok((h.d-last) / pace(fastest) >= 1.35);
            assert.ok([-LANE, 0, LANE].includes(h.x));
            last = h.d;
        }
        assert.ok(length - last >= 20);
    }
});

test('one lane change moves one lane, and running speed stays steady after a spin', () => {
    const run = newRun();
    advance(run, 1);
    assert.ok(Math.abs(run.distance - 12) < 1e-6);
    act(run, 'left');
    advance(run, .3);
    assert.equal(run.player.x, -LANE);
    act(run, 'right');
    advance(run, .3);
    assert.equal(run.player.x, 0);
    act(run, 'spin');
    assert.equal(pace(run), 19);
    const beforeDash = run.distance;
    advance(run, .5);
    assert.ok(run.player.roll > 0);
    assert.ok(Math.abs(run.distance - beforeDash - 9.5) < 1e-6);
    advance(run, 1.2);
    assert.equal(run.player.roll, 0);
    assert.equal(pace(run), 12);
});

test('the first obstacle costs one life unless dodged, jumped, smashed or shot', () => {
    for (const action of [null, 'right', 'jump', 'spin', 'shoot']) {
        const run = newRun();
        advance(run, 2);
        assert.equal(run.rings, 3);
        const obstacle = run.objects.find(o => HAZARDS.includes(o.kind));
        advance(run, obstacle.d / pace(run) - .44);
        if (action) act(run,action);
        advance(run, 1.2);
        assert.equal(run.lives, action ? 3 : 2, String(action));
        assert.equal(run.player.y, 0);
        assert.equal(run.player.roll, 0);
    }
});

test('each skin starts at a controllable speed and combined boosts expire', () => {
    for (const skin of Object.keys(SKINS)) {
        const run = newRun(skin);
        const speed = pace(run);
        assert.ok(speed >= 12 && speed < 13);
        run.player.boost = 2;
        act(run,'spin');
        assert.ok(pace(run) > speed);
        assert.ok(pace(run) <= 24);
        advance(run, 2.2);
        assert.equal(pace(run), speed);
    }
    const run = newRun('ultimate');
    assert.equal(run.lives, 4);
    act(run,'jump');
    advance(run,.43);
    act(run,'jump');
    advance(run,.34);
    assert.ok(run.player.y > 3);
    advance(run,1);
    assert.equal(run.player.y,0);
});

test('bonuses are occasional and ring trails leave clear stretches between rewards', () => {
    for (const [zone, spec] of ZONES.entries()) {
        if (spec.boss) continue;
        const { objects } = course(zone);
        const hazards = objects.filter(o => HAZARDS.includes(o.kind));
        const bonuses = objects.filter(o => o.kind !== 'ring' && !HAZARDS.includes(o.kind));
        const rings = objects.filter(o => o.kind === 'ring');
        assert.ok(bonuses.length >= 1 && bonuses.length <= hazards.length / 2);
        assert.ok(rings.length <= 3 + hazards.length * 5);
        assert.equal(rings.filter(o => o.d < hazards[0].d - 5).length, 3);
        for (let i = 1; i < bonuses.length; i++) assert.ok(bonuses[i].d - bonuses[i - 1].d >= 60);
    }
});

test('each consecutive boss takes twice as many default shots to defeat', () => {
    let previous = 0;
    for (const [zone, spec] of ZONES.entries()) {
        if (!spec.boss) continue;
        const run = newRun('classic', 'ring', zone);
        let hits = 0;
        while (run.zone === zone && run.status === 'playing') {
            run.shots.push({ x: run.boss.x, y: run.boss.y, d: run.boss.d });
            tick(run);
            hits++;
            assert.ok(hits <= 64);
        }
        if (previous) assert.equal(hits, previous * 2);
        else assert.equal(hits, 8);
        previous = hits;
    }
});

test('all 15 zones can be cleared with the default loadout and normal player input', () => {
    const run = newRun();
    const visited = new Set();
    const bosses = new Set();
    while (run.status === 'playing' && run.time < 360) {
        const hazard = run.objects.find(o => HAZARDS.includes(o.kind) && o.d > 0);
        visited.add(run.zone);
        if (run.boss) {
            bosses.add(run.zone);
            act(run,'shoot');
            if (run.incoming.some(o => o.d < 4 && o.d > 0)) act(run,'spin');
        } else if (hazard && hazard.d < pace(run) * .44 && !run.player.jumps) {
            act(run,'jump');
        }
        tick(run);
    }
    assert.equal(run.status, 'won');
    assert.equal(visited.size, 15);
    assert.equal(bosses.size, 4);
    assert.ok(run.rings > 100);
    const finish = run.time;
    advance(run,1);
    assert.equal(run.time, finish);
});

test('game over stops collisions and a fresh attempt at that zone starts clean', () => {
    const run = newRun('classic','ring',2);
    advance(run, 22);
    assert.equal(run.status, 'lost');
    assert.equal(run.lives,0);
    const retry = newRun(run.skin, run.shot, run.zone);
    assert.equal(retry.lives,3);
    assert.equal(retry.zone,2);
    assert.equal(retry.incoming.length,0);
    assert.equal(retry.time,0);
});
