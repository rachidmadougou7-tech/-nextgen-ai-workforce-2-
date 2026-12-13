const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const specialistMatchers: Array<[string, RegExp]> = [
  ["web_researcher", /(research|recherche|web|internet|source|actualité|actualités|compare|comparaison)/i],
  ["three_d_architect", /(3d|nova city|nova tower|architecture|architect|ville|bâtiment|quartier|modélisation)/i],
  ["software_engineer", /(code|coding|software|application|api|backend|frontend|database|bug|développer|développement|programmer)/i],
  ["quality_assurance", /(test|tester|vérifier|vérification|audit|qualité|validation|validate)/i],
  ["knowledge_manager", /(document|documentation|roadmap|décision|archive|rapport|cahier des charges)/i],
];

const approvalMatcher =
  /(spend|spending|purchase|buy|payment|pay|delete|remove|destroy|deploy|publish|dépense|payer|achat|supprimer|effacer|détruire|déployer|publier)/i;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const apiKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const authorization = req.headers.get("Authorization");

  if (!supabaseUrl || !apiKey) {
    return json({ error: "Server configuration is incomplete." }, 500);
  }
  if (!authorization?.startsWith("Bearer ")) {
    return json({ error: "Authentication is required." }, 401);
  }

  const headers = {
    apikey: apiKey,
    Authorization: authorization,
    "Content-Type": "application/json",
  };

  const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: apiKey, Authorization: authorization },
  });
  if (!authResponse.ok) {
    return json({ error: "The supplied session is invalid or expired." }, 401);
  }
  const user = await authResponse.json();

  const url = new URL(req.url);
  if (req.method === "GET" && (url.pathname.endsWith("/health") || url.pathname.endsWith("/"))) {
    return json({
      service: "NEXTGEN AI WORKFORCE API",
      status: "online",
      authenticated: true,
      user_id: user.id,
      capabilities: ["mission_planning", "specialist_routing", "approval_tracking"],
      limitations: ["No AI provider is connected yet.", "Tasks are planned but not executed."],
    });
  }

  if (req.method !== "POST" || !url.pathname.endsWith("/missions")) {
    return json({ error: "Route not found." }, 404);
  }

  let input: Record<string, unknown>;
  try {
    input = await req.json();
  } catch {
    return json({ error: "A valid JSON body is required." }, 400);
  }

  const projectId = typeof input.project_id === "string" ? input.project_id : "";
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const objective = typeof input.objective === "string" ? input.objective.trim() : "";
  const priority = typeof input.priority === "string" ? input.priority : "normal";

  if (!/^[0-9a-f-]{36}$/i.test(projectId)) {
    return json({ error: "project_id must be a valid UUID." }, 400);
  }
  if (!title || title.length > 180 || !objective || objective.length > 10000) {
    return json({ error: "A title (1–180 characters) and objective (1–10000 characters) are required." }, 400);
  }
  if (!["low", "normal", "high", "urgent"].includes(priority)) {
    return json({ error: "priority must be low, normal, high or urgent." }, 400);
  }

  const requiresApproval = approvalMatcher.test(`${title} ${objective}`);
  const status = requiresApproval ? "awaiting_approval" : "planned";
  const selectedAgents = new Set<string>(["workforce_manager"]);
  for (const [agentId, matcher] of specialistMatchers) {
    if (matcher.test(objective)) selectedAgents.add(agentId);
  }
  if (selectedAgents.size === 1) selectedAgents.add("software_engineer");

  const missionResponse = await fetch(`${supabaseUrl}/rest/v1/missions`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify({
      project_id: projectId,
      created_by: user.id,
      title,
      objective,
      priority,
      requires_approval: requiresApproval,
      status,
    }),
  });

  const missionBody = await missionResponse.json().catch(() => null);
  if (!missionResponse.ok || !Array.isArray(missionBody) || !missionBody[0]?.id) {
    return json({ error: "The mission could not be saved. Check project access and database policies.", details: missionBody }, missionResponse.status || 400);
  }
  const mission = missionBody[0];

  const taskRows = [...selectedAgents].map((agentId) => ({
    mission_id: mission.id,
    agent_id: agentId,
    title: `Contribution — ${agentId.replaceAll("_", " ")}`,
    instructions: `Contribute to this mission: ${objective}`,
    status: "queued",
  }));

  const tasksResponse = await fetch(`${supabaseUrl}/rest/v1/agent_tasks`, {
    method: "POST",
    headers,
    body: JSON.stringify(taskRows),
  });
  if (!tasksResponse.ok) {
    const details = await tasksResponse.text();
    return json({
      error: "The mission was saved, but task creation needs attention.",
      mission_id: mission.id,
      details,
    }, 502);
  }

  if (requiresApproval) {
    await fetch(`${supabaseUrl}/rest/v1/approvals`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        mission_id: mission.id,
        requested_by: user.id,
        action_type: "sensitive_operation",
        reason: "This mission appears to involve spending, deletion, deployment or publication. Human approval is required before any such action.",
        status: "pending",
      }),
    });
  }

  await fetch(`${supabaseUrl}/rest/v1/audit_events`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      project_id: projectId,
      actor_id: user.id,
      event_type: "mission.created",
      entity_type: "mission",
      entity_id: mission.id,
      details: { status, assigned_agents: [...selectedAgents], requires_approval: requiresApproval },
    }),
  });

  return json({
    mission,
    assigned_agents: [...selectedAgents],
    requires_approval: requiresApproval,
    execution_status: "planned_only",
    message: "Mission planned. Specialist tasks have been queued; no AI task execution has occurred.",
  }, 201);
});
