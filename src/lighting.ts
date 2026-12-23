import { fireTime, irradiance } from "./pyro";
import { probe } from "./radiance";
import * as T from "three";
import { scene, V } from "./core";
import { paving, led, lamp, warm, office } from "./materials";
import { amberMat, haloMat, poolMat } from "./roof";
const sun = new T.DirectionalLight(),
  hemi = new T.HemisphereLight(),
  skyUniforms = {
    topColor: { value: new T.Color() },
    horizon: { value: new T.Color() },
    sunDir: { value: V() },
    glare: { value: new T.Color() },
    night: { value: 0 },
  };
const sky = new T.Mesh(
  new T.SphereGeometry(1540, 48, 28),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
 varying vec3 dir;
 void main(){dir=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}
 `,
    fragmentShader: `
 varying vec3 dir;
 uniform vec3 topColor,horizon,sunDir,glare;
 uniform float night;
 float hash(vec2 p){return fract(sin(dot(p,vec2(12.412,72.813)))*43752.245);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(dir);float h=max(0.,d.y);
 vec3 c=mix(horizon,topColor,smoothstep(0.,.98,pow(h,.54)));
 float sun=max(dot(d,sunDir),0.);
 vec2 uv=d.xz/(h+.054)*vec2(3.2,5.7);
 float f=.48*noise(uv)+.26*noise(uv*2.13)+.14*noise(uv*4.41)+.08*noise(uv*9.)+.04*noise(uv*17.);
 c=mix(c,horizon*1.12,smoothstep(.52,.92,f)*smoothstep(.0,.13,h)*.82);
 c+=glare*(.38*pow(sun,9.)+1.3*pow(sun,186.)+7.*pow(sun,1120.)+18.*smoothstep(.99991,.99999,sun));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  }),
);
// Drawn last, at the far plane: only pixels the scene leaves open run the clouds.
sky.renderOrder = 10;
const settings = [
  [0x4277b4, 0xfff0e2, 0xffd7b6, 3.24, 0.93, 1.0, -0.94, 0.48, -0.42, 0],
  [0x142447, 0x43516b, 0xa7bef8, 0.32, 0.49, 1.09, 0.36, 0.72, -0.74, 1],
];
// Per-tier rendering cost that does not depend on the canvas size.
export function detail(renderer: T.WebGLRenderer, q: number) {
  fine.value = q > 0;
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    for (const t of Object.values(o.material))
      if (t instanceof T.CanvasTexture && t.anisotropy !== (q ? 8 : 2)) {
        t.anisotropy = q ? 8 : 2;
        t.needsUpdate = true;
      }
  });
  const size = Math.min(
    [1024, 2048, 4096][q],
    renderer.capabilities.maxTextureSize,
  );
  if (sun.shadow.mapSize.x === size) return;
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
  sun.shadow.mapSize.set(size, size);
  renderer.shadowMap.needsUpdate = true;
}
export function setupLight(renderer: T.WebGLRenderer) {
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.castShadow = true;
  sun.shadow.normalBias = 0.052;
  sun.shadow.bias = -0.000068;
  Object.assign(sun.shadow.camera, {
    left: -178,
    right: 178,
    bottom: -178,
    top: 178,
    near: 15,
    far: 760,
  });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sky, sun, hemi);
  // Analytic soft light spill keeps the many luminaire groups in one shading pass.
  lightSurfaces(scene);
}
// Even wash of the shared facade and promenade lamps. September turns it down
// so that its own lamps at the feet read as pools of light.
export const wash = { value: 1 };
const lit = new WeakSet<T.Material>();
export function lightSurfaces(group: T.Object3D) {
  group.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      !o.material.isMeshStandardMaterial ||
      lit.has(o.material)
    )
      return;
    const m = o.material as T.MeshStandardMaterial;
    lit.add(m);
    m.onBeforeCompile = (shader) => {
      if (m.userData.westStone) {
        shader.uniforms.uRest = { value: paving.map };
        shader.fragmentShader =
          "uniform sampler2D uRest;\n" +
          shader.fragmentShader.replace(
            "#include <map_fragment>",
            `
          vec2 plazaUv=vec2(vSite.z+25.,vSite.x+209.)/128.;
          vec2 border=min(plazaUv,1.-plazaUv);
          float blend=smoothstep(.002,.067,min(border.x,border.y));
          vec4 tile=texture2D(uRest,vSite.xz/8.)*vec4(.70,.66,.63,1.);
          diffuseColor*=mix(tile,texture2D(map,plazaUv),blend);`,
          );
        shader.vertexShader = shader.vertexShader.replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
         vBumpMapUv=vec2(position.z+25.,position.x+209.)/128.;`,
        );
      }
      shader.uniforms.uFire = fireTime;
      shader.uniforms.uPool = irradiance;
      shader.uniforms.uFine = fine;
      shader.uniforms.uNight = skyUniforms.night;
      shader.uniforms.uWash = wash;
      shader.vertexShader =
        "varying vec3 vSite;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `#include <project_vertex>
 vSite=(modelMatrix*
 #ifdef USE_INSTANCING
 instanceMatrix*
 #endif
 vec4(transformed,1.)).xyz;`,
        );
      shader.fragmentShader =
        "varying vec3 vSite; uniform float uNight,uFire,uWash; uniform bool uFine; uniform sampler2D uPool;\n" +
        shader.fragmentShader
          .replace("#include <shadowmap_pars_fragment>", shadows)
          .replace("#include <normal_fragment_maps>", bumps)
          .replace(
            "#include <opaque_fragment>",
            `
 vec2 q=abs(vSite.xz+vec2(0.,4.))-vec2(41.,62.);
 float r=length(max(q,0.))+min(max(q.x,q.y),0.);
 float outside=smoothstep(35.,42.,r);
 float bowl=(1.-smoothstep(27.,41.,r))*(1.-smoothstep(37.,40.,vSite.y));
 vec3 N=inverseTransformDirection(normal,viewMatrix);
 float top=max(0.,N.y);
 float glassMask=step(.3,metalness)*(1.-step(.33,metalness))*(1.-step(.21,roughness));
 float floorWash=exp(-.09*abs(vSite.x+95.))*exp(-.38*abs(vSite.y))*(1.-smoothstep(44.,59.,abs(vSite.z+4.)));
 float ao=1.-.49*exp(-abs(r-50.)*.44)*exp(-abs(vSite.y)*2.)-.36*exp(-abs(r-43.)*.43)*exp(-abs(vSite.y-5.3)*1.6);
 outgoingLight*=ao;
 outgoingLight*=1.-.33*bowl*smoothstep(-3.,14.,r);
 outgoingLight*=1.-.29*outside*exp(-abs(r-42.)*.38)*(1.-smoothstep(8.,11.,vSite.y));
 outgoingLight*=1.-.21*exp(-abs(r-42.)*.64)*smoothstep(11.,25.,vSite.y);
 outgoingLight*=1.-.27*(1.-smoothstep(34.,38.,r))*smoothstep(32.,36.,vSite.y)*(1.-top);
 outgoingLight*=1.-.18*floorWash;

 if(vSite.y<.09&&r>41.){
 float edge=1.-.29*exp(-abs(r-50.)*.15);
 outgoingLight*=edge;
 }
 if(metalness>.30&&metalness<.33&&roughness<.20){
 vec3 ray=reflect(normalize(vSite-cameraPosition),inverseTransformDirection(normal,viewMatrix));
 float t=atan(ray.x,ray.z)*16.;
 float bld=.07+fract(sin(floor(t)*13.54)*821.)*.17;
 float f=1.-smoothstep(bld-.014,bld+.014,ray.y);
 float windows=step(.53,fract(t*5.))*step(.57,fract(ray.y*44.))*(.21+.53*fract(sin(floor(t*5.)*62.+floor(ray.y*44.)*37.)*459.));
 vec3 reflection=mix(vec3(.26,.37,.49),vec3(.055,.058,.062)+windows*vec3(.09,.076,.065),f);
 outgoingLight+=reflection*mix(.265,.049,uNight);
 }
 float h=vSite.y;
 if(uNight>0.){
 float lampFactor=1.-.64*metalness;
 float roadPool=pow(abs(cos((vSite.z+vSite.x*.35)*.183)),4.);
 vec3 accent=vec3(1.,.67,.35);
 // Street, facade and plaza lamps reach the outside only.
 if(outside>0.){
 float plaza=smoothstep(-166.,-110.,vSite.x)*(1.-smoothstep(-99.,-86.,vSite.x))*(1.-smoothstep(36.,83.,abs(vSite.z)));
 float pool=plaza*.32;
 float spill=exp(-abs(r-44.)*.097)*(1.-smoothstep(28.,42.,h))*outside;
 float underneath=exp(-abs(vSite.x+90.)*.27)*exp(-abs(h-2.2)*.36)*(1.-smoothstep(42.,57.,abs(vSite.z+4.)));
 float bay=mix(vSite.z+4.,vSite.x,smoothstep(0.,.75,abs(N.z)));
 float uplight=pow(abs(cos((bay+4.134)*.38)),6.);
 float wallWash=spill*(.24+.58*uplight)*(1.-.88*glassMask)*(.42+.74*exp(-abs(h-9.)*.097));
 float walkway=outside*exp(-abs(r-49.)*.29)*exp(-abs(h-5.)*.46);
 float promenade=exp(-.054*abs(vSite.x+148.+vSite.z*.748))*smoothstep(62.,81.,r)*(1.-smoothstep(2.,6.,h));
 float street=(.15+.5*roadPool)*promenade+.32*exp(-.14*abs(vSite.x-99.))*(.48+.38*cos(vSite.z*.49))*(1.-smoothstep(1.,5.,h));
 float groundPool=outside*(1.-smoothstep(.15,4.,h));
 float terrace=uNight*(pool+uWash*(wallWash+.38*walkway)+street+.08*groundPool+.36*floorWash);
 outgoingLight+=diffuseColor.rgb*accent*terrace*(1.-.57*glassMask);
 outgoingLight+=accent*uNight*(underneath*(.06+diffuseColor.r*.83)*(.85+.28*cos(vSite.z*1.36))+.15*walkway*glassMask);
 outgoingLight+=vec3(1.,.80,.51)*uNight*exp(-.43*abs(h-14.))*outside*exp(-.21*abs(r-42.))*glassMask*(.10+.08*cos(vSite.z*2.7+vSite.x*1.8));
 float downlight=exp(-.094*abs(r-50.))*exp(-.18*abs(h-3.))*(.5+.5*pow(abs(sin((vSite.z+vSite.x)*.51)),6.));
 outgoingLight+=uNight*vec3(1.,.65,.32)*diffuseColor.rgb*downlight*.7*uWash;
 float ledge=exp(-abs(vSite.x+90.)*.31)*exp(-abs(vSite.y-18.)*.145)*(1.-smoothstep(7.,15.,abs(vSite.z+4.)));
 outgoingLight+=uNight*ledge*vec3(1.,.78,.44)*metalness*1.61*diffuseColor.rgb*(.28+max(0.,dot(N,normalize(vec3(-.84,-.61,-.4)))));
 outgoingLight+=diffuseColor.rgb*uNight*vec3(1.,.78,.53)*(.064+.09*roadPool)*smoothstep(69.,100.,r)*(1.-smoothstep(1.,12.,h));
 }
 // Floodlighting stays inside the bowl.
 if(bowl>0.){
 float turfLight=(1.03+.16*cos(vSite.z*.063)*cos(vSite.x*.07))*(1.-.56*smoothstep(2.,21.,r));
 float flood=(.075+1.08*turfLight)*uNight*lampFactor;
 float bounce=.28+.64*top+.25*max(0.,dot(N,normalize(vec3(-vSite.x,35.-h,-vSite.z)+.0001)));
 outgoingLight+=diffuseColor.rgb*bowl*vec3(1.,.969,.927)*flood*bounce;
 float seatWash=.5+.5*cos((vSite.x+vSite.z)*.57);
 outgoingLight+=vec3(1.,.62,.28)*uNight*seatWash*exp(-.65*abs(h-13.))*(1.-smoothstep(26.,35.,r))*smoothstep(12.,16.,r)*.078;
 }
 if(h>29.){
 outgoingLight+=vec3(1.,.84,.58)*uNight*.16*exp(-abs(r+2.)*.26)*smoothstep(31.,39.,h);
 outgoingLight+=diffuseColor.rgb*(1.-smoothstep(24.,36.,r))*smoothstep(29.,35.,h)*(.13+.14*roadPool)*uNight;
 outgoingLight+=vec3(1.,.62,.26)*uNight*.45*metalness*exp(-abs(vSite.z+68.8)*.7)*smoothstep(40.,41.,h)*diffuseColor.rgb;
 }
 if(roughness>.47&&roughness<.49&&metalness>.05&&metalness<.07)outgoingLight+=vec3(.009,.011,.014)*(.24+.76*top)*uNight;
 }
 if(uFire>=0. && abs(vSite.x)<100. && abs(vSite.z)<115. && h<40.08){
 vec2 pool=texture2D(uPool,vSite.xz/256.+.5).rg;
 float pulse=.95+.083*sin(12.*uFire+vSite.x*.34)+.05*sin(uFire*20.+vSite.z*.79);
 float wash=(pool.r*1.76+pool.g*.53)*pulse*(1.-smoothstep(27.,40.,h));
 float roofGlow=(1.-smoothstep(37.,49.,r))*smoothstep(26.,35.,h)*(.14+.34*pool.g)*(1.-.94*top);
 outgoingLight+=vec3(1.,.026,.007)*(wash*(diffuseColor.r+.125+.27*metalness)+roofGlow*(.31+diffuseColor.r));
 }
 #include <opaque_fragment>
 `,
          );
      // The uplight pattern swings between x and z with the normal, which would
      // stripe a slim round member. September's steel takes its average instead.
      // The columns and pedestals also catch the lamps at their feet.
      if (m.userData.slim)
        shader.fragmentShader = shader.fragmentShader
          .replace("pow(abs(cos((bay+4.134)*.38)),6.)", ".31")
          .replace("if(uFire>=0.", "if(false")
          .replace(
            "#include <opaque_fragment>",
            `outgoingLight+=uNight*vec3(1.,.72,.42)*(.16+diffuseColor.rgb)*exp(-.3*max(0.,h-5.6));
            #include <opaque_fragment>`,
          );
      // The upper tubes also catch the orange line behind them. It shows only from
      // where one can see into the fold, as a concealed lamp does.
      if (m.userData.raker)
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <color_fragment>", "")
          .replace(
            "#include <opaque_fragment>",
            `outgoingLight+=uNight*${orange}*1.15*smoothstep(.1,1.,dot(N,normalize(vColor*2.-1.)));
            #include <opaque_fragment>`,
          );
      // Behind September's glazing lies a warm room 5 m deep on every floor. The
      // view ray finds its lit ceiling, back wall or floor, so it shifts with
      // the eye like a real one.
      if (m.userData.lobby)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          // Only from outside: the quads face the pitch.
          `if(uNight>0.&&!gl_FrontFacing){
          float low=h<14.?5.1:14.3+5.5*floor((h-14.3)/5.5);
          float high=low+(h<14.?4.5:4.9);
          vec3 eye=normalize(vSite-cameraPosition);
          float wall=5./max(.08,-dot(eye,N));
          float slab=eye.y>0.?(high-h)/max(.001,eye.y):(h-low)/max(.001,-eye.y);
          vec3 hit=vSite+eye*min(wall,slab);
          float u=dot(hit,cross(vec3(0.,1.,0.),N));
          float room=slab<wall?(eye.y>0.?.42+1.5*step(.84,fract(u*.31)):.2)
          :(.24+.2*fract(sin(floor(u*.4)*91.7)*437.5))*(.5+(hit.y-low)/(high-low));
          outgoingLight+=uNight*vec3(1.,.66,.33)*pow(vColor.r,4.)*room*(h<14.?.8:1.3);
          }
          #include <opaque_fragment>`,
        );
      // September cloth takes the scene lights as they are by day. At night each
      // face is lit by its own concealed lamp: on the deck at every foot, in the
      // folds beside every nose. One extra attribute, so no added light sources.
      // Shared and December surfaces keep the original program.
      if (m.userData.membrane) {
        const screen = m.userData.membrane === "screen";
        // Large, steep, two-sided cloth needs more offset than the shared 5 cm.
        shader.vertexShader =
          "attribute vec4 lamp; attribute vec2 line; varying vec4 vLamp; varying vec2 vLine;\n" +
          shader.vertexShader.replace(
            "#include <shadowmap_vertex>",
            "vLamp=lamp; vLine=line;\n" +
              T.ShaderChunk.shadowmap_vertex.replace(
                "directionalLightShadows[ i ].shadowNormalBias",
                "directionalLightShadows[ i ].shadowNormalBias * 8.",
              ),
          );
        shader.fragmentShader = (
          "varying vec4 vLamp; varying vec2 vLine;\n" + shader.fragmentShader
        )
          .replace("float terrace=uNight*", "float terrace=0.*")
          // The warm low sun would turn the black cloth brown.
          .replace(
            "#include <aomap_fragment>",
            "#include <aomap_fragment>\nreflectedLight.directSpecular*=.3;\nif(diffuseColor.r<.2){reflectedLight.directDiffuse*=vec3(.5,.6,.8)*(.65+.35*uNight);reflectedLight.directSpecular*=mix(vec3(.2,.24,.34),vec3(1.),uNight);}",
          )
          // The roof hides floodlights and flares from the cloth outside it.
          .replace("float bowl=", "float bowl=0.*")
          .replace("if(uFire>=0.", "if(false")
          .replace(
            "#include <map_fragment>",
            // One mip softer, so the holes average out before they shimmer.
            screen
              ? "diffuseColor.a*=texture2D(map,vMapUv,.9).a;"
              : "#include <map_fragment>",
          )
          .replace(
            "#include <opaque_fragment>",
            ` 
        float reach=length(vLamp.xyz);
        float graze=dot(N,vLamp.xyz)/reach;
        float lampLight=${screen ? "0." : "vLamp.w*smoothstep(-.02,.06,graze)*(.5+graze)*170.*exp(-.06*reach)/(1.+reach*reach*.1)"};
        outgoingLight*=1.-.25*uNight;
        outgoingLight+=uNight*vec3(.0055,.0052,.0058);
        outgoingLight+=uNight*diffuseColor.rgb*(vec3(.9,.88,1.)*.05*(.4+top)+vec3(1.,.64,.29)*lampLight);
        // Concealed orange lines: a hot edge that falls off into a soft wash.
        float seam=vLine.y*(19.*exp(-2.8*max(0.,vLine.x-.3))+7.*exp(-.62*vLine.x))
        // Light grazing the coated cloth leaves it forwards, so the half that faces
        // the eye is the bright one.
        *(.2+.8*smoothstep(.35,.92,abs(dot(normal,normalize(vViewPosition)))));
        outgoingLight+=uNight*diffuseColor.rgb*${orange}*seam;
        ${
          screen
            ? `diffuseColor.a*=1.-.45*uNight;
        outgoingLight+=uNight*diffuseColor.rgb*vec3(1.,.82,.57)*1.15*exp(-.04*abs(h-15.));
        // The holes close up when the cloth is seen edge on.
        diffuseColor.a=1.-pow(1.-diffuseColor.a,1./max(.28,abs(dot(normal,normalize(vViewPosition)))));
        // The mesh scatters the amber lamp behind it into a halo round the point
        // where the eye sees the lamp.
        float off=length(cross(vLamp.xyz,normalize(vViewPosition)*mat3(viewMatrix)));
        float amber=uNight*vLamp.w*(.78*exp(-.27*off)+.22*exp(-4.*off*off));
        outgoingLight=mix(outgoingLight,vec3(1.,.36,.06)*(.5+3.5*amber*amber),amber);
        diffuseColor.a=mix(diffuseColor.a,1.,amber);`
            : ""
        }
        #include <opaque_fragment>`,
          );
      }
    };
  });
}
// Low skips bump detail and filters shadows with 4 samples instead of 16. Both
// are uniform branches, so changing the tier never recompiles a shader.
const fine = { value: true };
const orange = "vec3(1.,.31,.03)"; // September's concealed accent lines
const shadows = T.ShaderChunk.shadowmap_pars_fragment
  // No mipmaps here. An explicit level lets the GPU take the branches below.
  .replace("texture2D( depths, uv )", "textureLod( depths, uv, 0. )")
  .replace(
    `uv -= f * texelSize;
			shadow = (`,
    `uv -= f * texelSize;
			if ( ! uFine ) shadow = mix(
				mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( dx, 0. ), shadowCoord.z ), f.x ),
				mix( texture2DCompare( shadowMap, uv + vec2( 0., dy ), shadowCoord.z ), texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ), f.x ), f.y );
			else shadow = (`,
  );
