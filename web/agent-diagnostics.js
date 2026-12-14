import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";

const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const clean = (value) => String(value || "Erreur inconnue")
  .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[secret masqué]")
  .replace(/Bearer\s+[A-Za-z0-9._~-]+/gi, "Bearer [secret masqué]")
  .replace(/(api[_-]?key|token|password|secret)\s*[:=]\s*[^\s,;]+/gi, "$1=[secret masqué]")
  .slice(0, 500);

export async function captureAgentError({ agentId = "unknown", projectId = null, stage = "unknown", provider = null, error = null } = {}) {
  const traceId = crypto.randomUUID();
  const status = Number(error?.status || error?.context?.status || error?.cause?.status) || null;
  const message = clean(error?.message || error);
  const retryable = !status || status === 408 || status === 425 || status === 429 || status >= 500;
  const event = {
    trace_id: traceId,
    agent_id: String(agentId).slice(0, 80),
    project_id: projectId || null,
    stage: String(stage).slice(0, 80),
    provider: provider ? String(provider).slice(0, 80) : null,
    error_code: status ? "HTTP_" + status : "CLIENT_OR_RUNTIME_ERROR",
    severity: status === 401 || status === 403 ? "warning" : "error",
    http_status: status,
    retryable,
    message
  };
  console.error("[NEXTGEN_DIAGNOSTIC]", JSON.stringify(event));
  try {
    const { error: insertError } = await client.from("agent_error_events").insert(event);
    if (insertError) console.warn("[NEXTGEN_DIAGNOSTIC_STORE_FAILED]", insertError.message);
  } catch (storeError) {
    console.warn("[NEXTGEN_DIAGNOSTIC_STORE_FAILED]", clean(storeError?.message || storeError));
  }
  return traceId;
}
