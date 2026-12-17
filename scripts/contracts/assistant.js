"use strict";

/* A beta usa modelos locais e nunca envia dados a um provedor de IA. */
(function initializeContractAssistant() {
  async function getConfig() {
    return {
      aiEnabled: false,
      feeBps: window.PaymentConfig.commissionBps,
    };
  }

  /* Simula a espera do assistente e produz um texto inteiramente local. */
  function generateDraft(data, signal, feeBps) {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(new DOMException("Cancelado", "AbortError"));
        return;
      }
      const cancel = () => {
        window.clearTimeout(timer);
        reject(new DOMException("Cancelado", "AbortError"));
      };
      const timer = window.setTimeout(() => {
        signal.removeEventListener("abort", cancel);
        resolve(window.ContractTemplates.buildDraft(data, undefined, feeBps));
      }, 450);
      signal.addEventListener("abort", cancel, { once: true });
    });
  }

  window.ContractAssistant = { getConfig, generateDraft };
})();
