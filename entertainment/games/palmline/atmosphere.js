import { T, put, canvas, sin } from './mesh.js'

// Match the panorama's low ocean horizon. Fade out the texture seam due south.
export function atmosphere(scene,m) {
  const sky = put(scene,new T.Mesh(new T.SphereGeometry(710,32,16),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,uniforms:{panorama:{value:m.sky},night:m.night},
    vertexShader:`
      varying vec3 dir;
      void main() {
        dir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 dir;
      uniform sampler2D panorama;
      uniform float night;
      void main() {
        vec3 n = normalize(dir);
        float u = fract(.5+atan(n.x,-n.z)/6.283185+.028);
        float v = clamp(.209+asin(n.y)*.63,.214,.996);
        vec3 c = texture2D(panorama,vec2(u,v)).rgb;
        float t = smoothstep(0.,.47,n.y);
        vec3 haze = mix(vec3(1.,.45,.24),vec3(.007,.075,.27),t);
        c = mix(haze,c,smoothstep(.0,.052,min(u,1.-u))*(1.-smoothstep(.88,.99,n.y)));
        c += .13*vec3(1.,.42,.07)*exp(-18.*length(vec2((u-.5)*2.,v-.23)));
        float cloud = dot(c,vec3(.34,.5,.16));
        vec3 darkSky = mix(vec3(.057,.06,.156),vec3(.005,.01,.048),t) + cloud*vec3(.139,.066,.168);
        vec2 grid = vec2(u*1300.,n.y*220.);
        float seed = fract(sin(dot(floor(grid),vec2(512.3,74.1)))*4915.);
        float stars = seed>.988 ? (1.-smoothstep(.01,.2,length(fract(grid)-.5)))*t*(seed-.988)*60. : 0.;
        float moon = distance(n,normalize(vec3(-.41,.366,-1.)));
        c = mix(c,darkSky,night);
        c += smoothstep(.35,1.,night)*(vec3(stars)+vec3(.66,.79,1.)*(.35*exp(-30.*moon)+1.-smoothstep(.024,.027,moon)));
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })))
  sky.layers.enable(1)
  sky.renderOrder = 9
  const probe = canvas(1024,512,(c,w,h) => {
    const img = m.sky.image
    c.drawImage(img,0,0,img.width,img.height*.79,0,0,w,h/2)
    c.fillStyle = '#33303c'
    c.fillRect(0,h/2,w,h/2)
    for (let j=0;j<35;j++) {
      const top = 206 + 40*sin(j*19)
      c.drawImage(m['tower'+(j%3)].map.image, j*31,top,27,260-top)
      c.drawImage(m['shop'+(j%4)].map.image, j*31,251,27,12)
    }
  })
  probe.mapping = T.EquirectangularReflectionMapping
  scene.environment = probe
  return sky
}

// Tint individual panes using the window spacing of each facade texture.
export function windows(m) {
  for (let i=0;i<4;i++) {
    const mat = m['tower'+i]
    mat.onBeforeCompile = shader => {
      shader.uniforms.night = m.night
      shader.uniforms.panes = {value:new T.Vector3([7,2,4,4][i],[.46,.362,.302,.203][i],[.39,.282,.327,.255][i])}
      shader.fragmentShader = 'uniform float night; uniform vec3 panes;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        {
          vec2 cell = vMapUv * vec2(panes.x,4.);
          vec2 dist = abs(fract(cell)-.5);
          float seed = fract(sin(dot(floor(cell),vec2(17.43,77.29)))*4532.7);
          float pane = 1.-smoothstep(.9,1.,max(dist.x/panes.y,dist.y/panes.z));
          vec3 light = seed>.89 ? vec3(.26,.57,.85) : vec3(.98,.53,.17);
          outgoingLight += pane*light*step(.61,seed)*(.1+1.25*diffuseColor.g)*smoothstep(.04+seed*.2,.65+seed*.2,night);
        }
        #include <opaque_fragment>`)
    }
  }
}

