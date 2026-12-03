import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const POSES = { up: [2.78, -2.78], side: [1.57, -1.57], down: [.12, -.12] };
const palette = { ink:0x263e39, mint:0x8bc4a7, cream:0xfff5dc, pink:0xeb927f, yellow:0xe9bd75, blue:0x899cab };
const mat = (color, roughness=.56) => new THREE.MeshStandardMaterial({color, roughness, metalness:.02});
const materials = Object.fromEntries(Object.entries(palette).map(([k,v])=>[k,mat(v)]));
const rounded = (w,h,d,r=.16)=>new RoundedBoxGeometry(w,h,d,4,r);
function add(parent,geo,material,x=0,y=0,z=0){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function ellipsoid(parent,material,x,y,z,sx,sy,sz){const m=add(parent,new THREE.SphereGeometry(1,24,16),material,x,y,z);m.scale.set(sx,sy,sz);return m;}
function stroke(parent,points,color,r=.025){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));return add(parent,new THREE.TubeGeometry(curve,24,r,8,false),color);}

function buildBip(){
 const root=new THREE.Group(), rig=new THREE.Group();root.add(rig);
 add(rig,rounded(1.05,.95,.78,.26),materials.cream,0,1.03,0);
 const faceRig=new THREE.Group();faceRig.position.set(0,1.99,0);rig.add(faceRig);
 add(faceRig,rounded(1.54,1.18,1.05,.29),materials.mint);
 add(faceRig,rounded(1.29,.89,.16,.22),mat(0xe4f0dc),0,-.015,.52);
 add(faceRig,rounded(1.06,.59,.12,.19),materials.ink,0,.03,.615);
 const eyeMat=mat(0xc3ebc6);eyeMat.emissive=new THREE.Color(0x80ba86);eyeMat.emissiveIntensity=.2;
 const eyes=[-.26,.26].map(x=>add(faceRig,rounded(.12,.22,.07,.055),eyeMat,x,.08,.699));
 const mouth=add(faceRig,rounded(.19,.035,.035,.015),eyeMat,0,-.13,.7);
 ellipsoid(faceRig,materials.pink,-.57,-.19,.61,.09,.04,.025);ellipsoid(faceRig,materials.pink,.57,-.19,.61,.09,.04,.025);
 add(faceRig,new THREE.CylinderGeometry(.035,.035,.3,12),materials.ink,0,.68,0);
 const antenna=ellipsoid(faceRig,materials.pink,0,.87,0,.12,.12,.12);
 [-1,1].forEach(s=>add(faceRig,new THREE.CylinderGeometry(.13,.13,.12,16),materials.yellow,s*.8,0,0).rotation.z=Math.PI/2);
 const arms=[1,-1].map(s=>{const p=new THREE.Group();p.position.set(s*.63,1.39,0);rig.add(p);ellipsoid(p,materials.mint,0,-.35,0,.15,.4,.18);ellipsoid(p,materials.cream,0,-.69,0,.19,.19,.19);return p;});
 const feet=[-1,1].map(s=>{add(rig,rounded(.21,.32,.28,.09),materials.mint,s*.28,.42,0);return add(rig,rounded(.45,.25,.57,.1),materials.mint,s*.29,.17,.1);});
 const badge=add(rig,new THREE.CylinderGeometry(.17,.17,.055,32),materials.mint,0,1.06,.41);badge.rotation.x=Math.PI/2;
 stroke(rig,[[-.08,1.07,.445],[-.015,1.005,.46],[.09,1.14,.445]],materials.cream,.023);
 return {root,rig,faceRig,eyes,mouth,arms,feet,antenna,angles:POSES.down.slice()};
}
function buildPlyukh(){
 const root=new THREE.Group(),rig=new THREE.Group();root.add(rig);
 ellipsoid(rig,materials.blue,0,1.04,0,.77,.94,.59);
 ellipsoid(rig,materials.cream,0,.97,.45,.58,.67,.2);
 const faceRig=new THREE.Group();faceRig.position.set(0,1.79,0);rig.add(faceRig);
 ellipsoid(faceRig,materials.blue,0,0,0,.78,.72,.63);
 ellipsoid(faceRig,materials.cream,-.23,-.06,.49,.33,.4,.19);
 ellipsoid(faceRig,materials.cream,.23,-.06,.49,.33,.4,.19);
 const eyes=[-.25,.25].map(x=>ellipsoid(faceRig,materials.ink,x,.055,.67,.059,.096,.037));
 eyes.forEach(e=>ellipsoid(e,mat(0xffffff),-.25,.34,.8,.29,.2,.17));
 const beak=add(faceRig,new THREE.ConeGeometry(.15,.24,4),materials.yellow,0,-.13,.76);beak.rotation.x=Math.PI/2;beak.rotation.z=Math.PI/4;
 ellipsoid(faceRig,materials.pink,-.46,-.13,.61,.1,.047,.03);ellipsoid(faceRig,materials.pink,.46,-.13,.61,.1,.047,.03);
 const tuft=ellipsoid(faceRig,materials.blue,-.06,.67,-.05,.1,.26,.1);tuft.rotation.z=-.4;
 const scarf=add(rig,new THREE.TorusGeometry(.55,.12,10,32),materials.pink,0,1.47,0);scarf.rotation.x=Math.PI/2;
 const tail=add(rig,rounded(.25,.55,.09,.07),materials.pink,.32,1.12,.62);tail.rotation.z=.2;
 for(let i=0;i<3;i++)add(rig,rounded(.035,.12,.04,.01),materials.cream,.24+i*.07,.86,.682);
 const arms=[1,-1].map(s=>{const p=new THREE.Group();p.position.set(s*.72,1.44,.18);rig.add(p);const wing=ellipsoid(p,materials.blue,s*.04,-.42,0,.2,.54,.16);wing.rotation.z=s*.1;return p;});
 const feet=[-1,1].map(s=>ellipsoid(rig,materials.yellow,s*.32,.16,.16,.3,.13,.39));
 return {root,rig,faceRig,eyes,mouth:beak,arms,feet,angles:POSES.down.slice()};
}

