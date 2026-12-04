(function (root) {
  "use strict";
  const WIDTH = 900, HEIGHT = 700, TOTAL = 480, RADIUS = 2.6;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function random(seed) {
    let n = seed >>> 0;
    return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
  }
  const PATTERNS = [
    { name:"Canopy switchback", brief:"Reverse the flow through three alternating passages.", tap:[185], gates:[[695,265],[200,440],[680,610]] },
    { name:"The vine fork", brief:"Choose a branch, then cross back to the thirsty cheetah.", tap:[450], gates:[[195,265],[665,440],[430,610]], forks:true },
    { name:"Monkey teamwork", brief:"Catch both streams and merge them before the first passage.", tap:[175,725], gates:[[450,270],[690,440],[250,610]] },
    { name:"Bamboo steps", brief:"Build a descending chain. Short drops carry water farther.", tap:[145], gates:[[345,235],[560,420],[730,610]] },
    { name:"Needle vines", brief:"Four narrow openings. Leave room for falling water to turn.", tap:[720], gates:[[485,225],[270,380],[490,500],[200,610]], narrow:true },
    { name:"Tangled branches", brief:"Work around hanging branches. Every opening counts.", tap:[170], gates:[[720,240],[470,380],[690,500],[260,610]], baffles:true },
    { name:"The last leap", brief:"The cheetah is off to one side. Save a stroke for the final transfer.", tap:[700], gates:[[200,290],[650,520]], cup:450 },
    { name:"Wild crossings", brief:"Uneven drops and a choice of openings. Plan the whole route.", tap:[450], gates:[[220,200],[580,370],[320,510],[690,610]], forks:true }
  ];
  function getLevel(index) {
    index = Math.max(0, Math.floor(index));
    const rng=random(index*7919+4351), tricky=(index+1)%20===0;
    const kind=tricky?8:index%PATTERNS.length;
    const pattern=tricky?{name:"Jungle gauntlet",brief:"Five precision turns. Recover 96% with almost no spare ink.",tap:[185],gates:[[700,205],[220,310],[640,410],[280,510],[690,610]]}:PATTERNS[kind];
    const mirror=Math.floor(index/8)%2===1, shift=(rng()-.5)*22;
    const convert=x=>mirror?WIDTH-x-shift:x+shift;
    const sources=pattern.tap.map(convert), gates=[], rocks=[];
    const width=tricky?56:pattern.narrow?66:Math.max(70,88-Math.floor(index/16)*2);
    pattern.gates.forEach(([gx,gy],i)=>{
      const x=convert(gx+(rng()-.5)*16),y=gy+(i===pattern.gates.length-1?0:(rng()-.5)*10);
      const openings=[x];
      if(pattern.forks && i===0)openings.push(convert(900-gx));
      openings.sort((a,b)=>a-b);
      const gate={x,y,width,openings};gates.push(gate);
      let left=38;
      for(const hole of openings){rocks.push([left,y,hole-width/2-left,15]);left=hole+width/2;}
      rocks.push([left,y,WIDTH-38-left,15]);
    });
    const cup={x:pattern.cup?convert(pattern.cup):gates.at(-1).x,y:650,width:tricky?62:pattern.narrow?68:80,height:44};
    const level={index,kind,name:pattern.name,brief:pattern.brief,tricky,sources,tap:sources[0],gates,rocks,cup,target:tricky?96:Math.min(94,92+Math.floor(index/24)),total:TOTAL,timeLimit:2400};
    const plan=referencePlan(level);
    level.ink=Math.ceil(length(plan)*(tricky?1.06:1.14));level.strokes=plan.length;
    if(pattern.baffles){
      plan.slice(0,-1).forEach(line=>{
        const a=line[0],b=line.at(-1),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2+22;
        const h=Math.min(37,b[1]-y-10);if(h>4)rocks.push([x-23,y,46,h]);
      });
    }
    return level;
  }
  // Kept separate from the UI: these routes validate procedural solvability.
  function referencePlan(level) {
    const lines=[];
    level.sources.forEach(source=>{
      const g=level.gates[0],d=Math.sign(g.x-source)||1;
      lines.push([[source-d*36,95],[g.x-d*40,g.y-24]]);
    });
    for(let i=1;i<level.gates.length;i++){
      const a=level.gates[i-1],b=level.gates[i],d=Math.sign(b.x-a.x)||1;
      lines.push([[a.x-d*85,a.y+33],[b.x-d*40,b.y-24]]);
    }
    const last=level.gates.at(-1);
    if(Math.abs(level.cup.x-last.x)>50){
      const d=Math.sign(level.cup.x-last.x);
      lines.push([[last.x-d*85,last.y+33],[level.cup.x-d*40,level.cup.y-24]]);
    }
    return lines;
  }
  function segments(lines) {
    return lines.flatMap(line => line.slice(1).map((b, i) => ({ ax: line[i][0], ay: line[i][1], bx: b[0], by: b[1] })));
  }
  function length(lines) {
    return segments(lines).reduce((s, e) => s + Math.hypot(e.bx - e.ax, e.by - e.ay), 0);
  }
  function allowedPoint(level, x, y) {
    if (!Number.isFinite(x + y) || x < 42 || x > WIDTH - 42 || y < 72 || y > 640) return false;
    return !level.rocks.some(([rx, ry, w, h]) => x >= rx - 5 && x <= rx + w + 5 && y >= ry - 5 && y <= ry + h + 5);
  }
  function allowedSegment(level, a, b) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.max(1, Math.ceil(d / 3));
    for (let i = 0; i <= steps; i++) if (!allowedPoint(level, a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps)) return false;
    return true;
  }
  function create(level, lines) {
    return { level, edges: segments(lines), particles: [], spawned: 0, filled: 0, lost: 0, t: 0, active: 0, done: false };
  }
  function collide(p, edge) {
    if (p.x < Math.min(edge.ax,edge.bx)-6 || p.x > Math.max(edge.ax,edge.bx)+6 ||
        p.y < Math.min(edge.ay,edge.by)-6 || p.y > Math.max(edge.ay,edge.by)+6) return false;
    const dx = edge.bx - edge.ax, dy = edge.by - edge.ay, len = dx * dx + dy * dy;
    if (!len) return;
    const t = clamp(((p.x - edge.ax) * dx + (p.y - edge.ay) * dy) / len, 0, 1);
    const x = edge.ax + t * dx, y = edge.ay + t * dy, ox = p.x - x, oy = p.y - y, d = Math.hypot(ox, oy);
    const r = RADIUS + 2.5;
    if (d < r && d > .00001) {
      const nx = ox / d, ny = oy / d, v = p.vx * nx + p.vy * ny;
      p.x = x + nx * r; p.y = y + ny * r;
      if (v < 0) { p.vx -= v * nx; p.vy -= v * ny; }
      const drag = !p.supported && v < -.3 ? .18 : .998; p.vx *= drag; p.vy *= drag; return true;
    }
  }
  function step(s) {
    if (s.done) return;
    s.t++;
    // Dense samples are reconstructed into one liquid surface by the renderer.
    if (s.spawned < TOTAL && s.t <= TOTAL / 2) {
      for (let n = 0; n < 2; n++) {
        const id = s.spawned++, source = s.level.sources[id % s.level.sources.length];
        s.particles.push({ id, x: source + Math.sin(id * 2.39) * 4, y: 60 + n * 2,
          px: source, py: 60, source: id % s.level.sources.length, vx: Math.sin(id * 1.73) * .06, vy: 1, gate: 0, done: false });
      }
    }
    s.active = 0;
    for (const p of s.particles) {
      if (p.done) continue;
      p.px = p.x; p.py = p.y;
      for (let sub = 0; sub < 3; sub++) {
        p.vx = clamp(p.vx * .996, -2.2, 2.2); p.vy = Math.min(4, p.vy + .085);
        p.x += p.vx; p.y += p.vy;
        let supported = false; for (const edge of s.edges) supported = collide(p, edge) || supported; p.supported = supported;
        const gate = s.level.gates[p.gate];
        if (gate && p.y >= gate.y) {
          if (gate.openings.some(x => Math.abs(p.x-x) <= gate.width/2-RADIUS)) p.gate++;
          else { p.done = true; s.lost++; break; }
        }
        if (s.level.rocks.some(([x,y,w,h]) => p.x>x-RADIUS && p.x<x+w+RADIUS && p.y>y-RADIUS && p.y<y+h+RADIUS)) { p.done=true; s.lost++; break; }
        const cup = s.level.cup;
        if (p.y >= cup.y) {
          p.done = true;
          if (p.gate === s.level.gates.length && Math.abs(p.x - cup.x) < cup.width / 2 - RADIUS) s.filled++;
          else s.lost++;
          break;
        }
        if (p.x < 38 || p.x > WIDTH - 38 || p.y > HEIGHT) { p.done = true; s.lost++; break; }
      }
      if (!p.done) s.active++;
    }
    s.done = (s.spawned === TOTAL && s.active === 0) || s.t >= s.level.timeLimit;
  }
  root.PourPhysics = { WIDTH, HEIGHT, TOTAL, getLevel, create, step, length, allowedPoint, allowedSegment, referencePlan };
})(typeof module !== "undefined" ? module.exports : globalThis);
