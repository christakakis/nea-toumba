import * as T from "three";
import { V, canvas, scene } from "./core";
import { chairs } from "./bowl";

// R is a narrow pool of light, G the softer reflected spill. Both are sampled
// in world space by the stadium materials, including instanced seat shells.
export const fireTime = { value: -1 },
  irradiance = { value: null as T.Texture | null };
const vertex = `
attribute vec3 origin;
attribute vec3 params;
varying vec3 v;
varying vec2 p;
uniform float clock;
void main(){
 float seed=params.x, power=params.y;
 float t=clock;
 float flick=.83+.11*sin(t*12.+seed)+.08*sin(t*(17.+power*5.)-seed*47.)+.1*sin(t*6.+seed*3.);
 vec3 pos=origin;
 p=position.xy*2.;
 #ifdef PLUME
 float age=fract(params.z+t*(.024+.012*power));
 float lift=age*age*.75+age*.25;
 float y=pos.y;
 pos.y+=lift*(57.+18.*power-y);
 float phase=seed+age*6.;
 vec2 roof=clamp(pos.xz,vec2(-27.,-46.),vec2(27.,46.));
 pos.xz=mix(pos.xz,roof,smoothstep(0.,max(.01,37.-y),pos.y-y));
 pos.xz+=vec2(sin(phase*1.1+t*.15),cos(phase*.74))*(.25+age*4.);
 pos.xz+=vec2(20.,4.)*max(0.,pos.y-40.)/32.;
 float size=(1.6+age*age*34.+age*12.)*(.74+.46*power);
 float rot=seed+t*.075+age;
 p=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*p;
 v=vec3(age,seed,smoothstep(0.,.065,age)*(1.-smoothstep(.68,1.,age)));
 #else
 float size=power*(6.8+2.7*flick);
 pos.y+=.08*sin(seed+clock*15.);
 v=vec3(power,seed,flick);
 #endif
 vec4 eye=modelViewMatrix*vec4(pos,1.);
 v.z*=smoothstep(.2,size*.48,-eye.z);
 eye.xy+=position.xy*size;
 gl_Position=projectionMatrix*eye;
}`;
const smoke = `
varying vec3 v;
varying vec2 p;
uniform float clock;
uniform sampler2D clouds;
uniform float density;
void main(){
 float r=dot(p,p);if(r>=1.)discard;
 vec2 u=p*.31+v.y*vec2(2.1,1.3);
 float f=texture2D(clouds,u+vec2(.01,-.025)*clock).r;
 float n=texture2D(clouds,u*1.87+vec2(f*.26,clock*.014)).r;
 float shape=smoothstep(.04,.87,f*.68+n*.59-r*.54);
 float a=shape*(1.-r)*v.z;
 vec3 colour=mix(vec3(1.,.19,.115),vec3(.92,.56,.52),smoothstep(.18,.67,v.x));
 colour=mix(colour,vec3(.62,.67,.75),smoothstep(.54,.82,v.x));
 gl_FragColor=vec4(colour*(.74+.55*n),a*density*(.77+.22*v.x));
}`;
const flame = `
varying vec3 v;
varying vec2 p;
uniform float clock;
void main(){
 float r=length(p); if(r>1.)discard;
 float halo=.65*exp(-r*5.)+.72*exp(-r*16.);
 vec2 uv=p*vec2(1.,.68);uv.x+=uv.y*.19*sin(clock*17.+v.y+uv.y*46.);
 float core=exp(-length(uv)*47.);
 float specks=0.;
 for(int i=0;i<4;i++){
 float k=float(i)*2.1+v.y;
 float a=fract(clock*1.57+k*1.49);
 vec2 pt=vec2(.076*sin(k*7.+a*2.)*a,.25*a);
 specks+=exp(-length((p-pt)*vec2(1.,.5))*182.)*(1.-a);
 }
 vec3 rgb=vec3(1.,.036,.009)*halo+vec3(2.,2.,1.5)*core+vec3(1.,.6,.18)*specks;
 gl_FragColor=vec4(rgb*v.x*v.z,1.);
}`;

