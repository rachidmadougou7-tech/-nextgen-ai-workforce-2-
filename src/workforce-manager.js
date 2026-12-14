/**
 * NEXTGEN AI WORKFORCE — deterministic orchestration core (MVP).
 *
 * This module plans and tracks work. It does not call an AI provider,
 * execute shell commands, access files, or persist data between processes.
 * Real specialist adapters must be explicitly supplied by the application.
 */

export const SPECIALISTS = Object.freeze({
  workforce_manager: {
    id: "workforce_manager",
    name: "Workforce Manager",
    description: "Mission planning, specialist coordination, approvals and progress tracking."
  },
  software_engineer: {
    id: "software_engineer",
    name: "Software Engineer",
    description: "Implementation, code changes and technical integration."
  },
  web_researcher: {
    id: "web_researcher",
    name: "Web Researcher",
    description: "Source-based research and current information gathering."
  },
  three_d_architect: {
    id: "three_d_architect",
    name: "3D Architect",
    description: "World layout, architecture, environments and 3D specifications."
  },
  quality_assurance: {
    id: "quality_assurance",
    name: "Quality Assurance",
    description: "Tests, verification, risk review and acceptance checks."
  },
  knowledge_manager: {
    id: "knowledge_manager",
    name: "Knowledge Manager",
    description: "Documentation, decisions, project memory and delivery records."
  }
});

const MATCHERS = [
  ["workforce_manager", /\b(coordinate|coordination|orchestrate|orchestration|planifier|planification|répartir|répartition|coordonner|gestion d'équipe)\b/i],
  ["web_researcher", /\b(research|researcher|web|internet|source|sources|news|compare|comparison|rechercher|recherche|internet|actualité|actualités|sources|comparaison)\b/i],
  ["three_d_architect", /\b(3d|three.?dimensional|architecture|architect|city|ville|building|tower|district|environment|level design|nova city|nova tower|modélisation|bâtiment|quartier)\b/i],
  ["software_engineer", /\b(code|coding|software|app|application|api|backend|frontend|database|bug|build|implement|develop|program|site|website|développer|développement|programmer|application|base de données)\b/i],
  ["quality_assurance", /\b(test|tests|testing|verify|verification|audit|review|quality|validate|check|vérifier|vérification|tester|tests|audit|qualité)\b/i],
  ["knowledge_manager", /\b(document|documentation|specification|specifications|roadmap|decision|archive|report|cahier des charges|documenter|documentation|rapport|archiver)\b/i]
];

const APPROVAL_FLAGS = new Set(["spending", "destructive_change", "public_deployment", "public_publication"]);

function requireText(value, field) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`${field} must be a non-empty string.`);
  }
  return value.trim();
}

function copy(value) {
  return structuredClone(value);
}

function selectSpecialists(objective, explicitSpecialists = []) {
  const selected = new Set();
  for (const [id, matcher] of MATCHERS) {
    if (matcher.test(objective)) selected.add(id);
  }
  for (const id of explicitSpecialists) {
    if (!Object.hasOwn(SPECIALISTS, id)) {
      throw new Error(`Unknown specialist: ${id}`);
    }
    selected.add(id);
  }
  if (selected.size === 0) selected.add("software_engineer");
  return [...selected];
}

export function createWorkforceManager({ now = () => new Date().toISOString() } = {}) {
  const missions = new Map();

  function planMission({
    title,
    objective,
    projectId = "general",
    requestedBy = "user",
    riskFlags = [],
    specialists = []
  }) {
    const cleanTitle = requireText(title, "title");
    const cleanObjective = requireText(objective, "objective");
    const cleanProjectId = requireText(projectId, "projectId");
    const cleanRequestedBy = requireText(requestedBy, "requestedBy");

    if (!Array.isArray(riskFlags) || !Array.isArray(specialists)) {
      throw new TypeError("riskFlags and specialists must be arrays.");
    }
    const unknownFlags = riskFlags.filter(flag => !APPROVAL_FLAGS.has(flag));
    if (unknownFlags.length) {
      throw new Error(`Unknown risk flag(s): ${unknownFlags.join(", ")}`);
    }

    const id = `mission_${crypto.randomUUID()}`;
    const specialistIds = selectSpecialists(cleanObjective, specialists);
    const needsApproval = riskFlags.length > 0;
    const mission = {
      id,
      title: cleanTitle,
      objective: cleanObjective,
      projectId: cleanProjectId,
      requestedBy: cleanRequestedBy,
      riskFlags: [...new Set(riskFlags)],
      status: needsApproval ? "awaiting_approval" : "planned",
      approval: needsApproval ? null : { approved: true, approvedBy: "policy", at: now() },
      createdAt: now(),
      updatedAt: now(),
      tasks: specialistIds.map((agentId, index) => ({
        id: `${id}_task_${index + 1}`,
        agentId,
        agentName: SPECIALISTS[agentId].name,
        instruction: `Contribute to the mission: ${cleanObjective}`,
        status: "queued",
        result: null,
        error: null
      }))
    };
    missions.set(id, mission);
    return copy(mission);
  }

  function approveMission(missionId, { approved, approvedBy }) {
    const mission = missions.get(requireText(missionId, "missionId"));
    if (!mission) throw new Error("Mission not found.");
    if (mission.status !== "awaiting_approval") {
      throw new Error("This mission is not waiting for approval.");
    }
    const approver = requireText(approvedBy, "approvedBy");
    mission.approval = { approved: Boolean(approved), approvedBy: approver, at: now() };
    mission.status = approved ? "planned" : "rejected";
    mission.updatedAt = now();
    return copy(mission);
  }

  async function executeMission(missionId, { agentAdapters = {} } = {}) {
    const mission = missions.get(requireText(missionId, "missionId"));
    if (!mission) throw new Error("Mission not found.");
    if (mission.status === "awaiting_approval") {
      throw new Error("Mission requires human approval before execution.");
    }
    if (mission.status === "rejected") throw new Error("Mission was rejected.");
    if (mission.status === "completed") return copy(mission);
    if (!agentAdapters || typeof agentAdapters !== "object") {
      throw new TypeError("agentAdapters must be an object.");
    }

    mission.status = "in_progress";
    mission.updatedAt = now();

    for (const task of mission.tasks) {
      const adapter = agentAdapters[task.agentId];
      if (typeof adapter !== "function") {
        task.status = "blocked";
        task.error = "No adapter connected for this specialist.";
        continue;
      }
      task.status = "in_progress";
      try {
        const result = await adapter({
          mission: copy({ ...mission, tasks: [] }),
          task: copy(task)
        });
        task.result = result ?? null;
        task.status = "completed";
        task.error = null;
      } catch (error) {
        task.status = "failed";
        task.error = error instanceof Error ? error.message : "Specialist failed.";
      }
    }

    const statuses = mission.tasks.map(task => task.status);
    if (statuses.every(status => status === "completed")) {
      mission.status = "completed";
    } else if (statuses.some(status => status === "failed")) {
      mission.status = "failed";
    } else {
      mission.status = "blocked";
    }
    mission.updatedAt = now();
    return copy(mission);
  }

  function getMission(missionId) {
    const mission = missions.get(requireText(missionId, "missionId"));
    return mission ? copy(mission) : null;
  }

  function listMissions({ projectId } = {}) {
    const all = [...missions.values()];
    return copy(projectId ? all.filter(item => item.projectId === projectId) : all);
  }

  return Object.freeze({ planMission, approveMission, executeMission, getMission, listMissions });
}