// A small planar reflection pass includes the skyline and lit shop fronts.
// Roads only belong to the main camera so the target never samples itself.
export function reflections(scene,renderer,m) {
  const buffer = new T.WebGLRenderTarget(512,288)
  const mirror = new T.PerspectiveCamera()
  mirror.layers.set(1)
  const aim = new T.Vector3(), transform = new T.Matrix4(), strength = {value:1}
  const reflect = new Set([m.bark,m.neon,m.tube])
  for (let i=0;i<4;i++) {
    reflect.add(m['tower'+i])
    reflect.add(m['shop'+i])
  }
  scene.traverse(o => {
    if (o.isLight || reflect.has(o.material)) o.layers.enable(1)
    const mat = o.material
    if (!mat?.userData.road) return
    mat.onBeforeCompile = shader => {
      Object.assign(shader.uniforms,{streetView:{value:buffer.texture},projector:{value:transform},night:m.night,strength})
      shader.vertexShader = 'varying vec3 streetPos;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n streetPos=(modelMatrix*vec4(position,1.)).xyz;')
      shader.fragmentShader = `
        uniform sampler2D streetView;
        uniform mat4 projector;
        uniform float night;
        uniform float strength;
        varying vec3 streetPos;
      ` + shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(strength>0.) {
          vec4 proj = projector * vec4(streetPos,1.);
          vec2 coord = proj.xy/proj.w*.5+.5;
          float fresnel = 1.-abs(normalize(cameraPosition-streetPos).y);
          float grit = texture2D(map, vMapUv*1.92).r;
          float ripples = sin(streetPos.x*1.29+sin(streetPos.z*1.83))*.32;
          float puddle = smoothstep(-.3,1.,ripples+cos(streetPos.z*.87+streetPos.x*.44));
          coord.y += clamp((grit-.09)*.32,-.022,.024);
          vec3 reflected = texture2D(streetView,coord).rgb;
          float wet = mix(.025,.17,puddle)+night*.08;
          outgoingLight = mix(outgoingLight,reflected,wet*fresnel*fresnel);
        }
        #include <opaque_fragment>`)
    }
  })
  let age=1,ready=false
  const lastPosition=new T.Vector3()
  return (camera,enabled,dt=0,rate=30) => {
    strength.value = Number(enabled)
    age+=Math.max(0,dt)
    if (!enabled) {ready=false;return}
    if(ready&&age<1/rate&&camera.position.distanceToSquared(lastPosition)<25)return
    age=0;ready=true;lastPosition.copy(camera.position)
    camera.getWorldDirection(aim)
    mirror.position.copy(camera.position)
    mirror.position.y *= -1
    aim.y *= -1
    mirror.lookAt(aim.add(mirror.position))
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.updateMatrixWorld()
    transform.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(buffer)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(null)
    renderer.shadowMap.autoUpdate = true
  }
}

// One draw call for lamp halos. Depth testing keeps lights behind buildings hidden.
export function halos(scene,points,m) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const material = new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{night:m.night},
    vertexShader:`
      varying float opacity;
      void main() {
        vec4 p = modelViewMatrix*vec4(position,1.);
        opacity = 1.-smoothstep(40.,145.,-p.z);
        gl_Position = projectionMatrix*p;
        gl_PointSize = clamp(1840./-p.z,3.,208.);
      }`,
    fragmentShader:`
      varying float opacity;
      uniform float night;
      void main() {
        float d = length(gl_PointCoord-.5)*2.;
        float halo = pow(max(0.,1.-d),3.)*.44 + .91*exp(-d*17.);
        gl_FragColor=vec4(1.,.67,.34,opacity*halo*night);
      }`
  })
  const pointsMesh = put(scene,new T.Points(geometry,material))
  pointsMesh.layers.enable(1)
  return pointsMesh
}
