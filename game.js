import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas=document.querySelector('#scene');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x020817);scene.fog=new THREE.FogExp2(0x06172b,.009);
const camera=new THREE.PerspectiveCamera(64,innerWidth/innerHeight,.1,260);
camera.position.set(0,2.1,12);camera.lookAt(0,0,-28);
scene.add(new THREE.HemisphereLight(0x72dfff,0x061020,2.1));
const keyLight=new THREE.PointLight(0x168dff,95,100);keyLight.position.set(0,7,-30);scene.add(keyLight);
const pinkLight=new THREE.PointLight(0x087aff,55,90);pinkLight.position.set(0,-7,-80);scene.add(pinkLight);

const cyan=(c=0x087dff)=>new THREE.MeshBasicMaterial({color:c});
const tunnel=new THREE.Group();scene.add(tunnel);
const ringMat=new THREE.MeshBasicMaterial({color:0x087cff});
const innerMat=new THREE.MeshBasicMaterial({color:0x20cfff,transparent:true,opacity:.75});
const rings=[];
const R=11.8,DEPTH=185,STEP=8;
for(let z=8;z>-DEPTH;z-=STEP){
  const g=new THREE.Group();g.position.z=z;
  const tor=new THREE.Mesh(new THREE.TorusGeometry(R,.17,8,128),ringMat);g.add(tor);
  const tor2=new THREE.Mesh(new THREE.TorusGeometry(R-.34,.035,5,128),innerMat);g.add(tor2);
  const segments=18;
  for(let i=0;i<segments;i++){
    const a=i*Math.PI*2/segments;
    const bar=new THREE.Mesh(new THREE.BoxGeometry(.23,2.5,.28),new THREE.MeshBasicMaterial({color:i%3===0?0x18bfff:0x064baf}));
    bar.position.set(Math.cos(a)*(R-.22),Math.sin(a)*(R-.22),0);bar.lookAt(0,0,0);g.add(bar);
  }
  tunnel.add(g);rings.push(g);
}
// Repeated concentric gate architecture creates the endless-loop perspective.
const gates=[];
for(let z=-8;z>-DEPTH;z-=13){
  const group=new THREE.Group();group.position.z=z;
  for(let j=0;j<3;j++){
    const rr=5.5-j*1.25;
    const m=new THREE.Mesh(new THREE.TorusGeometry(rr,.085,7,96),new THREE.MeshBasicMaterial({color:j===0?0x047dff:0x0754c5,transparent:true,opacity:.92}));
    m.position.z=-j*.55;group.add(m);
  }
  const center=new THREE.Mesh(new THREE.CircleGeometry(.8,48),new THREE.MeshBasicMaterial({color:0x5feaff,transparent:true,opacity:.12}));
  center.position.z=-1.8;group.add(center);tunnel.add(group);gates.push(group);
}
// Distant city-like blue light specks outside tunnel.
const starGeo=new THREE.BufferGeometry(),pts=[];
for(let i=0;i<1400;i++)pts.push((Math.random()-.5)*100,(Math.random()-.5)*100,-Math.random()*220);
starGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0x72cfff,size:.12,transparent:true,opacity:.8}));scene.add(stars);

// Stylised humanoid runner: head, torso, arms and legs, with emissive blue outline-like materials.
const runner=new THREE.Group();scene.add(runner);runner.position.set(0,-3.6,5.2);
const bodyMat=new THREE.MeshStandardMaterial({color:0x111d32,metalness:.85,roughness:.25,emissive:0x003c88,emissiveIntensity:1.5});
const glowMat=new THREE.MeshBasicMaterial({color:0x19cfff});
const head=new THREE.Mesh(new THREE.SphereGeometry(.43,24,20),bodyMat);head.position.y=2.45;runner.add(head);
const visor=new THREE.Mesh(new THREE.SphereGeometry(.39,24,16,0,Math.PI*2,0,Math.PI*.48),glowMat);visor.position.set(0,2.5,-.12);visor.rotation.x=-.15;runner.add(visor);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.95,6,12),bodyMat);torso.position.y=1.25;runner.add(torso);
const chestLine=new THREE.Mesh(new THREE.BoxGeometry(.72,.055,.06),glowMat);chestLine.position.set(0,1.55,.43);runner.add(chestLine);
function limb(radius,length,mat){const m=new THREE.Mesh(new THREE.CapsuleGeometry(radius,length,5,10),mat);return m;}
const upperL=limb(.16,.65,bodyMat),upperR=limb(.16,.65,bodyMat),legL=limb(.19,.72,bodyMat),legR=limb(.19,.72,bodyMat);
upperL.position.set(-.62,1.35,0);upperR.position.set(.62,1.35,0);legL.position.set(-.25,.05,0);legR.position.set(.25,.05,0);
runner.add(upperL,upperR,legL,legR);
const handL=new THREE.Mesh(new THREE.SphereGeometry(.17,12,12),glowMat),handR=handL.clone();handL.position.set(-.64,.82,0);handR.position.set(.64,.82,0);runner.add(handL,handR);
const footL=new THREE.Mesh(new THREE.BoxGeometry(.34,.16,.65),bodyMat),footR=footL.clone();footL.position.set(-.25,-.52,.12);footR.position.set(.25,-.52,.12);runner.add(footL,footR);
const runnerGlow=new THREE.PointLight(0x00aaff,12,12);runnerGlow.position.set(0,1.2,1);runner.add(runnerGlow);

