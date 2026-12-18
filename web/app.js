import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";
import { openAgentWorkspace } from "./agent-workspace.js";
import { openCampus3D } from "./campus-world.js";
import { captureAgentError } from "./agent-diagnostics.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (id) => document.getElementById(id);
let currentUser = null;
let projects = [];
let activeProjectId = null;
let signUpMode = false;

const AGENTS = [
  {id:"workforce_manager",name:"Workforce Manager",specialty:"Coordination & planification",description:"Découpe les demandes en missions, organise les spécialistes et suit les validations.",missions:"Répartition des tâches, coordination inter-agents, priorités et suivi.",model:1,accent:0x55e7ff},
  {id:"software_engineer",name:"Software Engineer",specialty:"Développement logiciel",description:"Conçoit, programme, intègre les API et corrige les problèmes techniques.",missions:"Applications web, code, API, base de données, débogage et maintenance.",model:2,accent:0x4ee5ff},
  {id:"web_researcher",name:"Web Researcher",specialty:"Recherche web & sources",description:"Recherche des informations actuelles, compare les sources et prépare des synthèses.",missions:"Recherche Internet, vérification des sources, comparatifs et veille.",model:3,accent:0xa58bff},
  {id:"three_d_architect",name:"3D Architect",specialty:"Architecture & environnements 3D",description:"Prépare les espaces, plans, bâtiments, scènes et spécifications 3D.",missions:"NOVA CITY, architecture, modélisation, environnements et assets 3D.",model:1,accent:0x55e7ff},
  {id:"quality_assurance",name:"Quality Assurance",specialty:"Tests & contrôle qualité",description:"Vérifie les livrables, repère les défauts et établit les critères d'acceptation.",missions:"Tests, audits, contrôle qualité, sécurité de base et validation.",model:2,accent:0x9dffbd},
  {id:"knowledge_manager",name:"Knowledge Manager",specialty:"Documentation & mémoire projet",description:"Organise les décisions, documents, références et comptes rendus.",missions:"Documentation, fiches projet, historique, décisions et rapports.",model:3,accent:0xffc77b}
];
function agentModelUrl(agent){
  const file=agent.model===1?"imageto3d-textured-model.glb":agent.model===2?"imageto3d-textured-model 2.glb":"imageto3d-textured-model 3.glb";
  return new URL("./assets/agents/"+encodeURIComponent(file),import.meta.url).href;
}


