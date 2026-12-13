// Derived meshes. Attribution and modifications are described in credits.html.
import {glow} from './city.js?v=5';
import * as T from './three.js';
const meshes=new Map();
export async function loadDetails(){
 const r=await fetch('geometry.bin');
 if(!r.ok)throw Error('3D загвар татагдсангүй');
 const a=await r.arrayBuffer(),reader=new DataView(a);
 for(let at=0;at<a.byteLength;){
  const id=reader.getUint32(at,true),n=reader.getUint32(at+4,true),count=reader.getUint32(at+8,true);at+=12;
  const points=Float32Array.from(new Int16Array(a,at,n*3),x=>x/10500);at+=n*6;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(points,3));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(a,at,count),1));at+=count*2;
  geo.computeVertexNormals();meshes.set(id,geo)
 }
}
export function face(){return meshes.get(99)}
export function concept(environment){
 const g=new T.Group(),wheels=[],flares=[];
 const part=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness,envMap:environment,envMapIntensity:1.15,side:T.DoubleSide});
 const paint=new T.MeshPhysicalMaterial({color:0xc51c26,metalness:.54,roughness:.23,clearcoat:1,clearcoatRoughness:.13,envMap:environment,envMapIntensity:1.32,side:T.DoubleSide});
 const rim=part(0x909599,.92,.21),dark=part(0x11151c,.48,.4),window=part(0x132736,.65,.085);
 const mats={1:window,2:part(0x121318,.31,.52),5:rim,6:part(0x822014,.1,.56),10:dark,11:paint,12:part(0xd2472c,.43,.4),13:new T.MeshBasicMaterial({color:0xff2323}),14:new T.MeshBasicMaterial({color:0xe6faff}),15:rim,16:paint,17:rim,18:part(0x121317,.03,.79),19:part(0x111217,.07,.71),20:rim,21:part(0x626a76,.75,.28)};
 for(let [i,geometry] of meshes){
  if(i>=16)continue;
  const m=new T.Mesh(geometry,mats[i]);m.castShadow=true;g.add(m)
 }
 for(let x of [-1,1])for(let z of [-1.486,1.314]){
  const wheel=new T.Group();wheel.position.set(x*.977,.384,z);wheel.scale.x=-x;
  for(let i=16;i<=21;i++){
   const m=new T.Mesh(meshes.get(i),mats[i]);m.position.set(.9755,-.384,1.4857);wheel.add(m)
  }
  wheels.push(wheel);g.add(wheel)
 }
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=132;
 let c=canvas.getContext('2d');c.fillStyle='#f3f3ec';c.fillRect(0,0,512,132);c.fillStyle='#0c1219';c.font='bold 90px Arial';c.fillText('0400 УБА',57,99,440);
 for(let i=0;i<3;i++){c.fillStyle=i===1?'#286fcc':'#d7252a';c.fillRect(9+i*12,35,12,62)}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const plate=new T.Mesh(new T.PlaneGeometry(.52,.133),new T.MeshBasicMaterial({map:tex}));plate.position.set(0,.282,1.902);g.add(plate);
 const strip=new T.CatmullRomCurve3([[-1,.753,1.786],[-.86,.713,1.865],[-.52,.69,1.919],[0,.69,1.944],[.52,.69,1.919],[.86,.713,1.865],[1,.753,1.786]].map(v=>new T.Vector3(...v)));
 const socket=new T.Mesh(new T.TubeGeometry(strip,32,.047,8),dark);g.add(socket);
 const tail=new T.Mesh(new T.TubeGeometry(strip,32,.021,8),new T.MeshBasicMaterial({color:0xff281c}));tail.position.z=.04;g.add(tail);
 for(let k of [-1,1])flares.push(glow(g,k*.773,.72,2.01,1.26,0xff1a09,.52));
 plate.position.set(0,.481,1.956);
 const taxi=new T.Group();taxi.visible=false;g.add(taxi);
 const sign=new T.Mesh(new T.BoxGeometry(.66,.186,.236),new T.MeshBasicMaterial({color:0xffc445}));
 sign.position.set(0,1.233,.06);taxi.add(sign);
 for(let i=-3;i<=3;i++){
  const tile=new T.Mesh(new T.BoxGeometry(.072,.074,.24),dark);tile.position.set(i*.079,1.233+(i%2?.04:-.04),.06);taxi.add(tile)
 }
 g.userData={body:paint,wheels,flares,taxi,tail};return g
}
