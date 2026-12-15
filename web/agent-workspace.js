import { captureAgentError } from "./agent-diagnostics.js";

const THREE_CDN="https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const LOADER_CDN="https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";
const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let THREE,state=null,frame=0,observer=null,loadToken=0,activeAgent=null,demoWork=false,conversationHistory=[];

function fallbackRobot(T){
 const root=new T.Group(),shell=new T.MeshStandardMaterial({color:0xdce8f2,metalness:.68,roughness:.3}),dark=new T.MeshStandardMaterial({color:0x17243a,metalness:.5,roughness:.3}),cyan=new T.MeshStandardMaterial({color:0x32e7ff,emissive:0x087c9b,emissiveIntensity:1.6});
 const body=new T.Mesh(new T.SphereGeometry(.36,20,16),shell);body.position.y=1.05;body.scale.set(1,1.08,.72);root.add(body);
 const head=new T.Mesh(new T.SphereGeometry(.4,22,18),shell);head.position.y=1.68;head.scale.set(1,.92,.78);root.add(head);
 const visor=new T.Mesh(new T.BoxGeometry(.56,.18,.1),dark);visor.position.set(0,1.68,.29);root.add(visor);
 [-.14,.14].forEach(x=>{const eye=new T.Mesh(new T.SphereGeometry(.055,12,10),cyan);eye.position.set(x,1.69,.35);root.add(eye);});
 const arms=[];[-1,1].forEach(side=>{const pivot=new T.Group();pivot.position.set(side*.42,1.27,0);root.add(pivot);const upper=new T.Mesh(new T.CapsuleGeometry(.085,.36,4,8),shell);upper.position.y=-.22;upper.rotation.z=side*.14;pivot.add(upper);const hand=new T.Mesh(new T.SphereGeometry(.12,12,10),dark);hand.position.y=-.48;pivot.add(hand);arms.push(pivot);});
 [-1,1].forEach(side=>{const leg=new T.Mesh(new T.CapsuleGeometry(.09,.3,4,8),shell);leg.position.set(side*.16,.34,0);root.add(leg);const foot=new T.Mesh(new T.BoxGeometry(.23,.12,.32),dark);foot.position.set(side*.16,.1,.07);root.add(foot);});
 root.userData.arms=arms;root.userData.procedural=true;return root;
}
function createScene(canvas,agent){
 const T=THREE,scene=new T.Scene(),accent=agent.accent||0x42d9f4;
 scene.background=new T.Color(0x08172b);scene.fog=new T.Fog(0x08172b,13,28);
 const camera=new T.PerspectiveCamera(39,1,.1,80);camera.position.set(7.4,6.1,9.4);camera.lookAt(0,1,0);
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.2));renderer.shadowMap.enabled=false;renderer.outputColorSpace=T.SRGBColorSpace;
 scene.add(new T.HemisphereLight(0xb9e8ff,0x17233b,2.3));
 const key=new T.DirectionalLight(0xc4eaff,2.2);key.position.set(3,8,5);scene.add(key);
 const glow=new T.PointLight(accent,8,11);glow.position.set(-2,2.7,-2);scene.add(glow);
 const mat=(color,emissive=0x000000,metalness=.2,roughness=.6)=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity:emissive?0.35:0,metalness,roughness});
 const floor=new T.Mesh(new T.BoxGeometry(8,.18,8),mat(0x142944));floor.position.y=-.12;scene.add(floor);
 const wallMat=mat(0x1a3150,0x071a2d,.35);
 const wall=(w,h,d,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),wallMat);m.position.set(x,y,z);scene.add(m);};
 wall(8,2.7,.18,0,1.25,-4);wall(.18,2.7,8,-4,1.25,0);wall(.18,2.7,8,4,1.25,0);
 const railMat=new T.MeshBasicMaterial({color:accent});
 const rail=(w,d,x,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,.035,d),railMat);m.position.set(x,.015,z);scene.add(m);};
 rail(8,.045,0,-4);rail(.045,8,-4,0);rail(.045,8,4,0);rail(8,.045,0,4);
 const windowMesh=new T.Mesh(new T.PlaneGeometry(3.2,1.45),new T.MeshBasicMaterial({color:0x0c3551}));windowMesh.position.set(0,1.85,-3.89);scene.add(windowMesh);
 const deskMat=mat(0x243d5d,accent,.55,.35),desk=new T.Mesh(new T.BoxGeometry(3.2,.14,1.25),deskMat);desk.position.set(0,.92,-1.55);scene.add(desk);
 [-1.35,1.35].forEach(x=>{const leg=new T.Mesh(new T.BoxGeometry(.1,.9,.1),deskMat);leg.position.set(x,.43,-1.55);scene.add(leg);});
 const screen=new T.Mesh(new T.BoxGeometry(1.35,.88,.09),mat(0x071323,accent,.25,.25));screen.position.set(0,1.62,-2.02);scene.add(screen);
 const display=new T.Mesh(new T.PlaneGeometry(1.18,.69),new T.MeshBasicMaterial({color:accent}));display.position.set(0,1.62,-1.965);scene.add(display);
 for(let i=0;i<5;i++){const line=new T.Mesh(new T.BoxGeometry(.78-(i%2)*.18,.025,.015),new T.MeshBasicMaterial({color:0xe6f8ff}));line.position.set(-.05,1.83-i*.12,-1.945);scene.add(line);}
 const keyboard=new T.Mesh(new T.BoxGeometry(.95,.035,.28),mat(0x314a69));keyboard.position.set(0,1.02,-1.1);scene.add(keyboard);
 const variants={workforce_manager:[-2.6,-1.9],software_engineer:[2.55,-2.1],web_researcher:[-2.65,1.2],three_d_architect:[2.65,1.1],quality_assurance:[-2.6,-1.9],knowledge_manager:[2.6,-1.8]};
 const v=variants[agent.id]||variants.software_engineer,cabinet=new T.Mesh(new T.BoxGeometry(.75,1.35,.55),mat(0x203b5b,accent));cabinet.position.set(v[0],.72,v[1]);scene.add(cabinet);
 for(let i=0;i<3;i++){const shelf=new T.Mesh(new T.BoxGeometry(.79,.045,.59),mat(0x385576));shelf.position.set(v[0],.38+i*.37,v[1]);scene.add(shelf);}
 // Each private office receives a recognizable specialist-specific object.
 if(agent.id==="workforce_manager"){
  for(let i=0;i<3;i++){const card=new T.Mesh(new T.BoxGeometry(.42,.28,.045),mat(0x244b68,[0x55e7ff,0x9dffbd,0xffc77b][i]));card.position.set(-2.7+i*.48,1.8,-3.78);scene.add(card);}
 }else if(agent.id==="software_engineer"){
  const laptop=new T.Mesh(new T.BoxGeometry(.72,.045,.48),mat(0x304967,accent));laptop.position.set(1.9,1.05,-1.1);scene.add(laptop);
 }else if(agent.id==="web_researcher"){
  const globe=new T.Mesh(new T.SphereGeometry(.38,16,12),mat(0x285b7d,0x237fa5));globe.position.set(-2.6,1.2,1.3);scene.add(globe);
  const orbit=new T.Mesh(new T.TorusGeometry(.5,.018,6,24),new T.MeshBasicMaterial({color:accent}));orbit.position.copy(globe.position);orbit.rotation.x=.7;scene.add(orbit);
 }else if(agent.id==="three_d_architect"){
  const wire=new T.Mesh(new T.BoxGeometry(.85,.85,.85),new T.MeshBasicMaterial({color:accent,wireframe:true}));wire.position.set(2.6,1.3,1.2);scene.add(wire);
 }else if(agent.id==="quality_assurance"){
  for(let i=0;i<4;i++){const testLed=new T.Mesh(new T.SphereGeometry(.075,8,6),new T.MeshBasicMaterial({color:i%2?0x9dffbd:0xffc879}));testLed.position.set(-2.8+(i%2)*.3,1.4-Math.floor(i/2)*.3,1.2);scene.add(testLed);}
 }else if(agent.id==="knowledge_manager"){
  for(let i=0;i<5;i++){const book=new T.Mesh(new T.BoxGeometry(.13,.45,.3),mat([0x3b78a0,0x7c69a8,0x4e927d,0xb18a50,0x5279a6][i]));book.position.set(2.35+i*.15,1.1,-1.8);scene.add(book);}
 }
 const pot=new T.Mesh(new T.CylinderGeometry(.18,.22,.32,10),mat(0x294b53));pot.position.set(-2.8,.16,2.8);scene.add(pot);
 const plant=new T.Mesh(new T.SphereGeometry(.34,10,8),mat(0x287e75));plant.position.set(-2.8,.5,2.8);scene.add(plant);

 // Rich private-office dressing: rug, window frame, second display, lamp, fan,
 // wall art, storage, desk accessories and specialist-specific ambience.
 const rug=new T.Mesh(new T.BoxGeometry(5.8,.035,3.1),mat(0x172b49,accent,.15,.92));rug.position.set(0,.015,.45);scene.add(rug);
 const rugEdge=new T.Mesh(new T.BoxGeometry(5.9,.018,3.2),new T.MeshBasicMaterial({color:accent}));rugEdge.position.set(0,.037,.45);scene.add(rugEdge);
 const frameMat=mat(0x314d6b,accent,.5,.3);
 [[-1.72,1.85,-3.86],[1.72,1.85,-3.86]].forEach(([x,y,z])=>{const frame=new T.Mesh(new T.BoxGeometry(1.35,1.12,.09),frameMat);frame.position.set(x,y,z);scene.add(frame);const pane=new T.Mesh(new T.PlaneGeometry(1.19,.96),new T.MeshBasicMaterial({color:0x163e60}));pane.position.set(x,y,z+.052);scene.add(pane);});
 const monitor2=new T.Mesh(new T.BoxGeometry(.98,.67,.075),mat(0x071323,accent,.35,.25));monitor2.position.set(1.08,1.55,-2.0);scene.add(monitor2);
 const monitor2Glass=new T.Mesh(new T.PlaneGeometry(.85,.53),new T.MeshBasicMaterial({color:accent}));monitor2Glass.position.set(1.08,1.55,-1.957);scene.add(monitor2Glass);
 const monitorStand=new T.Mesh(new T.BoxGeometry(.09,.25,.09),mat(0x8195ad,.0,.65,.35));monitorStand.position.set(1.08,1.17,-2.0);scene.add(monitorStand);
 const deskDrawer=new T.Mesh(new T.BoxGeometry(.48,.42,.9),mat(0x1b304d));deskDrawer.position.set(-1.08,.62,-1.55);scene.add(deskDrawer);
 const mug=new T.Mesh(new T.CylinderGeometry(.105,.09,.19,12),mat(0x9edce8,accent,.1,.25));mug.position.set(-1.12,1.1,-1.15);scene.add(mug);
 const mugHandle=new T.Mesh(new T.TorusGeometry(.07,.018,6,14),mat(0x9edce8));mugHandle.position.set(-1.02,1.1,-1.15);mugHandle.rotation.y=Math.PI/2;scene.add(mugHandle);
 const lampBase=new T.Mesh(new T.CylinderGeometry(.16,.2,.06,12),mat(0x354f6c));lampBase.position.set(1.42,1.04,-1.28);scene.add(lampBase);
 const lampStem=new T.Mesh(new T.CylinderGeometry(.025,.035,.55,8),mat(0x8ca9c4));lampStem.position.set(1.42,1.32,-1.28);scene.add(lampStem);
 const lampShade=new T.Mesh(new T.ConeGeometry(.22,.24,12),mat(0x4b6587,accent));lampShade.position.set(1.42,1.62,-1.28);scene.add(lampShade);
 const wallArt=new T.Group();const artFrame=new T.Mesh(new T.BoxGeometry(1.25,.82,.08),mat(0x203b5b,accent));wallArt.add(artFrame);const artPanel=new T.Mesh(new T.PlaneGeometry(1.08,.65),new T.MeshBasicMaterial({color:accent}));artPanel.position.z=.047;wallArt.add(artPanel);wallArt.position.set(2.25,2.05,-3.82);scene.add(wallArt);
 const wallClock=new T.Mesh(new T.CylinderGeometry(.27,.27,.06,24),mat(0xd5e5f2));wallClock.rotation.x=Math.PI/2;wallClock.position.set(-2.7,2.08,-3.78);scene.add(wallClock);
 const clockHand=new T.Mesh(new T.BoxGeometry(.025,.18,.025),mat(0x20304a));clockHand.position.set(-2.7,2.08,-3.72);scene.add(clockHand);
 const bookcase=new T.Mesh(new T.BoxGeometry(.85,1.7,.48),mat(0x203b5b));bookcase.position.set(3.35,.85,2.55);scene.add(bookcase);
 for(let row=0;row<3;row++){const shelf=new T.Mesh(new T.BoxGeometry(.78,.045,.5),mat(0x64819d));shelf.position.set(3.35,.42+row*.48,2.55);scene.add(shelf);for(let col=0;col<3;col++){const book=new T.Mesh(new T.BoxGeometry(.13,.32,.28),mat([0x42a7c4,0x927ad1,0x58a88d][(row+col)%3]));book.position.set(3.1+col*.22,.6+row*.48,2.52);scene.add(book);}}
 const fanRoot=new T.Group();fanRoot.position.set(-1.8,2.48,-.4);scene.add(fanRoot);const fanHub=new T.Mesh(new T.SphereGeometry(.12,10,8),mat(0x9db7cf));fanRoot.add(fanHub);for(let blade=0;blade<4;blade++){const bladeMesh=new T.Mesh(new T.BoxGeometry(.72,.035,.13),mat(0x4d6b8a));bladeMesh.rotation.y=blade*Math.PI/2;bladeMesh.position.x=Math.cos(blade*Math.PI/2)*.36;bladeMesh.position.z=Math.sin(blade*Math.PI/2)*.36;fanRoot.add(bladeMesh);}
 const floorLamp=new T.Group();floorLamp.position.set(3.35,0,-.2);scene.add(floorLamp);const pole=new T.Mesh(new T.CylinderGeometry(.035,.045,1.65,8),mat(0x7893ac));pole.position.y=.83;floorLamp.add(pole);const shade=new T.Mesh(new T.ConeGeometry(.3,.38,12),mat(0x344f70,accent));shade.position.y=1.72;floorLamp.add(shade);
 const secondPlantPot=new T.Mesh(new T.CylinderGeometry(.16,.2,.28,10),mat(0x795b43));secondPlantPot.position.set(3.25,.14,-2.9);scene.add(secondPlantPot);const leaves=new T.Mesh(new T.SphereGeometry(.32,10,8),mat(0x348b70));leaves.position.set(3.25,.48,-2.9);scene.add(leaves);
 // Distinct room identity is reinforced by an accent light and a specialist prop.
 const accentStrip=new T.Mesh(new T.BoxGeometry(5.6,.045,.045),new T.MeshBasicMaterial({color:accent}));accentStrip.position.set(0,2.52,-3.82);scene.add(accentStrip);

 const seat=new T.Mesh(new T.BoxGeometry(.82,.15,.75),mat(0x203958));seat.position.set(0,.58,.55);scene.add(seat);
 const back=new T.Mesh(new T.BoxGeometry(.82,.78,.12),mat(0x203958));back.position.set(0,.98,.9);scene.add(back);
 const robot=fallbackRobot(T);robot.position.set(0,0,2.15);robot.scale.setScalar(.72);scene.add(robot);
 const ring=new T.Mesh(new T.TorusGeometry(.58,.022,8,48),new T.MeshBasicMaterial({color:accent}));ring.rotation.x=Math.PI/2;ring.position.set(0,.045,2.15);scene.add(ring);
 const resize=()=>{const w=Math.max(canvas.clientWidth,1),h=Math.max(canvas.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
 observer=new ResizeObserver(resize);observer.observe(canvas);resize();
 return{scene,camera,renderer,robot,ring,clock:new T.Clock(),started:performance.now(),mixer:null,home:new T.Vector3(0,0,2.15),work:new T.Vector3(0,0,.05),accent};
}
function setBubble(message,mood="neutral"){
 const bubble=document.querySelector("[data-agent-bubble]");
 if(!bubble)return;
 bubble.textContent=String(message||"");
 bubble.dataset.mood=mood;
}
function addChatLine(role,message){
 const list=document.querySelector("[data-chat-list]");
 if(!list)return;
 list.querySelector(".agent-chat-empty")?.remove();
 const line=document.createElement("div");
 line.className="agent-chat-line"+(role==="user"?" is-user":"");
 const label=document.createElement("strong");label.textContent=role==="user"?"VOUS":activeAgent?.name||"SPÉCIALISTE";
 const body=document.createElement("p");body.textContent=String(message||"");
 line.append(label,body);list.append(line);list.scrollTop=list.scrollHeight;
}
function stopRender(){if(frame){cancelAnimationFrame(frame);frame=0;}}
async function loadModel(url,token){
 if(!url)return;
 const {GLTFLoader}=await import(LOADER_CDN);
 const loader=new GLTFLoader();
 return new Promise((resolve,reject)=>{
  loader.load(url,(gltf)=>{
   if(token!==loadToken||!state){resolve();return;}
   const model=gltf.scene;
   // Normalize unknown GLB origins and dimensions so every imported bot stays
   // inside the camera view and stands on the office floor.
   const bounds=new THREE.Box3().setFromObject(model);
   const size=new THREE.Vector3(),center=new THREE.Vector3();
   bounds.getSize(size);bounds.getCenter(center);
   if(!Number.isFinite(size.y)||size.y<0.001)throw new Error("Dimensions du modèle GLB invalides.");
   const scale=1.7/size.y;
   model.scale.setScalar(scale);
   model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
   model.traverse((node)=>{if(node.isMesh){node.castShadow=false;node.receiveShadow=false;}});
   const botRoot=new THREE.Group();
   botRoot.position.copy(state.home);
   botRoot.add(model);
   state.scene.remove(state.robot);
   state.robot=botRoot;
   state.scene.add(botRoot);
   if(gltf.animations?.length){
    state.mixer=new THREE.AnimationMixer(model);
    gltf.animations.forEach((clip)=>state.mixer.clipAction(clip).play());
   }
   const note=document.querySelector("[data-model-note]");
   if(note)note.textContent=gltf.animations?.length
    ? "Modèle GLB chargé · "+gltf.animations.length+" animation(s) intégrée(s), échelle ajustée."
    : "Modèle GLB chargé · échelle ajustée, mouvement de posture actif.";
   resolve();
  },undefined,reject);
 });
}
function renderLoop(){
 if(!state||!document.getElementById("agent-workspace-dialog")?.open)return;
 const elapsed=(performance.now()-state.started)/1000;
 if(!reducedMotion){
  state.robot.position.lerp(demoWork?state.work:state.home,.035);
  state.ring.position.x=state.robot.position.x;state.ring.position.z=state.robot.position.z;state.ring.rotation.z+=.003;
  state.robot.position.y=.012+Math.sin(elapsed*(demoWork?5:1.5))*(demoWork?.018:.025);
  state.robot.rotation.y=Math.sin(elapsed*(demoWork?2.2:.45))*(demoWork?.12:.07);
  (state.robot.userData.arms||[]).forEach((arm,i)=>arm.rotation.z=demoWork?Math.sin(elapsed*8+i)*.48:Math.sin(elapsed*1.4+i)*.09);
 }
 state.mixer?.update(state.clock.getDelta());state.renderer.render(state.scene,state.camera);frame=requestAnimationFrame(renderLoop);
}
function render2DFallback(dialog,agent){
 const panel=dialog.querySelector(".agent-scene-panel");
 const canvas=panel?.querySelector("canvas");
 if(!panel)return;
 if(canvas)canvas.style.display="none";
 panel.querySelector(".agent-2d-fallback")?.remove();
 const fallback=document.createElement("div");
 fallback.className="agent-2d-fallback";
 fallback.setAttribute("role","img");
 fallback.setAttribute("aria-label","Bureau virtuel avec mini-robot assistant, écrans et poste de développement");
 fallback.innerHTML=`
  <div class="fallback-room-glow"></div>
  <div class="fallback-room-grid"></div>
  <div class="fallback-window"><i></i><i></i><i></i><span> NEXTGEN LAB / ${String(agent.name||"AGENT").toUpperCase()} </span></div>
  <div class="fallback-shelf"><b></b><b></b><b></b></div>
  <div class="fallback-desk">
   <div class="fallback-monitor monitor-left"><i></i><i></i><i></i><i></i></div>
   <div class="fallback-monitor monitor-right"><i></i><i></i><i></i><i></i></div>
   <div class="fallback-keyboard"></div><div class="fallback-desk-leg"></div>
  </div>
  <div class="fallback-robot" aria-hidden="true">
   <div class="fallback-antenna"></div><div class="fallback-head"><i></i><i></i><b></b></div>
   <div class="fallback-body"><i></i></div><div class="fallback-arm arm-left"></div><div class="fallback-arm arm-right"></div>
   <div class="fallback-leg leg-left"></div><div class="fallback-leg leg-right"></div>
   <div class="fallback-shadow"></div>
  </div>
  <div class="fallback-floor"></div>
  <div class="fallback-caption"><strong>${String(agent.name||"AGENT")}</strong><span>ESPACE DE TRAVAIL ACTIF · MODE COMPATIBLE</span></div>`;
 panel.prepend(fallback);
 const note=dialog.querySelector("[data-model-note]");
 if(note)note.textContent="Mode compatible activé : bureau et mini-robot 2D affichés. La 3D reste facultative.";
}
export async function openAgentWorkspace(agent){
 const dialog=document.getElementById("agent-workspace-dialog");if(!dialog)return;
 activeAgent=agent;demoWork=false;conversationHistory=[];loadToken++;const token=loadToken;
 const oldFallback=dialog.querySelector('.agent-2d-fallback');if(oldFallback)oldFallback.remove();const workspaceCanvas=dialog.querySelector('canvas');if(workspaceCanvas)workspaceCanvas.style.display='block';
 dialog.querySelector("[data-agent-name]").textContent=agent.name;
 dialog.querySelector("[data-agent-index]").textContent=agent.indexLabel;
 dialog.querySelector("[data-agent-specialty]").textContent=agent.specialty;
 dialog.querySelector("[data-agent-description]").textContent=agent.description;
 dialog.querySelector("[data-agent-missions]").textContent=agent.missions;
 const aiConnected=typeof agent.onSendMessage==="function";
 dialog.querySelector("[data-agent-status]").textContent=aiConnected?"IA CONNECTÉE — "+(agent.aiLabel||"GEMINI"):"MODE VISUEL — IA SPÉCIALISTE NON CONNECTÉE";
 dialog.querySelector("[data-chat-list]").innerHTML=aiConnected?'<p class="agent-chat-empty">Software Engineer est connecté à Gemini. Décrivez votre besoin technique pour commencer.</p>':'<p class="agent-chat-empty">Écrivez au spécialiste. Le dialogue reste en démonstration tant que son moteur IA n’est pas connecté.</p>';
 const chatInput=dialog.querySelector("[data-chat-input]");
 chatInput.placeholder=aiConnected?"Décrivez votre mission à "+agent.name+"…":"Dialogue de démonstration";
 dialog.querySelector("[data-model-note]").textContent="Préparation du bureau 3D…";
 dialog.querySelector("[data-work-toggle]").textContent="Lancer l'animation de travail";
 setBubble("Je suis prêt à recevoir une mission.","neutral");dialog.showModal();
 try{
  if(!THREE)THREE=await import(THREE_CDN);
  stopRender();
  if(observer){observer.disconnect();observer=null;}
  if(state?.renderer)state.renderer.dispose();
  state=createScene(dialog.querySelector("canvas"),agent);
  state.ring.material.color.setHex(agent.accent);try{await loadModel(agent.modelUrl,token);}catch(modelError){console.warn("GLB indisponible : conservation du mini-bot procédural 3D.",modelError);const note=dialog.querySelector("[data-model-note]");if(note)note.textContent="Bureau 3D actif · mini-bot de secours affiché (modèle GLB indisponible).";}renderLoop();
 }catch(error){
  void captureAgentError({agentId:agent.id,stage:"workspace_3d",provider:"threejs",error});
  render2DFallback(dialog,agent);
  const note=dialog.querySelector("[data-model-note]");
  if(note)note.textContent="WebGL/Three.js indisponible : "+String(error?.message||"erreur inconnue").slice(0,120)+". Mode visuel compatible affiché.";
  console.warn("3D workspace unavailable; 2D fallback enabled",error);
 }
 dialog.querySelector("[data-prepare-agent-mission]").onclick=()=>agent.onPrepareMission?.();
 dialog.querySelector("[data-work-toggle]").onclick=()=>{demoWork=!demoWork;dialog.querySelector("[data-work-toggle]").textContent=demoWork?"Arrêter l'animation de travail":"Lancer l'animation de travail";dialog.querySelector(".agent-2d-fallback")?.classList.toggle("is-working",demoWork);setBubble(demoWork?"Je rejoins mon poste et commence une séquence de travail visuelle.":"Je quitte mon poste et retourne dans mon espace de repos.","thinking")};
 dialog.querySelector("[data-chat-form]").onsubmit=async event=>{
  event.preventDefault();
  const form=dialog.querySelector("[data-chat-form]"),input=dialog.querySelector("[data-chat-input]"),send=form.querySelector("button[type='submit']"),value=input.value.trim();
  if(!value||send.disabled)return;
  addChatLine("user",value);input.value="";
  if(!aiConnected){addChatLine("bot","Ce spécialiste est encore en démonstration. Son moteur IA sera connecté dans une prochaine étape.");setBubble("Message reçu. Mon moteur spécialisé n'est pas encore connecté.","thinking");return;}
  const history=conversationHistory.slice(-10);
  conversationHistory.push({role:"user",text:value});
  send.disabled=true;send.textContent="…";input.disabled=true;
  setBubble("J'analyse ta demande technique avec Gemini…","thinking");
  try{
   const reply=await agent.onSendMessage({message:value,history});
   conversationHistory.push({role:"model",text:reply});
   addChatLine("bot",reply);setBubble("Analyse terminée. Je peux poursuivre avec tes précisions.","positive");
  }catch(error){
   conversationHistory.pop();
   const message=error?.message||"Connexion au moteur IA impossible.";
   addChatLine("bot","Erreur de connexion : "+message);
   setBubble("Je n'ai pas pu joindre le moteur IA. Réessaie dans un instant.","warning");
  }finally{send.disabled=false;send.textContent="➤";input.disabled=false;input.focus();}
 };
 dialog.addEventListener("close",()=>{stopRender();if(observer){observer.disconnect();observer=null;}},{once:true});
}

let campusState=null,campusFrame=0,campusObserver=null;
export async function openCampusCenter(options={}){
 const dialog=document.getElementById("campus-center-dialog"),canvas=dialog?.querySelector("canvas");
 if(!dialog||!canvas)return;
 dialog.showModal();
 const commForm=dialog.querySelector("[data-campus-form]"),commInput=dialog.querySelector("[data-campus-message]"),commRecipient=dialog.querySelector("[data-campus-recipient]"),commFeed=dialog.querySelector("[data-campus-feed]"),commNote=dialog.querySelector("[data-campus-comms-note]");
 if(commForm)commForm.onsubmit=async(event)=>{event.preventDefault();const message=commInput?.value.trim();if(!message)return;const addLine=(label,value,isUser=false)=>{commFeed?.querySelector(".campus-comms-empty")?.remove();const line=document.createElement("div");line.className="campus-comms-line"+(isUser?" is-user":"");const heading=document.createElement("strong");heading.textContent=label;const body=document.createElement("span");body.textContent=value;line.append(heading,body);commFeed?.append(line);if(commFeed)commFeed.scrollTop=commFeed.scrollHeight;};const agentId=commRecipient?.value||"all",recipient=commRecipient?.selectedOptions?.[0]?.textContent||"JARVIS";addLine("VOUS → "+recipient,message,true);commInput.value="";const send=commForm.querySelector("button[type=submit]");if(send){send.disabled=true;send.textContent="…";}if(commNote)commNote.textContent="Transmission du message…";try{if(typeof options.onSendMessage!=="function")throw new Error("Le canal de communication n'est pas encore connecté.");const reply=await options.onSendMessage({agentId,message});addLine(agentId==="all"?"JARVIS · SYNTHÈSE":"RÉPONSE · "+recipient,String(reply||"Aucune réponse reçue."));if(commNote)commNote.textContent="Réponse reçue. Vous pouvez poursuivre la conversation."; }catch(error){addLine("CANAL INDISPONIBLE",error?.message||"La communication a échoué.");if(commNote)commNote.textContent="Vérifiez la connexion au moteur IA puis réessayez.";}finally{if(send){send.disabled=false;send.textContent="Envoyer";}}};
 try{
  if(!THREE)THREE=await import(THREE_CDN);
  if(campusState){campusState.renderer.dispose();campusState=null;}
  const T=THREE,scene=new T.Scene();scene.background=new T.Color(0x10243b);scene.fog=new T.Fog(0x10243b,15,34);
  const camera=new T.PerspectiveCamera(43,1,.1,90);camera.position.set(8.2,7.2,10.4);camera.lookAt(0,.55,0);
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.1));renderer.shadowMap.enabled=false;renderer.outputColorSpace=T.SRGBColorSpace;
  scene.add(new T.HemisphereLight(0xc6edff,0x233b38,2.4));
  const sun=new T.DirectionalLight(0xffe4bb,2.1);sun.position.set(5,9,4);scene.add(sun);
  const floor=new T.Mesh(new T.PlaneGeometry(22,22),new T.MeshStandardMaterial({color:0x284a50,roughness:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;scene.add(floor);
  const pathMat=new T.MeshStandardMaterial({color:0x718b8c,roughness:1});
  const path=new T.Mesh(new T.BoxGeometry(3,.035,18),pathMat);path.position.y=.01;scene.add(path);
  const mat=(c,e=0)=>new T.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:e?.25:0,roughness:.75});
  const cafe=new T.Mesh(new T.BoxGeometry(5,1.5,2.3),mat(0x34516a,0x1b4961));cafe.position.set(-5,.75,-4);scene.add(cafe);
  const roof=new T.Mesh(new T.BoxGeometry(5.3,.16,2.6),mat(0x67dce8,0x2c9aaf));roof.position.set(-5,1.58,-4);scene.add(roof);
  const counter=new T.Mesh(new T.BoxGeometry(3,.85,.6),mat(0x1c334a));counter.position.set(-5,.5,-2.55);scene.add(counter);
  const tableMat=mat(0x334c68,0x1d4b63);
  [[-2,-2],[2,-2],[-2,3],[2,3]].forEach(([x,z])=>{
   const top=new T.Mesh(new T.CylinderGeometry(.72,.72,.12,16),tableMat);top.position.set(x,.9,z);scene.add(top);
   const leg=new T.Mesh(new T.CylinderGeometry(.09,.12,.85,8),tableMat);leg.position.set(x,.43,z);scene.add(leg);
   for(const side of [-1,1]){const chair=new T.Mesh(new T.BoxGeometry(.55,.65,.55),mat(0x526d83));chair.position.set(x+side*1.05,.35,z);scene.add(chair);}
  });
  const tree=(x,z)=>{const trunk=new T.Mesh(new T.CylinderGeometry(.13,.18,1.4,8),mat(0x795b43));trunk.position.set(x,.7,z);scene.add(trunk);const crown=new T.Mesh(new T.SphereGeometry(.85,10,8),mat(0x34816c));crown.position.set(x,1.75,z);scene.add(crown);};
  [[-8,2],[8,-3],[-8,-7],[8,7]].forEach(p=>tree(p[0],p[1]));
  const fountain=new T.Mesh(new T.CylinderGeometry(1.2,1.35,.25,24),mat(0x48758a,0x245d78));fountain.position.set(0,.12,0);scene.add(fountain);
  const water=new T.Mesh(new T.CylinderGeometry(.92,.92,.035,24),new T.MeshBasicMaterial({color:0x53cfe5,transparent:true,opacity:.75}));water.position.set(0,.27,0);scene.add(water);
  // Human-scale campus furniture and landscape details.
  const bench=(x,z,rotation=0)=>{const group=new T.Group();group.position.set(x,0,z);group.rotation.y=rotation;scene.add(group);const wood=mat(0x765f52),metal=mat(0x4b7185);const seat=new T.Mesh(new T.BoxGeometry(1.65,.12,.48),wood);seat.position.y=.48;group.add(seat);const back=new T.Mesh(new T.BoxGeometry(1.65,.58,.1),wood);back.position.set(0,.79,-.2);group.add(back);[-.58,.58].forEach(px=>{const leg=new T.Mesh(new T.BoxGeometry(.09,.48,.38),metal);leg.position.set(px,.24,0);group.add(leg);});};
  bench(-6,1,.25);bench(6,2,-.25);bench(4,-6,Math.PI/2);
  const lamp=(x,z)=>{const pole=new T.Mesh(new T.CylinderGeometry(.07,.1,3.1,8),mat(0x496b85));pole.position.set(x,1.55,z);scene.add(pole);const head=new T.Mesh(new T.BoxGeometry(.55,.16,.35),mat(0x8ceeff,0x55dfff));head.position.set(x,3.15,z);scene.add(head);const light=new T.PointLight(0x71dfff,1.5,6);light.position.set(x,2.95,z);scene.add(light);};
  [[-8,-1],[8,1],[-1,8],[1,-8]].forEach(p=>lamp(p[0],p[1]));
  const planter=(x,z)=>{const pot=new T.Mesh(new T.CylinderGeometry(.42,.5,.55,12),mat(0x536f78));pot.position.set(x,.28,z);scene.add(pot);for(let j=0;j<3;j++){const leaf=new T.Mesh(new T.SphereGeometry(.36,10,8),mat(0x32876c));leaf.position.set(x+(j-1)*.22,.78,z+(j%2)*.15);leaf.scale.set(.7,1.4,.7);scene.add(leaf);}};
  [[-8,5],[8,-6],[-6,-8],[7,6]].forEach(p=>planter(p[0],p[1]));

  const colors=[0x55e7ff,0x4ee5ff,0xa58bff,0x55e7ff,0x9dffbd,0xffc77b];
  const names=["Workforce Manager","Software Engineer","Web Researcher","3D Architect","Quality Assurance","Knowledge Manager"];
  const roster=[...dialog.querySelectorAll(".campus-agent-roster span")];
  const bots=names.map((name,i)=>{
   const bot=fallbackRobot(T);bot.scale.setScalar(.88);const angle=i*Math.PI/3;bot.position.set(Math.cos(angle)*3.5,0,Math.sin(angle)*3.5);scene.add(bot);
   const tagCanvas=document.createElement("canvas");tagCanvas.width=512;tagCanvas.height=96;const tagCtx=tagCanvas.getContext("2d");tagCtx.fillStyle="#07172be8";tagCtx.strokeStyle="#6beaff";tagCtx.lineWidth=4;tagCtx.beginPath();tagCtx.roundRect(4,4,504,88,22);tagCtx.fill();tagCtx.stroke();tagCtx.font="bold 30px system-ui";tagCtx.textAlign="center";tagCtx.fillStyle="#eafaff";tagCtx.fillText(name,256,59);const tagTexture=new T.CanvasTexture(tagCanvas);tagTexture.colorSpace=T.SRGBColorSpace;const tag=new T.Sprite(new T.SpriteMaterial({map:tagTexture,transparent:true,depthWrite:false}));tag.scale.set(2.7,.52,1);tag.position.set(0,2.55,0);bot.add(tag);
   const halo=new T.Mesh(new T.TorusGeometry(.42,.018,6,24),new T.MeshBasicMaterial({color:colors[i]}));halo.rotation.x=Math.PI/2;halo.position.y=.035;bot.add(halo);
   return {bot,name,index:i,rosterItem:roster[i],home:new T.Vector3(Math.cos(angle)*3.5,0,Math.sin(angle)*3.5),target:new T.Vector3(Math.cos(angle+1.1)*3.5,0,Math.sin(angle+1.1)*3.5),offset:i*.9};
  });
  const resize=()=>{const w=Math.max(canvas.clientWidth,1),h=Math.max(canvas.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
  campusObserver=new ResizeObserver(resize);campusObserver.observe(canvas);resize();
  campusState={scene,camera,renderer,bots,started:performance.now()};
  const loop=()=>{
   if(!campusState||!dialog.open)return;
   const t=(performance.now()-campusState.started)/1000;
   campusState.bots.forEach(({bot,name,index,rosterItem,home,target,offset})=>{
    const phase=(t+offset)%36,walk=phase>5&&phase<15,visitCafe=phase>=15&&phase<23,meet=phase>=23&&phase<30,returning=phase>=30;
    const cafeStop=new T.Vector3(-3.7,0,-2.7),meetingStop=new T.Vector3(1.8,0,2.2);
    const goal=visitCafe?cafeStop:meet?meetingStop:walk?target:home;bot.position.lerp(goal,.024);
    if(rosterItem){const activity=visitCafe?"AU CAFÉ":meet?"EN DISCUSSION":walk?"EN DÉPLACEMENT":returning?"RETOUR AU BUREAU":"EN PAUSE";rosterItem.textContent=String(index+1).padStart(2,"0")+" · "+name+" — "+activity;}
    bot.position.y=.012+Math.sin(t*2+offset)*.018;
    bot.rotation.y=Math.atan2(goal.x-bot.position.x,goal.z-bot.position.z);
    (bot.userData.arms||[]).forEach((arm,j)=>arm.rotation.z=walk?Math.sin(t*7+offset+j)*.28:Math.sin(t+offset+j)*.08);
   });
   renderer.render(scene,camera);campusFrame=requestAnimationFrame(loop);
  };
  cancelAnimationFrame(campusFrame);loop();
 }catch(error){console.warn("Campus center 3D unavailable",error);const note=dialog.querySelector("[data-campus-note]");if(note)note.textContent="Le centre 3D est indisponible sur cet appareil pour le moment.";}
}
document.getElementById("campus-center-dialog")?.addEventListener("close",()=>{
 cancelAnimationFrame(campusFrame);campusObserver?.disconnect();campusObserver=null;
 campusState?.renderer.dispose();campusState=null;
});