function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  window.setTimeout(() => el.classList.remove("show"), 2800);
}
function setMessage(message, isError = false) {
  $("auth-message").textContent = message;
  $("auth-message").style.color = isError ? "#ffb4b4" : "#e5c58a";
}
function showAuth() {
  $("auth-view").classList.remove("hidden");
  $("dashboard-view").classList.add("hidden");
  $("user-area").classList.add("hidden");
}
function showDashboard() {
  $("auth-view").classList.add("hidden");
  $("dashboard-view").classList.remove("hidden");
  $("user-area").classList.remove("hidden");
  $("user-email").textContent = currentUser?.email ?? "";
}
function statusLabel(status) {
  return ({planned:"Planifiée",awaiting_approval:"En attente d'approbation",in_progress:"En cours",blocked:"Bloquée",completed:"Terminée",failed:"Échec",cancelled:"Annulée",draft:"Brouillon"})[status] ?? status;
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function formatBrowserTime(milliseconds, roundUp = true) {
  const rawSeconds = Math.max(0, Number(milliseconds || 0) / 1000);
  const totalSeconds = roundUp ? Math.ceil(rawSeconds) : Math.floor(rawSeconds);
  return Math.floor(totalSeconds / 60) + ":" + String(totalSeconds % 60).padStart(2, "0");
}

async function loadBrowserRunUsage() {
  const used = $("browser-run-used");
  const remaining = $("browser-run-remaining");
  const runs = $("browser-run-count");
  const bar = $("browser-run-progress");
  const status = $("browser-run-status");
  const testButton = $("browser-run-test");
  if (!used || !remaining || !runs || !bar || !status || !testButton) return;

  testButton.disabled = true;
  status.textContent = "Lecture du compteur partagé…";
  const { data, error } = await supabase.rpc("get_browser_run_usage");
  if (error || !data) {
    used.textContent = "--:--";
    remaining.textContent = "--:--";
    runs.textContent = "—";
    bar.style.width = "0%";
    status.textContent = "Compteur indisponible. Le test reste désactivé par sécurité.";
    status.classList.add("is-warning");
    return;
  }

  const usedMs = Number(data.used_ms || 0);
  const budgetMs = Number(data.internal_budget_ms || 540000);
  const remainingMs = Math.max(0, budgetMs - usedMs);
  const percent = Math.min(100, Math.round((usedMs / budgetMs) * 100));
  used.textContent = formatBrowserTime(usedMs);
  remaining.textContent = formatBrowserTime(remainingMs, false);
  runs.textContent = String(data.runs_today || 0);
  bar.style.width = percent + "%";
  bar.parentElement?.setAttribute("aria-valuenow", String(percent));
  testButton.disabled = data.blocked === true;
  status.classList.toggle("is-warning", data.warning === true || data.blocked === true);
  status.textContent = data.blocked
    ? "Seuil interne atteint : nouveaux lancements bloqués jusqu’à minuit UTC."
    : data.warning
      ? "Alerte : 7 minutes consommées. Réserve réduite."
      : "Budget interne : 9 minutes. Remise à zéro à minuit UTC. Mesures estimées signalées séparément.";
}

async function ensurePilotProject() {
  if (projects.length) return;
  const { data, error } = await supabase.from("projects").insert({
    owner_id: currentUser.id,
    name: "NOVA CITY",
    slug: "nova-city",
    description: "Projet pilote NEXTGEN AI WORKFORCE — environnement urbain et création 3D."
  }).select().single();
  if (error) throw error;
  projects = [data];
  activeProjectId = data.id;
}

async function loadDashboard() {
  showDashboard();
  const { data: projectRows, error: projectError } = await supabase.from("projects")
    .select("id,name,slug,description,status,created_at").order("created_at", { ascending: true });
  if (projectError) throw projectError;
  projects = projectRows ?? [];
  if (!projects.length) await ensurePilotProject();
  if (!activeProjectId || !projects.some((p) => p.id === activeProjectId)) activeProjectId = projects[0]?.id ?? null;

  $("project-count").textContent = String(projects.length);
  $("agent-count").textContent = String(AGENTS.length);
  $("open-campus-center") && ($("open-campus-center").onclick = openCampus3D);
  $("project-list").innerHTML = projects.map((p) =>
    '<button class="project-item '+(p.id===activeProjectId?'active':'')+'" data-project="'+p.id+'" type="button">'+
    '<span><strong>'+escapeHtml(p.name)+'</strong><small>'+escapeHtml(p.description||"Espace de travail")+'</small></span>'+
    '<span class="tag">'+escapeHtml(p.status||"active")+'</span></button>'
  ).join("");
  $("agent-list").innerHTML = AGENTS.map((agent,index) =>
    '<button class="agent-item agent-card-button" data-agent-id="'+agent.id+'" type="button" aria-label="Ouvrir l’espace '+escapeHtml(agent.name)+'">'+
    '<span class="agent-icon">'+(index+1)+'</span><span class="agent-card-copy"><strong>'+escapeHtml(agent.name)+'</strong>'+
    '<small>'+escapeHtml(agent.specialty)+'</small><span class="agent-open-hint">OUVRIR L’ESPACE 3D ↗</span></span><span class="agent-state">APERÇU</span></button>'
  ).join("");

  document.querySelectorAll("[data-agent-id]").forEach((button) => button.addEventListener("click", () => {
    const agent = AGENTS.find((item) => item.id === button.dataset.agentId);
    if (!agent) return;
    openAgentWorkspace({
      ...agent,
      indexLabel: "SPÉCIALISTE "+String(AGENTS.indexOf(agent)+1).padStart(2,"0"),
      modelUrl: agentModelUrl(agent),
      aiLabel: agent.id === "web_researcher" ? "GEMINI + TAVILY" : "GEMINI",
      onSendMessage: async ({ message, history }) => {
        try {
          const { data, error } = await supabase.functions.invoke("specialist-chat", {
            body: { agent_id: agent.id, project_id: activeProjectId, message, history }
          });
          if (error) throw error;
          if (!data?.reply) throw new Error(data?.error || "Le spécialiste n'a pas renvoyé de réponse.");
          const provider = data.provider || "non communiqué par le serveur";
          return data.reply + "\n\nFOURNISSEUR CONFIRMÉ PAR LE SERVEUR : " + provider;
        } catch (error) {
          await captureAgentError({ agentId: agent.id, projectId: activeProjectId, stage: "inference", provider: agent.id === "web_researcher" ? "gemini+tavily" : "gemini", error });
          throw error;
        }
      },
      onPrepareMission: () => {
        $("agent-workspace-dialog").close();
        if (!projects.length) { toast("Créez d'abord un projet."); return; }
        $("mission-project").value = activeProjectId;
        $("mission-title").value = "Mission — "+agent.name;
        $("mission-agent").value = agent.id;
        $("mission-objective").value = "Objectif : décrivez ici le résultat attendu pour "+agent.name+".";
        $("mission-dialog").showModal();
      }
    });
  }));

  document.querySelectorAll("[data-campus-agent]").forEach((button) => button.addEventListener("click", () => {
    document.querySelector('[data-agent-id="'+button.dataset.campusAgent+'"]')?.click();
  }));
  $("mission-project").innerHTML = projects.map((p) => '<option value="'+p.id+'">'+escapeHtml(p.name)+'</option>').join("");
  $("mission-project").value = activeProjectId;
  await loadMissions();
  await loadArtifacts();
  await loadBrowserRunUsage();
  document.querySelectorAll("[data-project]").forEach((button) => button.addEventListener("click", async () => {
    activeProjectId = button.dataset.project;
    $("mission-project").value = activeProjectId;
    await loadDashboard();
  }));
}

async function loadMissions() {
  if (!activeProjectId) return;
  const { data, error } = await supabase.from("missions")
    .select("id,title,objective,status,priority,created_at,agent_tasks(id,agent_id,status)")
    .eq("project_id", activeProjectId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  $("mission-count").textContent = String(data?.length ?? 0);
  if (!data?.length) {
    $("mission-list").innerHTML = '<p class="empty-state">Aucune mission pour ce projet. Créez votre première mission.</p>';
    return;
  }
  $("mission-list").innerHTML = data.map((mission) => `
    <article class="mission-item">
      <div><strong>${escapeHtml(mission.title)}</strong><p>${escapeHtml(mission.objective.slice(0,180))}${mission.objective.length > 180 ? "…" : ""}</p>
      <small>${mission.agent_tasks?.length ?? 0} tâche(s) · ${new Date(mission.created_at).toLocaleDateString("fr-FR")}</small></div>
      <span class="tag ${mission.status === "awaiting_approval" ? "pending" : ""}">${escapeHtml(statusLabel(mission.status))}</span>
    </article>`).join("");
}

async function loadArtifacts() {
  if (!activeProjectId || !$("artifact-list")) return;
  const { data, error } = await supabase.from("artifacts")
    .select("id,title,artifact_type,metadata,storage_path,created_at")
    .eq("project_id", activeProjectId).order("created_at", { ascending: false }).limit(30);
  if (error) { $("artifact-list").innerHTML = '<p class="empty-state">Laboratoire indisponible pour le moment.</p>'; return; }
  if (!data?.length) { $("artifact-list").innerHTML = '<p class="empty-state">Les livrables des missions et fichiers importés apparaîtront ici.</p>'; return; }
  $("artifact-list").innerHTML = data.map((item) => '<article class="mission-item"><div><strong>'+escapeHtml(item.title)+'</strong><p>'+escapeHtml(String(item.metadata?.output || item.metadata?.filename || "Résultat enregistré").slice(0,240))+'</p><small>'+escapeHtml(item.artifact_type)+' · '+new Date(item.created_at).toLocaleString("fr-FR")+'</small></div>'+(item.storage_path ? '<button class="button button-secondary" type="button" data-lab-download="'+escapeHtml(item.storage_path)+'">Télécharger</button>' : '')+'</article>').join("");
  document.querySelectorAll("[data-lab-download]").forEach((button) => button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      const { data: signed, error: signError } = await supabase.storage.from("laboratoire-central").createSignedUrl(button.dataset.labDownload, 60);
      if (signError) throw signError;
      window.open(signed.signedUrl, "_blank", "noopener,noreferrer");
    } catch (error) { toast(error.message || "Téléchargement impossible."); }
    finally { button.disabled = false; }
  }));
}
async function handleAuth() {
  const { data: { session } } = await supabase.auth.getSession();
  currentUser = session?.user ?? null;
  if (!currentUser) { showAuth(); return; }
  try {
    await loadDashboard();
  } catch (error) {
    toast(error.message || "Impossible de charger les données.");
  }
}

