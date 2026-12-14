import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";
import { openSoftwareEngineerWorkspace } from "./agent-workspace.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (id) => document.getElementById(id);
let currentUser = null;
let projects = [];
let activeProjectId = null;
let signUpMode = false;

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
  const [{ data: projectRows, error: projectError }, { data: agents, error: agentError }] = await Promise.all([
    supabase.from("projects").select("id,name,slug,description,status,created_at").order("created_at", { ascending: true }),
    supabase.from("agent_catalog").select("id,display_name,description,specialty").order("display_name")
  ]);
  if (projectError) throw projectError;
  if (agentError) throw agentError;
  projects = projectRows ?? [];
  if (!projects.length) await ensurePilotProject();
  if (!activeProjectId || !projects.some((p) => p.id === activeProjectId)) activeProjectId = projects[0]?.id ?? null;

  $("project-count").textContent = String(projects.length);
  $("agent-count").textContent = String(agents?.length ?? 0);
  $("project-list").innerHTML = projects.map((p) => `
    <button class="project-item ${p.id === activeProjectId ? "active" : ""}" data-project="${p.id}" type="button">
      <span><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(p.description || "Espace de travail")}</small></span>
      <span class="tag">${escapeHtml(p.status)}</span>
    </button>`).join("");
  $("agent-list").innerHTML = (agents ?? []).map((agent) => {
    const isPilot = /software[ _-]?engineer/i.test([agent.id, agent.display_name, agent.specialty].filter(Boolean).join(" "));
    return isPilot
      ? `<button class="agent-item agent-card-button" data-agent-pilot="software-engineer" type="button" aria-label="Ouvrir le bureau 3D Software Engineer">
          <span class="agent-icon">${escapeHtml(agent.display_name.slice(0,1))}</span>
          <span><strong>${escapeHtml(agent.display_name)}</strong><small>${escapeHtml(agent.description)}</small><span class="agent-open-hint">OUVRIR LE BUREAU 3D PILOTE ↗</span></span>
          <span class="agent-state">APERÇU</span></button>`
      : `<div class="agent-item"><span class="agent-icon">${escapeHtml(agent.display_name.slice(0,1))}</span>
          <span><strong>${escapeHtml(agent.display_name)}</strong><small>${escapeHtml(agent.description)}</small></span>
          <span class="agent-state">RÔLE PRÉVU</span></div>`;
  }).join("");
  document.querySelector("[data-agent-pilot='software-engineer']")?.addEventListener("click", () => {
    openSoftwareEngineerWorkspace({
      modelUrl: new URL("./assets/agents/imageto3d-textured-model.glb", import.meta.url).href,
      onPrepareMission: () => {
        $("agent-workspace-dialog").close();
        if (!projects.length) { toast("Créez d'abord un projet."); return; }
        $("mission-project").value = activeProjectId;
        $("mission-title").value = "Mission Software Engineer";
        $("mission-objective").value = "Spécialiste demandé : Software Engineer.\n\nDécrivez ici le travail à préparer. Attention : l'affectation directe et l'exécution autonome de cet agent ne sont pas encore connectées.";
        $("mission-dialog").showModal();
        toast("Formulaire général prérempli ; l'agent n'exécutera pas encore cette mission.");
      }
    });
  });
  $("mission-project").innerHTML = projects.map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join("");
  $("mission-project").value = activeProjectId;
  await loadMissions();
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
    priority: $("mission-priority").value
  };
  const submit = $("mission-form").querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const { data, error } = await supabase.functions.invoke("workforce-api/missions", { body: payload });
    if (error) throw error;
    $("mission-dialog").close();
    $("mission-form").reset();
    await loadMissions();
    toast(data?.message || "Mission planifiée.");
  } catch (error) {
    toast("API de planification pas encore déployée ou indisponible. La mission n'a pas été envoyée.");
  } finally {
    submit.disabled = false;
  }
});

supabase.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user ?? null;
  if (currentUser) loadDashboard().catch((error) => toast(error.message));
  else showAuth();
});

handleAuth();
