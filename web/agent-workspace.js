const THREE_CDN = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const LOADER_CDN = "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let sceneState = null;

function material(color, metalness = 0.35, roughness = 0.42) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}

function makeFallbackRobot(THREE) {
  const robot = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xdce8f2, metalness: 0.72, roughness: 0.28 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x17243a, metalness: 0.5, roughness: 0.3 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x32e7ff, emissive: 0x087c9b, emissiveIntensity: 1.6 });
  const sphere = (w, h, d, mat, y, x = 0) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), mat);
    mesh.scale.set(w, h, d); mesh.position.set(x, y, 0); mesh.castShadow = true; robot.add(mesh); return mesh;
  };
  const box = (w, h, d, mat, x, y, z = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z); mesh.castShadow = true; robot.add(mesh); return mesh;
  };
  sphere(0.42, 0.48, 0.3, white, 1.65);
  box(0.55, 0.18, 0.12, dark, 0, 1.68, 0.255);
  sphere(0.055, 0.07, 0.025, cyan, 1.69, -0.13).position.z = 0.33;
  sphere(0.055, 0.07, 0.025, cyan, 1.69, 0.13).position.z = 0.33;
  sphere(0.35, 0.38, 0.24, white, 1.05);
  box(0.18, 0.12, 0.04, cyan, 0, 1.08, 0.22);
  const armL = new THREE.Group(); armL.position.set(-0.42, 1.28, 0); robot.add(armL);
  const armR = new THREE.Group(); armR.position.set(0.42, 1.28, 0); robot.add(armR);
  [armL, armR].forEach((arm, index) => {
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.38, 4, 8), white);
    upper.position.y = -0.25; upper.rotation.z = index ? -0.16 : 0.16; arm.add(upper);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), dark);
    hand.position.y = -0.52; arm.add(hand);
  });
  box(0.18, 0.42, 0.2, white, -0.16, 0.35);
  box(0.18, 0.42, 0.2, white, 0.16, 0.35);
  const footL = box(0.24, 0.12, 0.34, dark, -0.16, 0.08, 0.06);
  const footR = box(0.24, 0.12, 0.34, dark, 0.16, 0.08, 0.06);
  robot.userData.armL = armL; robot.userData.armR = armR;
  robot.userData.footL = footL; robot.userData.footR = footR;
  return robot;
}

function addDeskScene(THREE, canvas) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x071225);
  scene.fog = new THREE.Fog(0x071225, 8, 17);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  camera.position.set(4.2, 3.2, 7.2);
  camera.lookAt(0, 1.1, 0);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene.add(new THREE.HemisphereLight(0x9bdcff, 0x11172b, 2.1));
  const key = new THREE.DirectionalLight(0x79eaff, 2.2); key.position.set(3, 6, 4); scene.add(key);
  const violet = new THREE.PointLight(0x815dff, 16, 9); violet.position.set(-3, 2.5, -2); scene.add(violet);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshStandardMaterial({ color: 0x0d1b32, metalness: 0.35, roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; scene.add(floor);
  const grid = new THREE.GridHelper(14, 28, 0x1b8ca7, 0x18314d); grid.position.y = 0.005; scene.add(grid);

  const deskMat = new THREE.MeshStandardMaterial({ color: 0x152946, metalness: 0.65, roughness: 0.3 });
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.13, 1.25), deskMat); deskTop.position.set(0, 0.95, -0.25); scene.add(deskTop);
  for (const x of [-1.25, 1.25]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.92, 0.1), deskMat); leg.position.set(x, 0.46, -0.25); scene.add(leg);
  }
  const monitorMat = new THREE.MeshStandardMaterial({ color: 0x06101f, emissive: 0x073b59, emissiveIntensity: 0.7, metalness: 0.35 });
  for (const x of [-0.78, 0.78]) {
    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.7, 0.07), monitorMat); screen.position.set(x, 1.72, -0.66); scene.add(screen);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.91, 0.56), new THREE.MeshBasicMaterial({ color: x < 0 ? 0x23c8e8 : 0x9b7cff }));
    glow.position.set(x, 1.72, -0.615); scene.add(glow);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.08), deskMat); stand.position.set(x, 1.28, -0.66); scene.add(stand);
  }
  const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.035, 0.28), new THREE.MeshStandardMaterial({ color: 0x263b5d, emissive: 0x092a44 }));
  keyboard.position.set(0, 1.05, 0.08); scene.add(keyboard);

  const chair = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 0.72), new THREE.MeshStandardMaterial({ color: 0x1d3150, metalness: 0.4 }));
  chair.position.set(0, 0.62, 1.12); scene.add(chair);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.12), chair.material); back.position.set(0, 1.08, 1.42); scene.add(back);

  const robot = makeFallbackRobot(THREE); robot.position.set(0, 0, 1.05); robot.scale.setScalar(0.83); scene.add(robot);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.018, 8, 64), new THREE.MeshBasicMaterial({ color: 0x35dfff }));
  ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.04, 1.05); scene.add(ring);

  const resize = () => {
    const width = Math.max(canvas.clientWidth, 1);
    const height = Math.max(canvas.clientHeight, 1);
    camera.aspect = width / height; camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };
  const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
  return { scene, camera, renderer, robot, ring, observer, start: performance.now() };
}