$("auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = $("email").value.trim();
  const password = $("password").value;
  $("auth-submit").disabled = true;
  setMessage(signUpMode ? "Création du compte…" : "Connexion…");
  try {
    if (signUpMode) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      if (!data.session) {
        setMessage("Compte créé. Consultez votre boîte e-mail pour confirmer l'adresse, puis connectez-vous.");
      } else {
        currentUser = data.user;
        await handleAuth();
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await handleAuth();
    }
  } catch (error) {
    setMessage(error.message || "Une erreur est survenue.", true);
  } finally {
    $("auth-submit").disabled = false;
  }
});

$("auth-toggle").addEventListener("click", () => {
  signUpMode = !signUpMode;
  $("auth-title").textContent = signUpMode ? "Créer un compte" : "Connexion";
  $("auth-subtitle").textContent = signUpMode ? "Créez votre espace NEXTGEN sécurisé." : "Connectez-vous pour retrouver vos projets.";
  $("auth-submit").textContent = signUpMode ? "Créer mon compte" : "Se connecter";
  $("auth-toggle").textContent = signUpMode ? "J'ai déjà un compte" : "Créer un compte";
  $("password").autocomplete = signUpMode ? "new-password" : "current-password";
  setMessage("");
});


$("browser-run-test")?.addEventListener("click", async () => {
  const button = $("browser-run-test");
  if (!button || button.disabled) return;
  button.disabled = true;
  button.textContent = "Test en cours…";
  $("browser-run-status").textContent = "Ouverture contrôlée de example.com…";
  $("browser-run-status").classList.remove("is-warning");
  try {
    const { data, error } = await supabase.functions.invoke("browser-run-test", { body: {} });
    if (error) throw error;
    if (data?.status !== "success") throw new Error(data?.message || "Le test Browser Run a échoué.");
    toast("Browser Run réussi : " + (data.page_title || "page chargée") + ".");
  } catch (error) {
    toast(error.message || "Test Browser Run indisponible.");
  } finally {
    button.textContent = "Tester le navigateur";
    await loadBrowserRunUsage();
  }
});

