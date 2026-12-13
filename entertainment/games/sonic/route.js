// Course distance follows the road, including the full circumference of each loop.
const TAU = Math.PI * 2;
export function createRoute(length, zone = 0, arena = false) {
    const hills = arena ? [] : [
        [12, 42, 3.2 + zone % 3 * .4],
        [82, 44, 4.1 + zone % 4 * .25],
        [140, 34, 3.8],
        [202, 28, 2.8]
    ].filter(([start, width]) => start + width <= length - 7);
    let extra = 0;
    const loops = arena ? [] : [64, 184].filter(at => at + 18 < length).map(at => {
        const radius = 5.4 + zone % 3 * .25;
        const loop = { at, radius, start: at + extra, length: TAU * radius };
        extra += loop.length;
        loop.end = loop.start + loop.length;
        return loop;
    });
    return { hills, loops, length: length + extra, arena };
}
export function pathDistance(forward, route) {
    return forward + route.loops.reduce((sum, loop) => sum + (forward >= loop.at ? loop.length : 0), 0);
}
export function routeFrame(distance, route) {
    let forward = distance, focus = 0;
    for (const loop of route.loops) {
        const gap = distance < loop.start ? loop.start - distance : Math.max(0, distance - loop.end);
        const blend = Math.max(0, 1 - gap / 18);
        focus = Math.max(focus, blend * blend * (3 - 2 * blend));
        if (distance >= loop.start && distance < loop.end) {
            const angle = (distance - loop.start) / loop.radius;
            return { forward: loop.at + loop.radius * Math.sin(angle),
                y: loop.radius * (1 - Math.cos(angle)), angle, loop: true, focus: 1 };
        }
        if (distance >= loop.end) forward -= loop.length;
    }
    let y = 0, slope = 0;
    for (const [start, width, height] of route.hills) {
        const t = (forward - start) / width;
        if (t > 0 && t < 1) {
            y += height * Math.sin(t * Math.PI) ** 2;
            slope += height * Math.PI / width * Math.sin(t * TAU);
        }
    }
    return { forward, y, angle: Math.atan(slope), loop: false, focus };
}
export function routePoint(run, lane, height, ahead = 0) {
    const f = routeFrame(run.distance + ahead, run.route);
    return { x: lane, y: f.y + height * Math.cos(f.angle),
        z: run.ground.forward - f.forward + height * Math.sin(f.angle), angle: f.angle };
}
export function sceneryOffset(travel, speed, index, period = 120) {
    const span = period * 3;
    return ((travel * speed + index * period) % span + span) % span - period;
}
