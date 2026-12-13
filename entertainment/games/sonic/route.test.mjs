import { test } from 'node:test';
import assert from 'node:assert/strict';
import { routeFrame, routePoint, sceneryOffset } from './route.js';
import { newRun, tick, act, ZONES, course, HAZARDS } from './runner.js';

test('hills and loops join without a position or surface-normal jump', () => {
    for (const [zone, spec] of ZONES.entries()) {
        if (spec.boss) continue;
        const { route, objects, length } = course(zone);
        assert.ok(route.hills.length >= 2 && route.loops.length >= 1);
        for (const loop of route.loops) {
            for (const d of [loop.start,loop.end]) {
                const a=routeFrame(d-.0001,route),b=routeFrame(d+.0001,route);
                assert.ok(Math.hypot(a.forward-b.forward,a.y-b.y)<.001);
                assert.ok(Math.abs(Math.cos(a.angle)-Math.cos(b.angle))<.001);
                assert.ok(Math.abs(Math.sin(a.angle)-Math.sin(b.angle))<.001);
            }
            const top=routeFrame(loop.start+loop.length/2,route);
            assert.ok(top.y>10 && Math.cos(top.angle)<-.999);
            assert.equal(objects.some(o=>o.d>loop.start&&o.d<loop.end),false,'Loop is free of hazards and bonuses');
        }
        assert.equal(routeFrame(0,route).y,0);
        assert.equal(routeFrame(length,route).y,0);
    }
});
test('Sonic completes a full loop, stays on the inner surface and returns to normal controls', () => {
    const run=newRun();
    const loop=run.route.loops[0];
    let sawInverted=false;
    while(run.distance<loop.end+1){
        const hazard=run.objects.find(o=>HAZARDS.includes(o.kind)&&o.d>0);
        if(hazard&&hazard.d<5&&!run.player.jumps)act(run,'jump');
        tick(run);
        if(run.ground.loop){
            const before=run.player.vy;
            act(run,'jump');
            assert.equal(run.player.vy,before,'Jump cannot detach Sonic halfway through a loop');
            const body=routePoint(run,0,.756);
            const centreZ=run.ground.forward-loop.at;
            assert.ok(Math.abs(Math.hypot(body.z-centreZ,body.y-loop.radius)-(loop.radius-.756))<1e-6);
            if(Math.cos(run.ground.angle)<-.95)sawInverted=true;
        }
        assert.equal(run.status,'playing');
        assert.ok(run.time<20);
    }
    assert.ok(sawInverted);
    assert.equal(run.ground.loop,false);
    act(run,'jump');
    assert.ok(run.player.vy>0);
});
test('scenery follows travelled distance and the near layer moves faster', () => {
    const near=sceneryOffset(30,.48,1)-sceneryOffset(10,.48,1);
    const far=sceneryOffset(30,.18,1)-sceneryOffset(10,.18,1);
    assert.ok(near>far&&far>0);
    for(const travel of [-10,0,110,500,2000]){
        const positions=[0,1,2].map(i=>sceneryOffset(travel,.48,i)).sort((a,b)=>a-b);
        assert.ok(Math.abs(positions[1]-positions[0]-120)<1e-6);
        assert.ok(Math.abs(positions[2]-positions[1]-120)<1e-6);
    }
});
test('each Sonic boss launches its own projectile and keeps a flat arena', () => {
    const attacks=new Set();
    for(const [zone,spec] of ZONES.entries()){
        if(!spec.boss)continue;
        const run=newRun('classic','ring',zone);
        for(let i=0;i<175;i++)tick(run);
        assert.ok(run.incoming.length);
        attacks.add(run.incoming[0].machine);
        assert.equal(run.ground.y,0);
        assert.equal(run.ground.loop,false);
        assert.ok(Number.isFinite(run.boss.y));
    }
    assert.equal(attacks.size,4);
});