$("signout").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) toast(error.message);
  currentUser = null;
  projects = [];
  activeProjectId = null;
  showAuth();
});

$("new-project").addEventListener("click", () => $("project-dialog").showModal());
$("project-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("project-name").value.trim();
  const description = $("project-description").value.trim();
  const slug = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  const { data, error } = await supabase.from("projects").insert({ owner_id: currentUser.id, name, slug, description }).select().single();
  if (error) { toast(error.message); return; }
  $("project-dialog").close();
  $("project-form").reset();
  activeProjectId = data.id;
  await loadDashboard();
  toast("Projet créé.");
});

$("new-mission").addEventListener("click", () => {
  if (!projects.length) { toast("Créez d'abord un projet."); return; }
  $("mission-project").value = activeProjectId;
  $("mission-dialog").showModal();
});
$("mission-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = {
    project_id: $("mission-project").value,
    title: $("mission-title").value.trim(),
    objective: $("mission-objective").value.trim(),
    priority: $("mission-priority").value,
    ...($("mission-agent")?.value ? { agent_id: $("mission-agent").value } : {})
  };
  const submit = $("mission-form").querySelector('button[type="submit"]');
  submit.disabled = true;
  let missionCreated = false;
  try {
    const { data, error } = await supabase.functions.invoke("workforce-api/missions", { body: payload });
    if (error) throw error;
    missionCreated = Boolean(data?.mission?.id);
    let executionFailed = false;
    if (missionCreated && !data.requires_approval) {
      const execution = await supabase.functions.invoke("workforce-api/execute", { body: { mission_id: data.mission.id } });
      if (execution.error) throw execution.error;
      executionFailed = execution.data?.status === "failed";
    }
    $("mission-dialog").close();
    $("mission-form").reset();
    await loadMissions();
    await loadArtifacts();
    toast(data?.requires_approval ? "Mission enregistrée : approbation humaine requise avant exécution." : executionFailed ? "Mission lancée, mais au moins une tâche a échoué. Consultez les statuts." : "Mission exécutée. Consultez les livrables dans le Laboratoire central.");
  } catch (error) {
    if (missionCreated) {
      await loadMissions();
      toast("Mission enregistrée, mais son exécution a rencontré une erreur : " + (error.message || "erreur inconnue"));
    } else {
      toast(error.message || "La mission n'a pas pu être enregistrée.");
    }
  } finally {
    submit.disabled = false;
  }
});