let running=false,startedAt=0,elapsed=0,distance=0,steer=0,target=0,best=Number(localStorage.getItem('voidrunner-best')||0),muted=false;
document.querySelector('#best').textContent=best.toFixed(2);
const audio=document.querySelector('#bgm'),musicBtn=document.querySelector('#music');
musicBtn.addEventListener('click',()=>{muted=!muted;audio.muted=muted;musicBtn.innerHTML=muted?'♫ <span>MUSIC OFF</span>':'♫ <span>MUSIC ON</span>';});
function begin(){running=true;startedAt=performance.now();elapsed=0;distance=0;target=0;steer=0;document.querySelector('#welcome').classList.add('hide');audio.play().catch(()=>{});}
document.querySelector('#start').addEventListener('click',begin);
function steerBy(v){target=THREE.MathUtils.clamp(target+v,-5.5,5.5);}
addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a')steerBy(-1.2);if(e.key==='ArrowRight'||e.key.toLowerCase()==='d')steerBy(1.2);});
document.querySelector('#left').addEventListener('pointerdown',()=>steerBy(-1.2));
document.querySelector('#right').addEventListener('pointerdown',()=>steerBy(1.2));
let touchStart=null;canvas.addEventListener('pointerdown',e=>touchStart=e.clientX);canvas.addEventListener('pointerup',e=>{if(touchStart!==null){const dx=e.clientX-touchStart;if(Math.abs(dx)>12)steerBy(dx>0?1.3:-1.3);touchStart=null;}});
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));}
addEventListener('resize',resize);
const clock=new THREE.Clock();let t=0;
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);t+=dt;
 const speed=running?26:9;
 // Move the entire environment toward the camera and recycle it forever.
 if(running){elapsed=(performance.now()-startedAt)/1000;distance+=dt*speed*3.7;}
 tunnel.position.z+=dt*speed;
 for(const g of [...rings,...gates])if(g.position.z+tunnel.position.z>15)g.position.z-=DEPTH;
 if(tunnel.position.z>STEP)tunnel.position.z=0;
 stars.position.z+=dt*speed*.22;if(stars.position.z>20)stars.position.z=0;
 steer=THREE.MathUtils.damp(steer,target,5,dt);
 runner.position.x=steer;
 const stride=Math.sin(t*11)*(running ? .55 : .12);
 upperL.rotation.x=stride*.75;upperR.rotation.x=-stride*.75;
 legL.rotation.x=-stride;legR.rotation.x=stride;
 runner.position.y=-3.6+Math.sin(t*5)*.08;
 runner.rotation.z=THREE.MathUtils.damp(runner.rotation.z,-(target-steer)*.08,4,dt);
 camera.position.x=THREE.MathUtils.damp(camera.position.x,steer*.11,2,dt);
 camera.lookAt(steer*.08,0,-28);
 if(running){
   document.querySelector('#time').textContent=elapsed.toFixed(2);
   document.querySelector('#distance').textContent='DISTANCE '+String(Math.floor(distance)).padStart(6,'0');
   if(elapsed>best){best=elapsed;localStorage.setItem('voidrunner-best',best.toFixed(2));document.querySelector('#best').textContent=best.toFixed(2);}
 }
 renderer.render(scene,camera);
}
animate();
  
