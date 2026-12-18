import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";
import { captureAgentError } from "./agent-diagnostics.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (id) => document.getElementById(id);
const form = $("jarvis-form");
const input = $("jarvis-input");
const send = $("jarvis-send");
const messages = $("jarvis-messages");
const status = $("jarvis-status");
const history = [];
let sending = false;

function addMessage(role, text, sources = [], provider = null) {
  const article = document.createElement("article");
  article.className = `jarvis-message ${role === "user" ? "user" : "assistant"}`;
  const label = document.createElement("strong");
  label.textContent = role === "user" ? "VOUS" : "JARVIS";
  const body = document.createElement("p");
  body.textContent = text;
  article.append(label, body);
  if (role !== "user") {
    const meta = document.createElement("small");
    meta.className = "jarvis-provider";
    meta.textContent = provider ? "FOURNISSEUR CONFIRMÉ PAR LE SERVEUR : " + provider : "FOURNISSEUR NON RENVOYÉ PAR LE SERVEUR";
    article.append(meta);
  }
  if (sources.length) {
    const list = document.createElement("ul");
    list.className = "jarvis-sources";
    for (const source of sources) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = source.title || source.url;
      item.append(link);
      list.append(item);
    }
    article.append(list);
  }
  messages.append(article);
  messages.scrollTop = messages.scrollHeight;
  return article;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message || sending) return;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) { status.textContent = "Connectez-vous pour utiliser JARVIS."; return; }
  sending = true;
  send.disabled = true;
  addMessage("user", message);
  const pending = addMessage("assistant", "J'analyse votre demande…");
  pending.classList.add("pending");
  input.value = "";
  status.textContent = "JARVIS traite votre demande…";
  try {
    const { data, error } = await supabase.functions.invoke("jarvis-assistant", {
      body: { message, history: history.slice(-10) }
    });
    if (error) throw error;
    if (!data?.reply) throw new Error(data?.error || "Réponse vide du service.");
    pending.remove();
    addMessage("assistant", data.reply, data.sources || [], data.provider || null);
    history.push({ role: "user", text: message }, { role: "model", text: data.reply });
    status.textContent = Number.isInteger(data.remaining_today)
      ? `Demandes restantes aujourd'hui : ${data.remaining_today} sur 20.`
      : "Réponse reçue.";
  } catch (error) {
    await captureAgentError({ agentId: "jarvis", stage: "assistant_request", provider: "gemini_tavily", error });
    pending.remove();
    addMessage("assistant", error.message || "JARVIS est temporairement indisponible.");
    status.textContent = "Vérifiez la configuration de la fonction et des clés API dans Supabase.";
  } finally {
    sending = false;
    send.disabled = false;
    input.focus();
  }
});

supabase.auth.onAuthStateChange((_event, session) => {
  if (!session) status.textContent = "Connectez-vous pour utiliser JARVIS.";
});