$("lab-upload-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const files = Array.from($("lab-files")?.files || []);
  if (!files.length) { toast("Sélectionnez au moins un fichier."); return; }
  if (!currentUser || !activeProjectId) { toast("Connectez-vous et sélectionnez un projet."); return; }
  const button = $("lab-upload-form").querySelector('button[type="submit"]');
  button.disabled = true; button.textContent = "Importation…";
  let uploaded = 0;
  try {
    for (const file of files) {
      if (file.size > 50 * 1024 * 1024) throw new Error(file.name + " dépasse la limite de 50 Mo.");
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = currentUser.id + "/" + activeProjectId + "/" + Date.now() + "-" + safeName;
      const { error: uploadError } = await supabase.storage.from("laboratoire-central").upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (uploadError) throw uploadError;
      const ext = safeName.split(".").pop().toLowerCase();
      const type = ext === "glb" ? "model_3d" : ext === "pdf" ? "document" : ["png","jpg","jpeg"].includes(ext) ? "image" : ext === "zip" ? "archive" : ext === "md" || ext === "txt" ? "document" : "other";
      const { error: rowError } = await supabase.from("artifacts").insert({ project_id: activeProjectId, created_by: currentUser.id, title: file.name, artifact_type: type, storage_path: path, metadata: { filename: file.name, size: file.size, mime_type: file.type || "application/octet-stream" } });
      if (rowError) throw rowError;
      uploaded++;
    }
    $("lab-files").value = "";
    await loadArtifacts();
    toast(uploaded + " fichier(s) ajouté(s) au Laboratoire privé.");
  } catch (error) {
    toast(error.message || "Importation interrompue.");
    await loadArtifacts();
  } finally { button.disabled = false; button.textContent = "Importer les fichiers"; }
});
supabase.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user ?? null;
  if (currentUser) loadDashboard().catch((error) => toast(error.message));
  else showAuth();
});

handleAuth();