export class World{
 constructor(canvas){
  this.canvas=canvas;this.mode='hello';this.pose='down';this.bipAwake=false;this.speaking=null;this.liveAngles=null;this.dance=false;this.burst=0;
  this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.05;
  this.scene=new THREE.Scene();this.camera=new THREE.OrthographicCamera(-3,3,3,-3,.1,80);this.camera.position.set(3.2,3.8,10);this.camera.lookAt(0,1.1,0);
  const hemi=new THREE.HemisphereLight(0xfffaf0,0xb7c7a6,2.1);this.scene.add(hemi);
  const key=new THREE.DirectionalLight(0xfff2d5,3.2);key.position.set(-3,7,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-6;key.shadow.camera.right=6;key.shadow.camera.top=6;key.shadow.camera.bottom=-6;key.shadow.normalBias=.035;key.shadow.bias=-.0002;key.shadow.radius=4;this.scene.add(key);
  const fill=new THREE.DirectionalLight(0xe0f3ff,1.4);fill.position.set(4,3,-2);this.scene.add(fill);
  const platform=add(this.scene,new THREE.CylinderGeometry(3.1,3.15,.15,80),mat(0xe5e8cf),0,-.055,0);platform.receiveShadow=true;
  const rim=add(this.scene,new THREE.TorusGeometry(2.94,.014,6,100),mat(0xd0d8bc),0,.025,0);rim.rotation.x=Math.PI/2;
  const floor=add(this.scene,new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.1}),0,-.14,0);floor.rotation.x=-Math.PI/2;
  this.plyukh=buildPlyukh();this.bip=buildBip();this.plyukh.root.position.set(-1.18,.03,.15);this.bip.root.position.set(1.15,.03,0);this.bip.root.rotation.y=-.12;this.plyukh.root.rotation.y=.17;this.scene.add(this.plyukh.root,this.bip.root);
  this.decor=[];
  const orb=ellipsoid(this.scene,materials.yellow,-2.7,.19,.8,.19,.19,.19);this.decor.push(orb);
  const cube=add(this.scene,rounded(.32,.32,.32,.07),materials.pink,2.6,.18,.7);cube.rotation.y=.5;cube.rotation.z=.08;this.decor.push(cube);
  const arch=add(this.scene,new THREE.TorusGeometry(.22,.07,10,20,Math.PI),materials.mint,-2.1,.1,-1.5);arch.rotation.y=.3;
  for(let i=0;i<5;i++){const m=add(this.scene,new THREE.OctahedronGeometry(.07+i%2*.035),mat([0xedbf77,0xacc7a1,0xebaa97][i%3]),Math.sin(i*2.7)*2.8,2.5+Math.cos(i)*.45,-1.6);this.decor.push(m);}
  this.clock=new THREE.Clock();this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas.parentElement);this.resize();this.animate();
 }
 resize(){const {width,height}=this.canvas.getBoundingClientRect();if(!width||!height)return;this.renderer.setSize(width,height,false);const aspect=width/height;const h=this.mode==='learn'?4.4:aspect<.9?6.6:5.7;this.camera.left=-h*aspect/2;this.camera.right=h*aspect/2;this.camera.top=h/2;this.camera.bottom=-h/2;this.camera.updateProjectionMatrix();}
 setMode(mode){this.mode=mode;this.dance=mode==='dance'||mode==='finale';this.liveAngles=null;if(['learn','dance','work','finale'].includes(mode))this.bipAwake=true;else this.bipAwake=false;}
 setPose(pose){this.pose=pose;this.liveAngles=null;}
 setAngles(angles){if(angles?.length===2&&angles.every(Number.isFinite))this.liveAngles=angles;}
 wake(){this.bipAwake=true;this.burst=1;}
 animate(){requestAnimationFrame(()=>this.animate());const dt=Math.min(.15,this.clock.getDelta()||.016),t=this.clock.elapsedTime,blend=1-Math.exp(-11*dt);this.burst*=Math.exp(-2.4*dt);
  [this.plyukh,this.bip].forEach((c,i)=>{
   const awake=i===0||this.bipAwake;let target=POSES.down;
   if(this.mode==='learn'&&i===0)target=POSES[this.pose];
   if(this.mode==='learn'&&i===1&&this.liveAngles)target=this.liveAngles;
   if(this.mode==='dance')target=i===1?(this.liveAngles||POSES[this.pose]):POSES[this.pose];
   if(this.mode==='finale')target=POSES[['up','side','down','side'][Math.floor(t*1.6)%4]];
   if(this.mode==='hello'&&i===0)target=[Math.sin(t*2)*.25+2.3,-.15];
   if(this.mode==='wake'&&i===0)target=[.7,-.7];
   if(this.mode==='work')target=i===1?[1+Math.sin(t*2)*.55,-.7+Math.sin(t*2+.6)*.3]:[.1,-.8];
   // A broad Y keeps the penguin's raised flippers clear of its round head.
   if(i===0&&target===POSES.up)target=[2.28,-2.28];
   c.arms.forEach((a,j)=>{c.angles[j]+=(target[j]-c.angles[j])*blend;a.rotation.z=c.angles[j];});
   const groove=this.dance||this.trainingActive;
   const bounce=groove?.045*(1+Math.sin(t*Math.PI*4)):Math.sin(t*2+i)*.012;
   c.rig.position.y=awake?bounce+this.burst*Math.abs(Math.sin(t*12))*.18:0;
   c.rig.rotation.z=awake?(groove?Math.sin(t*Math.PI*2)*.06:Math.sin(t*1.2+i)*.015):.035;
   c.faceRig.rotation.z=awake?Math.sin(t*1.1+i)*.035:.08;
   c.faceRig.rotation.x=awake?0:.15;
   const blink=(Math.sin(t*1.3+i)>.994)? .1:1;
   c.eyes.forEach(e=>{e.scale.y=i===0?.096*(awake?blink:.1):awake?blink:.1;});
   if(i===0){c.mouth.scale.y=this.speaking==='plyukh'?1+Math.abs(Math.sin(t*17))*.25:1;}
   else{c.mouth.scale.y=this.speaking==='bip'?1+Math.abs(Math.sin(t*18))*3:1;c.antenna.material.emissive=new THREE.Color(this.burst>0.1?0xcc7045:0x000000);}
   c.feet.forEach((f,j)=>{f.rotation.x=groove?Math.sin(t*Math.PI*4+j*Math.PI)*.13:0;});
  });
  this.decor.forEach((m,i)=>{if(i>1){m.rotation.y=t*.4;m.rotation.z=t*.2+i;m.position.y=2.7+Math.sin(t+i)*.25;}});
  this.renderer.render(this.scene,this.camera);
 }
}
