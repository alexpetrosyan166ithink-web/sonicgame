(function (root) {
  "use strict";
  const WIDTH = 900, HEIGHT = 700, TOTAL = 480, RADIUS = 2.6;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function random(seed) {
    let n = seed >>> 0;
    return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
  }
  const ROUTES = [
    ["Coconut bend", "One broad opening. Draw a gentle ramp toward the cheetah."],
    ["Low branch", "Make a long, easy slide over the low branch."],
    ["Lazy river", "Send the water one way, then bring it back."],
    ["Bamboo steps", "Join two roomy openings with a pair of ramps."],
    ["Monkey picnic", "Bring the two monkeys' streams together."],
    ["Forked canopy", "Choose an opening, then aim for your thirsty friend."],
    ["Leaf islands", "Find a way around the little hanging branches."],
    ["The cheetah hop", "The cheetah is beside the opening. Add a final ramp."],
    ["Forest crossing", "Cross the clearing in two short, easy slides."],
    ["Winding vines", "Three gentle turns with lots of room to draw."],
    ["Twin trails", "Two monkeys, two openings and one thirsty cheetah."],
    ["Open meadow", "Take either opening and make the final connection."]
  ];
  const PLACES=["Mango","Emerald","Sunlit","Fern","Orchid","Mossy","Palm","Banyan","Golden","Rainy","Hidden","Wild"];
  function routeKind(index) {
    // Deal a fresh shuffled set, rather than repeating the same eight boards.
    const batch=Math.floor(index/ROUTES.length);
    const deal=b=>{
      const shuffle=random(b*3571+9239),bag=ROUTES.map((_,i)=>i);
      for(let i=bag.length-1;i>0;i--){const j=Math.floor(shuffle()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
      // Begin with a single-ramp level for new players.
      if(b===0){const first=bag.indexOf(0);[bag[0],bag[first]]=[bag[first],bag[0]];}
      return bag;
    };
    const bag=deal(batch);
    if(batch>0&&bag[0]===deal(batch-1).at(-1))[bag[0],bag[1]]=[bag[1],bag[0]];
    return bag[index%ROUTES.length];
  }
  function getLevel(index) {
    index=Number.isSafeInteger(index)&&index>=0?index:0;
    const rng=random(index*7919+4351),between=(a,b)=>a+(b-a)*rng();
    const tricky=(index+1)%20===0,kind=tricky?12:routeKind(index);
    const mirror=rng()<.5,toX=x=>mirror?WIDTH-x:x;
    const left=between(185,265),right=between(635,715),middle=between(410,490);
    let sources=[left],specs=[],fork=false,islands=false,offset=false;
    switch(kind){
      case 0: specs=[[right,between(340,455)]];break;
      case 1: specs=[[right,between(475,535)]];break;
      case 2: specs=[[right,between(265,320)],[left+between(0,40),between(480,550)]];break;
      case 3: specs=[[middle,between(270,330)],[right,between(500,555)]];break;
      case 4: sources=[left,right];specs=[[middle,between(360,465)]];break;
      case 5: sources=[middle];specs=[[left,between(330,430)]];fork=true;break;
      case 6: specs=[[middle,between(275,330)],[right,between(490,550)]];islands=true;break;
      case 7: specs=[[right,between(300,420)]];offset=true;break;
      case 8: sources=[middle];specs=[[right,between(250,315)],[left,between(490,555)]];break;
      case 9: specs=[[right,between(225,260)],[left,between(375,410)],[right,between(530,565)]];break;
      case 10: sources=[left,right];specs=[[middle,between(270,330)],[right,between(500,550)]];break;
      case 11: sources=[middle];specs=[[left,between(270,340)],[right,between(500,560)]];fork=true;break;
      case 12: specs=[[right,between(225,255)],[left,between(375,410)],[right,between(535,570)]];break;
    }
    const gates=[],rocks=[];
    for(let i=0;i<specs.length;i++){
      const [gx,y]=specs[i],width=between(tricky?160:205,tricky?185:245);
      const openings=[toX(gx)];
      if(fork&&i===0)openings.push(toX(right));
      openings.sort((a,b)=>a-b);
      const gate={x:toX(gx),y,width,openings};gates.push(gate);
      let edge=38;
      for(const hole of openings){rocks.push([edge,y,hole-width/2-edge,15]);edge=hole+width/2;}
      rocks.push([edge,y,WIDTH-38-edge,15]);
    }
    sources=sources.map(toX);
    const cup={x:offset?toX(middle):gates.at(-1).x+between(-12,12),y:650,width:tricky?105:132,height:44};
    const theme=PLACES[Math.floor(rng()*PLACES.length)];
    const name=tricky?theme+" challenge":index===0?"First jungle sip":theme+" "+ROUTES[kind][0].toLowerCase();
    const brief=tricky?"A special three-turn trail. Catch 70% with generous ink.":ROUTES[kind][1];
    const level={index,kind,name,brief,tricky,sources,tap:sources[0],gates,rocks,cup,target:tricky?70:55,total:TOTAL,timeLimit:2400};
    const plan=referencePlan(level);
    level.ink=Math.max(2400,Math.ceil(length(plan)*10));
    level.strokes=Math.max(12,plan.length*4);
    if(islands){
      for(const line of plan){
        const [a,b]=line,lo=Math.min(a[0],b[0]),hi=Math.max(a[0],b[0]);
        const x=lo>160?lo-85:hi+85,y=(a[1]+b[1])/2;
        if(x>65&&x<835&&y+22<b[1])rocks.push([x-22,y,44,22]);
      }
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
  // Any open point in the visible jungle is a valid starting position.
  // Keep the full pencil width clear of branches, including fast pointer moves.
  function allowedPoint(level,x,y) {
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>WIDTH||y< -60||y>870)return false;
    return !level.rocks.some(([rx,ry,w,h])=>x>=rx-4&&x<=rx+w+4&&y>=ry-4&&y<=ry+h+4);
  }
  function crossesBranch(a,b,rock) {
    const min=[rock[0]-4,rock[1]-4],max=[rock[0]+rock[2]+4,rock[1]+rock[3]+4];
    let enter=0,leave=1;
    for(let axis=0;axis<2;axis++){
      const d=b[axis]-a[axis];
      if(Math.abs(d)<1e-9){if(a[axis]<min[axis]||a[axis]>max[axis])return false;}
      else{
        const t1=(min[axis]-a[axis])/d,t2=(max[axis]-a[axis])/d;
        enter=Math.max(enter,Math.min(t1,t2));leave=Math.min(leave,Math.max(t1,t2));
        if(enter>leave)return false;
      }
    }
    return true;
  }
  function allowedSegment(level,a,b) {
    return allowedPoint(level,...a)&&allowedPoint(level,...b)&&!level.rocks.some(r=>crossesBranch(a,b,r));
  }
  function create(level, lines) {
    return { level, edges: segments(lines), particles: [], spawned: 0, filled: 0, lost: 0, t: 0, lastFill: 0, lastMotion: 0, flowWatch: new Map(), active: 0, stalled: false, done: false };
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
      p.surfaceNX=nx;p.surfaceNY=ny;
      p.x = x + nx * r; p.y = y + ny * r;
      if (v < 0) { p.vx -= v * nx; p.vy -= v * ny; }
      const drag = !p.supported && v < -.3 ? .18 : .998; p.vx *= drag; p.vy *= drag; return true;
    }
  }
  function spreadWater(s) {
    // Nearby water must occupy space: a backed-up stream builds a small pool
    // instead of all 480 samples sitting at the same point behind a bump.
    const size=8,grid=new Map(),live=s.particles.filter(p=>!p.done);
    for(const p of live){
      p.pressureX=0;p.pressureY=0;
      const speed=Math.hypot(p.vx,p.vy);
      if(p.poolX===undefined||Math.hypot(p.x-p.poolX,p.y-p.poolY)>8){
        p.poolX=p.x;p.poolY=p.y;p.poolFrames=0;
      }else p.poolFrames++;
      p.compressed=p.poolFrames>=30;
      p.pooling=p.supported||speed<1.2||p.compressed;
      const key=Math.floor(p.x/size)+","+Math.floor(p.y/size);
      if(!grid.has(key))grid.set(key,[]);grid.get(key).push(p);
    }
    for(const p of live){
      const cx=Math.floor(p.x/size),cy=Math.floor(p.y/size);
      for(let gy=cy-1;gy<=cy+1;gy++)for(let gx=cx-1;gx<=cx+1;gx++){
        for(const q of grid.get(gx+","+gy)||[]){
          if(q.id<=p.id||!(p.pooling||q.pooling))continue;
          let dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);
          if(d>=size)continue;
          if(d<.01){dx=Math.sin(p.id*2.39);dy=1;d=Math.hypot(dx,dy);}
          // Pressure must overcome gravity from all three substeps. The old
          // weak spring let whole streams compress into hand-drawn corners.
          const force=(1-d/size)*(p.compressed||q.compressed?.4:.16);
          const fx=dx/d*force,fy=dy/d*force;
          p.pressureX+=fx;p.pressureY+=fy;q.pressureX-=fx;q.pressureY-=fy;
        }
      }
    }
    for(const p of live){
      const amount=Math.hypot(p.pressureX,p.pressureY),limit=p.compressed?1:.4,scale=amount>limit?limit/amount:1;
      p.vx+=p.pressureX*scale;p.vy+=p.pressureY*scale;
    }
  }
  function watchFlow(s) {
    // Watch each stream between openings. Individual samples can circulate in
    // a stationary puddle; that is not progress toward the cheetah.
    const regions=new Map();
    for(const p of s.particles){
      if(p.done)continue;
      const key=p.source+":"+p.gate;
      if(!regions.has(key))regions.set(key,{count:0,x:0,y:0,minX:p.x,maxX:p.x,minY:p.y,maxY:p.y});
      const r=regions.get(key);r.count++;r.x+=p.x;r.y+=p.y;
      r.minX=Math.min(r.minX,p.x);r.maxX=Math.max(r.maxX,p.x);
      r.minY=Math.min(r.minY,p.y);r.maxY=Math.max(r.maxY,p.y);
    }
    for(const [key,r] of regions){
      r.x/=r.count;r.y/=r.count;const before=s.flowWatch.get(key);
      if(!before||r.count!==before.count||Math.hypot(r.x-before.x,r.y-before.y)>3||
        r.minX<before.minX-4||r.maxX>before.maxX+4||r.minY<before.minY-4||r.maxY>before.maxY+4){
        s.lastMotion=s.t;s.flowWatch.set(key,r);
      }
    }
    for(const key of s.flowWatch.keys())if(!regions.has(key))s.flowWatch.delete(key);
  }
  function step(s) {
    if (s.done) return;
    s.t++;
    // Dense samples are reconstructed into one liquid surface by the renderer.
    if (s.spawned < TOTAL && s.t <= TOTAL / 2) {
      s.lastMotion=s.t;
      for (let n = 0; n < 2; n++) {
        const id = s.spawned++, source = s.level.sources[id % s.level.sources.length];
        s.particles.push({ id, x: source + Math.sin(id * 2.39) * 4, y: 60 + n * 2,
          px: source, py: 60, source: id % s.level.sources.length, vx: Math.sin(id * 1.73) * .06, vy: 1, gate: 0, done: false });
      }
    }
    spreadWater(s);
    s.active = 0;
    for (const p of s.particles) {
      if (p.done) continue;
      p.px = p.x; p.py = p.y;
      for (let sub = 0; sub < 3; sub++) {
        p.vx = clamp(p.vx * (p.supported ? .996 : .94), -2.2, 2.2); p.vy = Math.min(4, p.vy + .085);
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
          if (p.gate === s.level.gates.length && Math.abs(p.x - cup.x) < cup.width / 2 - RADIUS) {s.filled++;s.lastFill=s.t;}
          else s.lost++;
          break;
        }
        if (p.x < 38 || p.x > WIDTH - 38 || p.y > HEIGHT) { p.done = true; s.lost++; break; }
      }
      if (!p.done) s.active++;
      else s.lastMotion=s.t;
    }
    if(s.t%30===0)watchFlow(s);
    // A closed pocket should offer a retry once it settles. Conversely, a
    // pause in delivery must not freeze the other monkey's moving stream.
    s.stalled=s.spawned===TOTAL&&s.active>0&&s.t-s.lastMotion>=150;
    s.done = (s.spawned === TOTAL && s.active === 0) || s.stalled || s.t >= s.level.timeLimit;
  }
  root.PourPhysics = { WIDTH, HEIGHT, TOTAL, getLevel, create, step, length, allowedPoint, allowedSegment, referencePlan };
})(typeof module !== "undefined" ? module.exports : globalThis);
