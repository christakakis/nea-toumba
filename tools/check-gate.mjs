import fs from "node:fs";
import { build } from "esbuild";
// From the project root, run node tools/check-gate.mjs after npm ci.
// The production builders supply all tread triangles and seat transforms.
// Substitute materials and the glass railing to avoid needing a canvas in Node.
const read = (n) => fs.readFileSync("src/" + n + ".ts", "utf8");
const source = `
import {V,loop,Surface} from "./core"
import {buildGate,gateAudit} from "./gate4"
import {rise,depth} from "./terraces"
import {fanProfile} from "./fanwall"
import * as T from "three"
const row=${read("bowl").split("const row = ")[1].split("export const chairs")[0]}
const crown=Array.from({length:58},(_,r)=>row(r,rise(r,false,true),true))
const normal=Array.from({length:60},(_,r)=>row(r))
const treads=new Surface(), stairs=new Surface(), backs=new Surface()
const grouped=new Map()
buildGate(crown,normal,treads,stairs,backs,new Surface(),(j,p,yaw,white)=>{
 if(!grouped.has(p.y))grouped.set(p.y,[])
 grouped.get(p.y).push({p,yaw,white})
})
const tris=new Map()
for(let i=0;i<treads.idx.length;i+=3){
 let abc=treads.idx.slice(i,i+3).map(k=>V().fromArray(treads.pos,k*3))
 let h=abc[0].y
 if(!tris.has(h))tris.set(h,[])
 tris.get(h).push(new T.Triangle(...abc))
}
let min=Infinity,seats=0,unsupported=0,footOffTread=0,mismatches=0
for(let [h,row] of grouped){
 row.sort((a,b)=>a.p.x-b.p.x)
 for(let [i,{p,yaw,white}] of row.entries()){
  seats++
  if(i)min=Math.min(min,p.distanceTo(row[i-1].p))
  if(white!==row.at(-1-i).white)mismatches++
  if(!tris.get(h)?.some(t=>t.containsPoint(p)))unsupported++
  for(let sign of [-1,1]){
    let q=V(sign*.115,0,-.09).applyAxisAngle(V(0,1,0),yaw).add(p)
    if(!tris.get(h)?.some(t=>t.containsPoint(q)))footOffTread++
  }
 }
}
console.log(JSON.stringify({gateAudit,seats,min,unsupported,footOffTread,mismatches,roof:normal[47][8]}))
if (unsupported||footOffTread||mismatches||min<.448||seats!==gateAudit.centreSeats+gateAudit.wingSeats)throw Error("Gate 4 seat validation failed")
`;
const res = await build({
  stdin: { contents: source, resolveDir: process.cwd() + "/src", loader: "ts" },
  bundle: true,
  platform: "node",
  write: false,
  plugins: [
    {
      name: "headless",
      setup(build) {
        build.onLoad({ filter: /terraces.ts$/ }, () => ({
          contents:
            read("terraces").split("const laminated")[0] +
            "export function balustrade(){}",
          loader: "ts",
        }));
        build.onLoad({ filter: /materials.ts$/ }, () => ({
          contents:
            'import * as T from "three";export const std=()=>new T.MeshStandardMaterial(),glass=std(),iron=std(),steel=std(),bronze=std(),concrete=std(),stone=std(),warm=std()',
        }));
      },
    },
  ],
});
Function(res.outputFiles[0].text)();
