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
function createScene(canvas){
 const T=THREE,scene=new T.Scene();scene.userData.campusBots=[];scene.background=new T.Color(0x071225);scene.fog=new T.Fog(0x071225,8,18);
 const camera=new T.PerspectiveCamera(42,1,.1,90);camera.position.set(8.8,8.2,12.5);camera.lookAt(0,.55,0);
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:"low-power"});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));renderer.shadowMap.enabled=false;renderer.outputColorSpace=T.SRGBColorSpace;
 scene.add(new T.HemisphereLight(0x9bdcff,0x11172b,2.1));const key=new T.DirectionalLight(0x79eaff,2.1);key.position.set(3,6,4);scene.add(key);
 const fill=new T.PointLight(0x815dff,13,10);fill.position.set(-3,2.5,-2);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(18,18),new T.MeshStandardMaterial({color:0x0d1b32,metalness:.32,roughness:.72}));floor.rotation.x=-Math.PI/2;floor.position.y=-.02;scene.add(floor);
 
 const grid=new T.GridHelper(18,36,0x1b8ca7,0x18314d);grid.position.y=.005;scene.add(grid);
 // Lightweight campus layout: command hub, six specialist pods, collaboration and laboratory.
 const zone=(x,z,w,d,color,glow=color)=>{const m=new T.Mesh(new T.BoxGeometry(w,.055,d),new T.MeshStandardMaterial({color,emissive:glow,emissiveIntensity:.22,roughness:.7}));m.position.set(x,.025,z);scene.add(m);return m;};
 const structure=(x,z,w,h,d,color,glow)=>{const mat=new T.MeshStandardMaterial({color,metalness:.42,roughness:.38,emissive:glow,emissiveIntensity:.28});const b=new T.Mesh(new T.BoxGeometry(w,h,d),mat);b.position.set(x,h/2+.06,z);scene.add(b);const roof=new T.Mesh(new T.BoxGeometry(w+.12,.07,d+.12),new T.MeshStandardMaterial({color:glow,emissive:glow,emissiveIntensity:.65}));roof.position.set(x,h+.1,z);scene.add(roof);return b;};
 const pod=(x,z,color)=>{zone(x,z,2.15,1.7,0x122b46,color);structure(x,z-.67,1.85,.16,.12,0x233d5c,color);const desk=new T.Mesh(new T.BoxGeometry(1.25,.09,.56),new T.MeshStandardMaterial({color:0x243b59,metalness:.45}));desk.position.set(x,.55,z);scene.add(desk);const screen=new T.Mesh(new T.BoxGeometry(.72,.48,.055),new T.MeshStandardMaterial({color:0x081323,emissive:color,emissiveIntensity:.8}));screen.position.set(x,.88,z-.23);scene.add(screen);const bot=fallbackRobot(T);bot.scale.setScalar(.34);bot.position.set(x-.48,0,z+.48);scene.add(bot);scene.userData.campusBots.push(bot);};
 zone(0,0,18,18,0x0d1b32,0x12324c);
 const colors=[0x42d9f4,0x8d7cff,0x65e6b0,0xffc879,0x63b7ff,0xf18bca];
 [[-4.4,-3.7],[0,-4.7],[4.4,-3.7],[-4.4,3.7],[0,4.7],[4.4,3.7]].forEach((p,i)=>pod(p[0],p[1],colors[i]));
 zone(0,0,3.5,2.5,0x193553,0x40c9e8);
 structure(0,0,2.5,.34,1.5,0x23496b,0x4bdcf5);
 for(let i=0;i<3;i++){structure(-6.1+i*.55,-.1,.34,1.5,.72,0x172c4a,0x38c8ff);for(let j=0;j<3;j++){const led=new T.Mesh(new T.SphereGeometry(.035,8,6),new T.MeshBasicMaterial({color:j===1?0x8c83ff:0x50e9c2}));led.position.set(-6.1+i*.55,.45+j*.28,.28);scene.add(led);}}
 zone(0,-7.3,4.2,1.25,0x182c4c,0x8d7cff);
 const plazaRing=new T.Mesh(new T.TorusGeometry(1.05,.035,8,48),new T.MeshBasicMaterial({color:0x50dff5}));plazaRing.rotation.x=Math.PI/2;plazaRing.position.set(0,.12,0);scene.add(plazaRing);

 const deskMat=new T.MeshStandardMaterial({color:0x152946,metalness:.62,roughness:.32}),desk=new T.Mesh(new T.BoxGeometry(3.1,.13,1.25),deskMat);desk.position.set(0,.95,-.25);scene.add(desk);
 [-1.25,1.25].forEach(x=>{const leg=new T.Mesh(new T.BoxGeometry(.1,.92,.1),deskMat);leg.position.set(x,.46,-.25);scene.add(leg);});
 const monitorMat=new T.MeshStandardMaterial({color:0x06101f,emissive:0x073b59,emissiveIntensity:.7,metalness:.35});
 [-.78,.78].forEach((x,i)=>{const screen=new T.Mesh(new T.BoxGeometry(1.05,.7,.07),monitorMat);screen.position.set(x,1.72,-.66);scene.add(screen);const display=new T.Mesh(new T.PlaneGeometry(.91,.56),new T.MeshBasicMaterial({color:i===0?0x23c8e8:0x9b7cff}));display.position.set(x,1.72,-.615);scene.add(display);const stand=new T.Mesh(new T.BoxGeometry(.08,.28,.08),deskMat);stand.position.set(x,1.28,-.66);scene.add(stand);});
 const keyboard=new T.Mesh(new T.BoxGeometry(.85,.035,.28),new T.MeshStandardMaterial({color:0x263b5d,emissive:0x092a44}));keyboard.position.set(0,1.05,.08);scene.add(keyboard);
 const chairMat=new T.MeshStandardMaterial({color:0x1d3150,metalness:.4}),seat=new T.Mesh(new T.BoxGeometry(.8,.14,.72),chairMat);seat.position.set(0,.62,1.12);scene.add(seat);const back=new T.Mesh(new T.BoxGeometry(.8,.9,.12),chairMat);back.position.set(0,1.08,1.42);scene.add(back);
 const robot=fallbackRobot(T);robot.position.set(0,0,1.05);robot.scale.setScalar(.83);scene.add(robot);
 const ring=new T.Mesh(new T.TorusGeometry(.65,.018,8,64),new T.MeshBasicMaterial({color:0x35dfff}));ring.rotation.x=Math.PI/2;ring.position.set(0,.04,1.05);scene.add(ring);
 const resize=()=>{const w=Math.max(canvas.clientWidth,1),h=Math.max(canvas.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
 observer=new ResizeObserver(resize);observer.observe(canvas);resize();return{scene,camera,renderer,robot,ring,clock:new T.Clock(),started:performance.now(),mixer:null};
}
function setBubble(message,mood="neutral"){const bubble=document.querySelector("[data-agent-bubble]");if(bubble){bubble.textContent=message;bubble.dataset.mood=mood;}}
function addChatLine(who,message){
 const list=document.querySelector("[data-chat-list]");if(!list)return;
 const empty=list.querySelector(".agent-chat-empty");if(empty)empty.remove();
 const line=document.createElement("div");line.className="agent-chat-line "+(who==="user"?"is-user":"is-bot");
 const label=document.createElement("strong");label.textContent=who==="user"?"VOUS":(activeAgent?.name||"AGENT");
 const body=document.createElement("p");body.textContent=message;line.append(label,body);list.append(line);list.scrollTop=list.scrollHeight;
}
async function loadModel(url,token){
 if(!url||!state)return;
 try{
  const {GLTFLoader}=await import(LOADER_CDN);new GLTFLoader().load(url,gltf=>{
   if(!state||token!==loadToken||!document.getElementById("agent-workspace-dialog")?.open)return;
   state.scene.remove(state.robot);state.robot=gltf.scene;
   const bounds=new THREE.Box3().setFromObject(state.robot),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
   const scale=1.75/(Math.max(size.x,size.y,size.z)||1);state.robot.scale.setScalar(scale);
   state.robot.position.set(-center.x*scale,-bounds.min.y*scale,1.05-center.z*scale);state.robot.userData.baseY=state.robot.position.y;state.scene.add(state.robot);
   state.mixer=gltf.animations.length?new THREE.AnimationMixer(state.robot):null;
   if(state.mixer)gltf.animations.forEach(clip=>state.mixer.clipAction(clip).play());
   const note=document.querySelector("[data-model-note]");if(note)note.textContent=gltf.animations.length?"Modèle chargé avec animations intégrées.":"Modèle chargé ; gestes avancés absents de ce GLB, animation d'ambiance utilisée.";
  },undefined,()=>{const note=document.querySelector("[data-model-note]");if(note)note.textContent="GLB indisponible : robot de démonstration affiché.";});
 }catch(error){void captureAgentError({agentId:activeAgent?.id||"unknown",stage:"glb_load",provider:"gltf",error});const note=document.querySelector("[data-model-note]");if(note)note.textContent="Chargement 3D impossible : robot de démonstration affiché.";}
}
function stopRender(){if(frame)cancelAnimationFrame(frame);frame=0;}
function renderLoop(){
 if(!state||!document.getElementById("agent-workspace-dialog")?.open)return;
 const elapsed=(performance.now()-state.started)/1000;
 if(!reducedMotion){
  (state.scene.userData.campusBots||[]).forEach((bot,i)=>{bot.position.y=.008+Math.sin(elapsed*1.15+i*.8)*.018;bot.rotation.y=Math.sin(elapsed*.28+i)*.035;(bot.userData.arms||[]).forEach((arm,j)=>arm.rotation.z=Math.sin(elapsed*1.7+i+j)*.06);});
  state.ring.rotation.z+=.0025;
  if(state.robot.userData.procedural){state.robot.position.y=.015+Math.sin(elapsed*1.5)*.025;state.robot.rotation.y=Math.sin(elapsed*.45)*.07;(state.robot.userData.arms||[]).forEach((arm,i)=>arm.rotation.z=demoWork?Math.sin(elapsed*5+i)*.42:Math.sin(elapsed*1.4+i)*.09);}
  else{state.robot.rotation.y=Math.sin(elapsed*.35)*.055;state.robot.position.y=(state.robot.userData.baseY||0)+(demoWork?Math.sin(elapsed*4)*.025:Math.sin(elapsed*1.3)*.012);}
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
  if(!state)state=createScene(dialog.querySelector("canvas"));
  else{stopRender();state.scene.remove(state.robot);state.robot=fallbackRobot(THREE);state.robot.position.set(0,0,1.05);state.robot.scale.setScalar(.83);state.scene.add(state.robot);state.mixer=null;state.started=performance.now();}
  if(observer)observer.disconnect();
  const canvas=dialog.querySelector("canvas");
  observer=new ResizeObserver(()=>{const w=Math.max(canvas.clientWidth,1),h=Math.max(canvas.clientHeight,1);state.camera.aspect=w/h;state.camera.updateProjectionMatrix();state.renderer.setSize(w,h,false);});
  observer.observe(canvas);
  state.ring.material.color.setHex(agent.accent);await loadModel(agent.modelUrl,token);renderLoop();
 }catch(error){void captureAgentError({agentId:agent.id,stage:"workspace_3d",provider:"threejs",error});render2DFallback(dialog,agent);console.warn("3D workspace unavailable; 2D fallback enabled",error);}
 dialog.querySelector("[data-prepare-agent-mission]").onclick=()=>agent.onPrepareMission?.();
 dialog.querySelector("[data-work-toggle]").onclick=()=>{demoWork=!demoWork;dialog.querySelector("[data-work-toggle]").textContent=demoWork?"Arrêter l'animation de travail":"Lancer l'animation de travail";dialog.querySelector(".agent-2d-fallback")?.classList.toggle("is-working",demoWork);setBubble(demoWork?"Animation visuelle : déplacement entre les deux écrans et simulation de saisie. Aucune tâche réelle n'est exécutée.":"Je suis prêt à recevoir une mission.","thinking");};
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
