import { T, mesh } from './geometry.js';
import { HDRLoader } from '../reef-rover/vendor/HDRLoader.js';

// Use the same daylight for the sky, reflected highlights and ambient illumination.
export async function loadSurfaces() {
    const loader = new T.TextureLoader();
    async function map(file) {
        const tex = await loader.loadAsync('./art/' + file + '.jpg');
        tex.wrapS = tex.wrapT = T.RepeatWrapping;
        if (file.endsWith('_diff')) tex.colorSpace = T.SRGBColorSpace;
        tex.anisotropy = 4;
        return tex;
    }
    const [sky, grass, blades, rock, face] = await Promise.all([
        new HDRLoader().loadAsync('../reef-rover/art/surfaces/daylight.hdr'),
        map('grass_ground_diff'), map('grass_ground_nor_gl'),
        map('cliff_side_diff'), map('cliff_side_nor_gl')
    ]);
    sky.mapping = T.EquirectangularReflectionMapping;
    function surface(pair, x, y, strength) {
        const [diffuse,normal] = pair.map(t => {
            const result = t.clone();
            result.repeat.set(x,y);
            return result;
        });
        return new T.MeshStandardMaterial({
            map: diffuse, normalMap: normal, normalScale: new T.Vector2(strength,strength), roughness: .9
        });
    }
    return {
        sky,
        grass: surface([grass,blades],2.6,2.6,.54),
        road: surface([grass,blades],2,6,.44),
        cliffs: surface([rock,face],3.6,1.1,.98)
    };
}

// The sun lobe, cloud reflections and distance haze share a sky on the dome and sea.
const atmosphere = `
    uniform sampler2D daylight;
    uniform vec3 tint;
    const vec3 sunDir = vec3(-.543, .676, .498);
    vec3 cloudSky(vec3 dir) {
        vec2 uv = vec2(atan(dir.z,dir.x)*.159155+.82,asin(clamp(dir.y*.73+.16,0.,1.))*.31831+.5);
        vec3 hdr = texture2D(daylight, vec2(fract(uv.x),uv.y)).rgb;
        vec3 sky = hdr / (hdr + vec3(.78,.58,.42));
        return mix(sky, sky * tint, .86);
    }`;

export function ocean(scene, daylight) {
    const uniforms = {
        daylight: {value:daylight}, tint:{value:new T.Color()}, time:{value:0},
        water:{value:new T.Color()}, mist:{value:scene.fog.color}, menu:{value:1},
        hazeNear:{value:20}, hazeFar:{value:86}
    };
    const vertex = `
        varying vec3 point;
        void main() {
            point = (modelMatrix*vec4(position,1.)).xyz;
            gl_Position = projectionMatrix*viewMatrix*vec4(point,1.);
        }`;
    const sky = new T.ShaderMaterial({
        uniforms, side:T.BackSide, depthWrite:false, vertexShader:vertex,
        fragmentShader: atmosphere+`
            uniform vec3 mist;
            varying vec3 point;
            void main(){
                vec3 ray = normalize(point-cameraPosition);
                vec3 color = cloudSky(ray);
                color = mix(mist,color,smoothstep(-.08,.095,ray.y));
                gl_FragColor = vec4(color,1.);
                #include <colorspace_fragment>
            }`
    });
    const dome = mesh(scene,new T.SphereGeometry(115,32,18),sky,0,0,0);
    dome.renderOrder = -4;
    const water = new T.ShaderMaterial({
        uniforms,vertexShader:`
            uniform float time;
            varying vec3 point;
            void main() {
                point = (modelMatrix*vec4(position,1.)).xyz;
                point.y += .085*sin(dot(point.xz,vec2(.42,.71))+time*.91)
                         + .045*sin(dot(point.xz,vec2(-.83,.34))-time*1.23);
                gl_Position = projectionMatrix*viewMatrix*vec4(point,1.);
            }`,fragmentShader:atmosphere+`
            varying vec3 point;
            uniform vec3 mist, water;
            uniform float time, menu, hazeNear, hazeFar;
            // Directional wave slopes. Ripples break up the sky and the sun's reflection.
            vec2 swell(vec2 p, vec2 dir, float rate, float speed) {
                return dir*cos(dot(dir,p)*rate + time*speed + sin(p.y*1.8-time)*.51);
            }
            void main() {
                vec2 p = point.xz;
                vec2 slope = .065*swell(p,vec2(.63,.74),1.37,1.2)
                           + .057*swell(p,vec2(-.43,.91),3.68,1.67)
                           + .046*swell(p,vec2(.93,.27),6.48,-2.13)
                           + .05*swell(p,vec2(.09,.98),11.2,2.42)
                           + .021*swell(p,vec2(-.54,.87),26.,-3.1);
                slope -= .085*vec2(.42,.71)*cos(dot(p,vec2(.42,.71))+time*.91)
                       + .045*vec2(-.83,.34)*cos(dot(p,vec2(-.83,.34))-time*1.23);
                vec3 normal = normalize(vec3(slope.x,1.,slope.y));
                vec3 eye = normalize(cameraPosition-point);
                vec3 reflected = reflect(-eye,normal);
                float fresnel = .055 + .91*pow(1.-max(0.,dot(eye,normal)),5.);
                vec3 sky = cloudSky(reflected);
                float shallow = .5+.5*sin(p.x*.29+sin(p.y*.4)+slope.y*2.);
                float caustic = pow(max(0.,1.-abs(slope.x*3.+slope.y*1.5)),12.);
                vec3 sea = water*(.32+.25*shallow) + vec3(.012,.235,.132)*shallow + .06*caustic;
                vec3 color = mix(sea,sky,fresnel);
                float glint = max(dot(reflected,normalize(vec3(.22,.32,-1.))),0.);
                color += vec3(1.,.89,.61)*(2.6*pow(glint,460.)+.16*pow(glint,24.));
                // Thin broken foam follows the island or the running causeway.
                float shore = mix(abs(p.x)-5.415,length(p)-2.17,menu);
                float wash = .07*sin(p.x*3.1+p.y*2.6-time*1.4)+.035*sin(p.y*9.+time);
                float edge = (shore-.13-wash)/.17;
                float band = exp(-edge*edge);
                float flecks = smoothstep(-.55,.8,sin(p.x*28.+time)*sin(p.y*23.-time*.6));
                float crest = pow(max(0.,sin(shore*8.-time*1.5+wash*2.)),8.);
                float foam = band*(.22+.5*flecks)+.2*crest*exp(-max(0.,shore)*2.8);
                color = mix(color,vec3(.77,.92,.87),clamp(foam,0.,.78));
                color = mix(color,mist,smoothstep(hazeNear,hazeFar,distance(cameraPosition,point)));
                gl_FragColor=vec4(color,1.);
                #include <colorspace_fragment>
            }`
    });
    mesh(scene,new T.PlaneGeometry(200,200,160,160),water,0,-2.54,0).rotation.x = -Math.PI / 2;
    return { ...uniforms, dome };
}