const bumps = T.ShaderChunk.normal_fragment_maps.replace(
  "normal = perturbNormalArb",
  "if ( uFine ) normal = perturbNormalArb",
);
const skies: T.Texture[] = [];
export function time(renderer: T.WebGLRenderer, index: 0 | 1) {
  const [top, horizon, tone, power, ambient, exposure, x, y, z, n] =
    settings[index];
  const u = skyUniforms;
  sun.position.set(x, y, z).normalize().multiplyScalar(367);
  sun.color.set(tone);
  sun.intensity = power;
  hemi.color.set(n === 1 ? 0x9ab8e9 : 0xe1ecff);
  hemi.groundColor.set(n === 1 ? 0x66687c : 0xbbaea6);
  hemi.intensity = ambient;
  u.topColor.value.set(top);
  u.horizon.value.set(horizon);
  u.glare.value.set(tone).multiplyScalar(n === 1 ? 0.018 : 1);
  u.sunDir.value.copy(sun.position).normalize();
  u.night.value = n;
  scene.fog = new T.FogExp2(
    new T.Color(horizon).multiplyScalar(n === 1 ? 0.62 : 1),
    n === 1 ? 0.00123 : 0.00113,
  );
  led.color.set(0xffeed9).multiplyScalar(0.78 + 9 * n);
  lamp.color.set(0xffdead).multiplyScalar(0.7 + 6 * n);
  warm.color.set(0xffb965).multiplyScalar(0.29 + 3 * n);
  office.color.set(0xffdea6).multiplyScalar(0.19 + 1.69 * n);
  haloMat.visible = poolMat.visible = amberMat.visible = n === 1;
  renderer.toneMappingExposure = exposure;
  scene.environment = skies[index] ??= probe(
    u.topColor.value,
    u.horizon.value,
    u.sunDir.value,
    sun.color,
    n,
  );
  scene.environmentIntensity = n === 1 ? 0.4 : 0.61;
  renderer.shadowMap.needsUpdate = true;
}
