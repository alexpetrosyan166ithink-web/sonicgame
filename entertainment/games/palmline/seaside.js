import { T, PI, sin, cos, group, tile, box, mesh, rod, shade } from './mesh.js'

const sailcloth = new T.MeshLambertMaterial({side:T.DoubleSide})
function sail(g,base,top,width,color) {
  const geo = new T.PlaneGeometry(1,1,5,5)
  const {position:p,uv} = geo.attributes
  for (let i=0;i<p.count;i++) {
    const u=uv.getX(i), v=uv.getY(i)
    p.setXYZ(i, .58*sin(PI*u)*(1-v), base+(top-base)*v+.28*u, u*width*(1-v))
  }
  geo.computeVertexNormals()
  tile(mesh(g,geo,sailcloth),1,1,color)
}

const hull = new T.Shape()
hull.moveTo(0,4.55)
hull.quadraticCurveTo(1.85,2.1,1.14,-3.38)
hull.quadraticCurveTo(0,-3.69,-1.14,-3.38)
hull.quadraticCurveTo(-1.85,2.1,0,4.55)
const body = new T.ExtrudeGeometry(hull,{depth:.64,bevelSize:.14,bevelThickness:.15,bevelSegments:2})
const trim = new T.ExtrudeGeometry(hull,{depth:.135,bevelEnabled:false})

export function sailboat(g,x,z,i) {
  const boat = group(g,x,-.41,z)
  boat.rotation.y = sin(i*65)*.98
  boat.scale.setScalar(.86+.21*sin(i*37))
  const accent = [0x117284,0xe45f48,0x394e79][Math.abs(i)%3]
  mesh(boat,body,0xfff6db,0,-.06,0).rotation.x=-PI/2
  const band = mesh(boat,trim,accent,0,.29,0)
  band.rotation.x=-PI/2
  band.scale.set(1.16,1.045,1)
  box(boat,0xe4d7b8,0,.8,0,1.91,.29,3.45)
  box(boat,0x24485b,0,1.09,0,1.78,.42,2.94)
  box(boat,0xffedd4,0,1.31,0,1.91,.12,3.1)
  for (const side of [-1,1]) {
    for (const p of [-2.7,-.7,1.3])
      rod(boat,0xc8d6dc,[1.12*side,.65,p],[1.12*side,1.14,p],.028)
    rod(boat,0xc8d6dc,[1.12*side,1.14,-2.7],[1.12*side,1.14,1.32],.028)
    rod(boat,0x929ba4,[0,1,side*3.56],[0,9,0],.025)
  }
  rod(boat,0xe5dabc,[0,.6,0],[0,9.12,0],.064,.038)
  rod(boat,0xe0b46b,[0,1.73,0],[0,2.03,3.21],.057)
  sail(boat,1.78,8.89,3.12,0xfff0d7)
  sail(boat,1.45,7.33,-3.28,accent)
}

export function sunshade(g,m,x,z,i) {
  const shadeColor = i%2 ? 0xff593c : 0x008f9d
  const umbrella = group(g,x,.146,z)
  rod(umbrella,0x896039,[0,0,0],[0,2.78,0],.046)
  for (let j=0;j<12;j++) {
    const a = j*PI/6
    const cloth = new T.CylinderGeometry(.042,1.92,.76,4,1,true,a,PI/6)
    tile(mesh(umbrella,cloth,sailcloth,0,2.39,0),1,1,j%2 ? shadeColor : 0xffeed2)
    rod(umbrella,0xccb99d,[0,2.72,0],[1.92*sin(a),2.0,1.92*cos(a)],.017)
  }
  shade(umbrella,0,.009,0,5.2,4.2)
  for (const k of [-1,1]) {
    const chair = group(umbrella,.24,0,k*1.14)
    chair.rotation.y = k*.14
    for (const side of [-1,1]) {
      const depth = side*.39
      rod(chair,0x754528,[-.49,0,depth],[.89,.37,depth],.045)
      rod(chair,0x754528,[.7,0,depth],[-.59,.37,depth],.045)
      rod(chair,0x986138,[-1.11,1.03,depth],[-.42,.37,depth],.045)
    }
    tile(box(chair,m.linen,.31,.383,0,1.56,.126,.76),1,1,0xffeccc)
    tile(box(chair,m.linen,-.78,.742,0,.96,.14,.76),1,1,0xffeccc).rotation.z=-.78
    box(chair,shadeColor,.72,.452,0,.52,.033,.795)
    tile(box(chair,m.linen,-.9,1.007,0,.24,.14,.66),1,1,shadeColor).rotation.z=-.78
    shade(chair,0,.012,0,3.2,1.42)
  }
}

// Two moving frequencies break up the sky reflection. Near the beach,
// lighter water and a thin broken foam line follow the shoreline.
export function surf(sea,m) {
  const clock={value:0}
  sea.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,{tide:clock,night:m.night})
    shader.vertexShader = 'varying vec3 seaPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n seaPos=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader = 'uniform float tide; uniform float night; varying vec3 seaPos;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      if(cameraPosition.y>seaPos.y){
        float ripple = texture2D(bumpMap,vBumpMapUv*.45).x;
        float chop = texture2D(bumpMap,vBumpMapUv*.7 + vec2(tide*.027,.21)).x;
        float shallow = 1.-smoothstep(207.,225.,seaPos.x);
        float wave = sin(tide*2.31+seaPos.z*.65+ripple*5.);
        float foam = 1.-smoothstep(.14,.84,abs(seaPos.x-208.4-ripple*1.41-wave*.66));
        float streak = smoothstep(1.32,1.79,ripple+chop);
        vec3 lagoon = mix(vec3(.002,.142,.236),vec3(.025,.485,.442),shallow);
        lagoon *= .52+.44*ripple+.16*wave;
        lagoon += vec3(1.,.82,.53)*streak*.82 + foam*(.16+.46*chop);
        outgoingLight = outgoingLight*.45 + lagoon*(.81-.68*night);
      }
      #include <opaque_fragment>`)
  }
  return time => clock.value=time
}
