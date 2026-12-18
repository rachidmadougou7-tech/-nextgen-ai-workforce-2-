import { captureAgentError } from "./agent-diagnostics.js";
const THREE_CDN="https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
let T=null,world=null,raf=0,observer=null;
const mat=(c,e=0)=>new T.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:e?.25:0,metalness:.3,roughness:.55});
function box(s,w,h,d,x,y,z,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);s.add(o);return o;}
function bot(color){
 const g=new T.Group(),shell=mat(0xdceaf4),dark=mat(0x17283e),glow=mat(color,color);
 const body=new T.Mesh(new T.CapsuleGeometry(.25,.34,4,9),shell);body.position.y=.85;g.add(body);
 const head=new T.Mesh(new T.SphereGeometry(.3,16,12),shell);head.position.y=1.42;g.add(head);
 const visor=new T.Mesh(new T.BoxGeometry(.43,.12,.07),dark);visor.position.set(0,1.42,.25);g.add(visor);
 [-.11,.11].forEach(x=>{const eye=new T.Mesh(new T.SphereGeometry(.035,8,8),glow);eye.position.set(x,1.43,.29);g.add(eye);});
 const arms=[];[-1,1].forEach(n=>{const p=new T.Group();p.position.set(n*.3,1,0);g.add(p);const a=new T.Mesh(new T.CapsuleGeometry(.06,.27,3,7),shell);a.position.y=-.17;p.add(a);arms.push(p);});
 [-1,1].forEach(n=>{const l=new T.Mesh(new T.CapsuleGeometry(.07,.22,3,7),dark);l.position.set(n*.11,.28,0);g.add(l);});
 g.userData.arms=arms;return g;
}
function build(canvas){
 const scene=new T.Scene();scene.background=new T.Color(0x07172b);scene.fog=new T.Fog(0x07172b,34,82);
 const camera=new T.PerspectiveCamera(43,1,.1,160);camera.position.set(27,23,31);camera.lookAt(0,1,0);
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:"low-power"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.1));renderer.outputColorSpace=T.SRGBColorSpace;
 scene.add(new T.HemisphereLight(0xc9edff,0x24394c,2.2));const sun=new T.DirectionalLight(0xffe4c4,2.1);sun.position.set(18,28,12);scene.add(sun);
 box(scene,76,.5,76,0,-.35,0,mat(0x193b3b));box(scene,76,.08,8,0,-.04,0,mat(0x182a3b));box(scene,8,.08,76,0,-.02,0,mat(0x182a3b));
 const plaza=mat(0x526f78);box(scene,18,.14,18,0,.02,0,plaza);
 const pool=new T.Mesh(new T.CylinderGeometry(3.2,3.5,.4,32),mat(0x267d9a,0x0b4967));pool.position.set(0,.3,0);scene.add(pool);
 const water=new T.Mesh(new T.CylinderGeometry(2.8,2.8,.06,32),new T.MeshBasicMaterial({color:0x53d9f0,transparent:true,opacity:.8}));water.position.set(0,.54,0);scene.add(water);
 box(scene,2.8,13,2.8,0,6.8,-10,mat(0x174a68,0x0b334b));
 const offices=[["WORKFORCE MANAGER",-15,-14,0x55e7ff],["SOFTWARE ENGINEER",15,-14,0x4ee5ff],["WEB RESEARCHER",-15,1,0xa58bff],["3D ARCHITECT",15,1,0x55e7ff],["QUALITY ASSURANCE",-15,16,0x9dffbd],["KNOWLEDGE MANAGER",15,16,0xffc77b]];
 const bots=[];
 offices.forEach(([name,x,z,color])=>{
  box(scene,8,3.8,7,x,1.9,z,mat(0x174a68,0x09283c));box(scene,8.2,.2,7.2,x,3.9,z,mat(color,color));
  box(scene,7.4,.14,6.5,x,.1,z,mat(0x6c8790));for(let dx=-3;dx<=3;dx+=2)box(scene,.08,3.3,.1,x+dx,1.9,z+3.55,mat(color));
  box(scene,1.6,2.4,.16,x,1.3,z+3.62,mat(0xd9e9f0));box(scene,2.5,.16,1.2,x,1.2,z-.6,mat(0x2c4960,color));
  box(scene,1.2,.9,.08,x,2,z-.95,mat(0x08172b,color));
  const b=bot(color);b.scale.setScalar(1.2);const home=new T.Vector3(x>0?x-5:x+5,0,z+4);b.position.copy(home);scene.add(b);
  const halo=new T.Mesh(new T.TorusGeometry(.62,.035,6,24),new T.MeshBasicMaterial({color}));halo.rotation.x=Math.PI/2;halo.position.set(home.x,.04,home.z);scene.add(halo);
  bots.push({b,home,halo,color,name,offset:bots.length*1.35});
 });
 const treeMat=mat(0x287b62);for(const [x,z] of [[-25,-25],[25,-25],[-25,25],[25,25],[-8,-25],[8,25]]){box(scene,.3,2,.3,x,1,z,mat(0x77543b));const c=new T.Mesh(new T.SphereGeometry(1.5,12,10),treeMat);c.position.set(x,2.4,z);scene.add(c);}
 for(let i=-3;i<=3;i++){box(scene,.08,3,.08,i*4,1.5,9,mat(0x8deaff,0x38bde0));const l=new T.PointLight(0x64eaff,1,8);l.position.set(i*4,3,9);scene.add(l);}
 return{scene,camera,renderer,bots,started:performance.now()};
}
export async function openCampus3D(){
 const dialog=document.getElementById("campus-center-dialog"),canvas=dialog?.querySelector("canvas");if(!dialog||!canvas)return;
 dialog.showModal();const note=dialog.querySelector("[data-campus-note]");if(note)note.textContent="Activation des six bots : arrivée, conversations, pause et retour aux bureaux…";
 try{
  if(!T)T=await import(THREE_CDN);if(world){world.renderer.dispose();world=null;}observer?.disconnect();world=build(canvas);
  const resize=()=>{if(!world)return;const w=Math.max(canvas.clientWidth,1),h=Math.max(canvas.clientHeight,1);world.camera.aspect=w/h;world.camera.updateProjectionMatrix();world.renderer.setSize(w,h,false);};
  observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  if(note)note.textContent="Vie du campus active : les bots circulent, discutent, se reposent puis retournent aux bureaux. Dialogues et réactions simulés.";
  const overlay=dialog.querySelector("[data-campus-overlays]");overlay.innerHTML="";
  const sayings=[["Salut l’équipe !","👋"],["J’ai une idée à partager.","💡"],["Je vérifie les informations.","🔎"],["Le plan 3D avance bien !","🏙️"],["Contrôle qualité en cours.","🧪"],["Notes du projet à jour.","📚"]];
  world.bots.forEach(agent=>{const el=document.createElement("div");el.className="campus-bot-bubble";el.innerHTML="<b></b><span></span>";overlay.appendChild(el);agent.bubble=el;});
  const loop=()=>{
   if(!world||!dialog.open)return;
   const t=(performance.now()-world.started)/1000;
   world.bots.forEach((agent,i)=>{
    const {b,home,halo,offset,bubble}=agent,p=(t+offset)%32,partner=world.bots[i%2===0?i+1:i-1];
    let goal=home.clone(),state="Au bureau",emoji="💼",walking=false,rest=false;
    if(p<6){const meet=new T.Vector3(Math.cos(i*Math.PI/3)*3.8,0,Math.sin(i*Math.PI/3)*3.8);goal.lerpVectors(home,meet,p/6);state="Arrivée";emoji="🚶";walking=true;}
    else if(p<15){goal.set(Math.cos(i*Math.PI/3)*3.8,0,Math.sin(i*Math.PI/3)*3.8);state="Conversation";emoji="💬";const d=new T.Vector3(partner.b.position.x-b.position.x,0,partner.b.position.z-b.position.z);if(d.lengthSq()>.01)b.rotation.y=Math.atan2(d.x,d.z);}
    else if(p<22){goal.set((i-2.5)*1.55,0,8);state="Pause café";emoji="☕";walking=true;}
    else if(p<27){goal.set((i-2.5)*1.55,0,8);state="Repos";emoji=["😌","🧘","💤"][i%3];rest=true;}
    else{state="Retour au bureau";emoji="↩️";walking=true;}
    b.position.lerp(goal,rest?.055:.035);b.position.y=rest?-.12:Math.abs(Math.sin(t*5+i))*(walking?.05:.012);
    if(walking){const dx=goal.x-b.position.x,dz=goal.z-b.position.z;if(Math.hypot(dx,dz)>.15)b.rotation.y=Math.atan2(dx,dz);}
    b.userData.arms.forEach((arm,j)=>arm.rotation.z=walking?Math.sin(t*8+i+j)*.48:rest?0:Math.sin(t*2+i+j)*.1);
    halo.position.x=b.position.x;halo.position.z=b.position.z;
    const v=b.position.clone();v.y=2.5;v.project(world.camera);const r=canvas.getBoundingClientRect();
    bubble.style.left=((v.x*.5+.5)*r.width)+"px";bubble.style.top=((-v.y*.5+.5)*r.height)+"px";
    bubble.style.display=(p<15)?"block":"none";
    bubble.querySelector("b").textContent=agent.name+" · "+state;
    bubble.querySelector("span").textContent=emoji+" "+sayings[i][0];
    agent.state=state;
   });
   const live=dialog.querySelector("[data-campus-live]");
   if(live)live.textContent=world.bots.filter(a=>a.state==="Conversation").length+" bots en conversation · "+world.bots.filter(a=>a.state==="Repos").length+" au repos · cycle animé de 32 secondes";
   world.renderer.render(world.scene,world.camera);raf=requestAnimationFrame(loop);
  };cancelAnimationFrame(raf);loop();
 }catch(error){void captureAgentError({agentId:"campus",stage:"campus_3d",provider:"threejs",error});if(note)note.textContent="Rendu 3D indisponible : "+(error?.message||"erreur WebGL")+". Vérifiez WebGL dans Safari.";console.error(error);}
}
document.getElementById("campus-center-dialog")?.addEventListener("close",()=>{cancelAnimationFrame(raf);observer?.disconnect();observer=null;world?.renderer.dispose();world=null;const ov=document.querySelector("[data-campus-overlays]");if(ov)ov.innerHTML="";});
