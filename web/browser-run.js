import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

function initBrowserRunTest() {
  const button = document.getElementById("browser-run-test");
  const status = document.getElementById("browser-run-status");
  if (!button || !status) return;

  button.addEventListener("click", async () => {
    if (button.dataset.running === "true") return;
    button.dataset.running = "true";
    button.disabled = true;
    button.textContent = "Test en cours…";
    status.textContent = "Vérification de la session sécurisée…";
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session?.access_token) {
        throw new Error("Session expirée : déconnectez-vous puis reconnectez-vous avant le test.");
      }

      status.textContent = "Connexion au navigateur distant Cloudflare…";
      const { data, error } = await supabase.functions.invoke("browser-run-test", { body: {} });
      if (error) {
        let detail = error.message || "Erreur de connexion à la fonction.";
        try {
          const body = await error.context?.json?.();
          if (body?.message) {
            detail = body.message;
            if (body.status === "configuration_missing") {
              detail += " Diagnostic sécurisé — jeton API présent : " + (body.has_api_token ? "oui" : "non")
                + " ; identifiant du compte présent : " + (body.has_account_id ? "oui" : "non") + ".";
            }
          }
        } catch {}
        throw new Error(detail);
      }
      if (data?.status === "configuration_missing") {
        const detail = "Configuration incomplète — jeton API présent : " + (data.has_api_token ? "oui" : "non")
          + " ; identifiant du compte présent : " + (data.has_account_id ? "oui" : "non") + ".";
        throw new Error(detail);
      }
      if (data?.status !== "success") {
        throw new Error(data?.message || data?.error || "Le test du navigateur a échoué.");
      }
      const elapsed = data.browser_time_ms ? " · " + data.browser_time_ms + " ms" : "";
      status.textContent = "Réussi : " + (data.page_title || "Page chargée") + elapsed;
      button.textContent = "Test réussi";
      button.dataset.running = "false";
      button.disabled = true;
      return;
    } catch (error) {
      const message = error?.message || "Erreur inconnue pendant le test.";
      status.textContent = "Échec : " + message;
      button.textContent = "Réessayer le test";
      button.disabled = false;
      if (typeof window.toast === "function") window.toast(message);
      console.error("[Browser Run diagnostic]", error);
    } finally {
      button.dataset.running = "false";
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initBrowserRunTest, { once: true });
} else {
  initBrowserRunTest();
}