function turbulence(random: () => number) {
  const n = 256,
    pixels = new Uint8Array(n * n);
  const grid = Float32Array.from({ length: n * n }, () => random());
  const sample = (x: number, y: number, d: number) =>
    grid[(x % d) + (y % d) * n];
  for (let i = 0; i < pixels.length; i++) {
    let value = 0;
    for (let d = 4; d <= 128; d *= 2) {
      const x = ((i % n) * d) / n,
        y = (Math.floor(i / n) * d) / n,
        a = Math.floor(x),
        b = Math.floor(y);
      const mix = T.MathUtils.lerp,
        fx = T.MathUtils.smoothstep(x - a, 0, 1),
        fy = T.MathUtils.smoothstep(y - b, 0, 1);
      value +=
        mix(
          mix(sample(a, b, d), sample(a + 1, b, d), fx),
          mix(sample(a, b + 1, d), sample(a + 1, b + 1, d), fx),
          fy,
        ) * Math.pow(4 / d, 0.76);
    }
    pixels[i] = T.MathUtils.clamp((value * 0.44 - 0.5) * 410 + 126, 0, 255);
  }
  const tex = new T.DataTexture(pixels, n, n, T.RedFormat);
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.generateMipmaps = true;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function atmosphere() {
  let seed = 1926;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const group = new T.Group();
  scene.add(group);
  group.visible = false;
  group.name = "Pyroshow";
  const gate: T.Vector3[] = [],
    rest: T.Vector3[] = [];
  for (const { far } of chairs) {
    for (let i = 0; i < far.count; i++) {
      const p = V().fromArray(far.instanceMatrix.array, i * 16 + 12);
      if (p.y < 24) (p.z < -58 && Math.abs(p.x) < 48 ? gate : rest).push(p);
    }
  }
  const sources: { p: T.Vector3; power: number }[] = [];
  for (let i = 0; i < 286; i++) {
    const pool = rand() < 0.61 ? gate : rest;
    const p = pool[Math.floor(rand() * pool.length)].clone();
    p.y += 1.2 + rand() * 0.63;
    sources.push({ p, power: 0.54 + rand() ** 1.5 * 0.95 });
  }
  const tex = canvas(768, 768, (c) => {
    c.fillStyle = "black";
    c.fillRect(0, 0, 768, 768);
    c.globalCompositeOperation = "lighter";
    for (const { p, power } of sources) {
      const x = 384 + p.x * 3,
        y = 384 - p.z * 3;
      for (const [radius, col] of [
        [15, "255,0,0"],
        [58, "0,55,0"],
      ] as const) {
        const g = c.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, "rgba(" + col + "," + Math.min(1, power) + ")");
        g.addColorStop(0.4, "rgba(" + col + "," + 0.34 * power + ")");
        g.addColorStop(1, "rgba(" + col + ",0)");
        c.fillStyle = g;
        c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
      }
    }
  });
  tex.colorSpace = T.NoColorSpace;
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  irradiance.value = tex;
  const density = { value: 0.45 },
    clouds = { value: turbulence(rand) };
  function batch(plume: boolean) {
    const g = new T.InstancedBufferGeometry(),
      quad = new T.PlaneGeometry();
    g.setIndex(quad.index);
    g.setAttribute("position", quad.attributes.position);
    const pos: number[] = [],
      params: number[] = [];
    for (let i = 0; i < (plume ? 6 : 1); i++)
      for (const { p, power } of sources) {
        pos.push(p.x, p.y, p.z);
        params.push(rand() * 73, power, rand());
      }
    g.setAttribute(
      "origin",
      new T.InstancedBufferAttribute(new Float32Array(pos), 3),
    );
    g.setAttribute(
      "params",
      new T.InstancedBufferAttribute(new Float32Array(params), 3),
    );
    g.instanceCount = pos.length / 3;
    const m = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: plume ? smoke : flame,
      defines: plume ? { PLUME: 1 } : {},
      uniforms: { clock: fireTime, clouds, density },
      depthWrite: false,
      transparent: true,
      blending: plume ? T.NormalBlending : T.AdditiveBlending,
    });
    const o = new T.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = plume ? 8 : 9;
    group.add(o);
    return g;
  }
  const plumes = batch(true);
  batch(false);
  return {
    group,
    plumes,
    enable(on: boolean) {
      group.visible = on;
      fireTime.value = on ? 0 : -1;
    },
    tick(dt: number, q: number) {
      if (!group.visible) return;
      fireTime.value += dt;
      plumes.instanceCount = sources.length * [1, 3, 6][q];
      density.value = [0.78, 0.5, 0.34][q];
    },
    dispose() {
      tex.dispose();
      clouds.value.dispose();
    },
  };
}