async function tryLoadGlb(state, modelUrl) {
  if (!modelUrl) return;
  try {
    const [{ GLTFLoader }] = await Promise.all([import(LOADER_CDN)]);
    const loader = new GLTFLoader();
    loader.load(modelUrl, (gltf) => {
      if (!sceneState || sceneState !== state) return;
      state.scene.remove(state.robot);
      state.robot = gltf.scene;
      // Normalize imported GLB dimensions and origin so different exports fit the pilot scene.
      const bounds = new THREE.Box3().setFromObject(state.robot);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const largestSide = Math.max(size.x, size.y, size.z) || 1;
      const scale = 1.75 / largestSide;
      state.robot.scale.setScalar(scale);
      state.robot.position.set(-center.x * scale, -bounds.min.y * scale, 1.05 - center.z * scale);
      state.scene.add(state.robot);
      state.mixer = gltf.animations.length ? new THREE.AnimationMixer(state.robot) : null;
      if (state.mixer) gltf.animations.forEach((clip) => state.mixer.clipAction(clip).play());
      const note = document.querySelector("[data-model-note]");
      if (note) note.textContent = "Modèle GLB chargé. Aperçu visuel du Software Engineer.";
    }, undefined, () => {
      const note = document.querySelector("[data-model-note]");
      if (note) note.textContent = "Modèle GLB indisponible : personnage de démonstration affiché.";
    });
  } catch {
    const note = document.querySelector("[data-model-note]");
    if (note) note.textContent = "Visualisation GLB non chargée : personnage de démonstration affiché.";
  }
}

let THREE;
export async function openSoftwareEngineerWorkspace({ modelUrl = "", onPrepareMission = () => {} } = {}) {
  const dialog = document.getElementById("agent-workspace-dialog");
  if (!dialog) return;
  dialog.showModal();
  const canvas = dialog.querySelector("canvas");
  const note = dialog.querySelector("[data-model-note]");
  if (!sceneState) {
    try {
      THREE = await import(THREE_CDN);
      const state = addDeskScene(THREE, canvas);
      sceneState = state;
      await tryLoadGlb(state, modelUrl);
      const render = (time) => {
        if (!sceneState || !dialog.open) return;
        const elapsed = (time - state.start) / 1000;
        if (!reducedMotion) {
          state.robot.rotation.y = Math.sin(elapsed * 0.35) * 0.08;
          if (state.robot.userData.armL) {
            state.robot.userData.armL.rotation.z = Math.sin(elapsed * 2.2) * 0.22;
            state.robot.userData.armR.rotation.z = -0.12 + Math.sin(elapsed * 2.2 + 1) * 0.2;
          }
          state.ring.rotation.z = elapsed * 0.24;
        }
        state.mixer?.update(1 / 60);
        state.renderer.render(state.scene, state.camera);
        state.frame = requestAnimationFrame(render);
      };
      render(performance.now());
      dialog.addEventListener("close", () => {
        if (state.frame) cancelAnimationFrame(state.frame);
      }, { once: true });
    } catch (error) {
      note.textContent = "La scène 3D n'a pas pu démarrer sur cet appareil. L'espace de mission reste accessible.";
      canvas.classList.add("scene-fallback");
      console.warn("Three.js workspace unavailable:", error);
    }
  } else {
    const state = sceneState;
    const render = (time) => {
      if (!sceneState || !dialog.open) return;
      if (!reducedMotion) {
        state.robot.rotation.y = Math.sin(time / 3000) * 0.08;
        if (state.robot.userData.armL) state.robot.userData.armL.rotation.z = Math.sin(time / 450) * 0.2;
        state.ring.rotation.z += 0.003;
      }
      state.mixer?.update(1 / 60);
      state.renderer.render(state.scene, state.camera);
      state.frame = requestAnimationFrame(render);
    };
    render(performance.now());
    dialog.addEventListener("close", () => { if (state.frame) cancelAnimationFrame(state.frame); }, { once: true });
  }
  dialog.querySelector("[data-prepare-mission]")?.addEventListener("click", () => onPrepareMission(), { once: true });
}
