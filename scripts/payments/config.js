"use strict";

/* Regras demonstrativas centralizadas. Todos os valores monetários usam centavos. */
globalThis.PaymentConfig = Object.freeze({
  commissionBps: 500,
  defaultMethodFeeBps: 0,
  maxInstallments: 24,
  maxAttachmentBytes: 800 * 1024,
});

/* O servidor local lê a mesma configuração usada pelo navegador. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = globalThis.PaymentConfig;
}
