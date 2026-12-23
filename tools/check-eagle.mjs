// Check both eagle sculptures headlessly: closed wings, and feet on the mount.
import { build } from "esbuild";
const result = await build({
  stdin: {
    resolveDir: process.cwd() + "/src",
    loader: "ts",
    contents: `
import * as T from "three"
import {eagle} from "./eagle"
import {scene} from "./core"
function check(ok,msg){if(!ok)throw Error(msg)}
eagle(-88.36,17.1,-4,23.2)
const bird=scene.children[0].geometry, attr=bird.getAttribute("position"),idx=bird.index.array
let longest=0
for(let i=0;i<idx.length;i+=3)for(let k=0;k<3;k++){
 const a=idx[i+k],b=idx[i+(k+1)%3]
 longest=Math.max(longest,Math.abs(attr.getZ(a)-attr.getZ(b)))
}
check(longest<.1,"Wing scanline seam")
scene.clear()
eagle(0,43.32,-68.8,8.35,true)
const minY=new T.Box3().setFromObject(scene.children[0]).min.y
check(minY>40.68&&minY<40.71,"Feet missed mounting plate")
for(const piece of scene.children.slice(1)){
 let bb=new T.Box3().setFromObject(piece)
 check(bb.min.y>=39.99999,"Mount penetrates roof")
 const a=piece.geometry.attributes.position,f=piece.geometry.index.array
 for(let i=0;i<f.length;i+=3){
 check([0,1,2].some(k=>a.getY(f[i+k])+piece.position.y>40.001),"Coplanar cap")
 }
}
console.log("eagles ok",JSON.stringify({maxFacadeTriangleSpan:longest,roofFootY:minY}))
`,
  },
  write: false,
  bundle: true,
  platform: "node",
  plugins: [
    {
      name: "materials",
      setup(b) {
        b.onLoad({ filter: /materials\.ts$/ }, () => ({
          contents:
            'import * as T from "three";export const std=()=>new T.MeshStandardMaterial(),bronze=std(),iron=std(),asphalt=std(),stone=std(),chalk=std(),paving=std()',
        }));
      },
    },
  ],
});
Function(result.outputFiles[0].text)();
