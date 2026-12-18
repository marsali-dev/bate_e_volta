"use strict";

/* Regras demonstrativas centralizadas. Todos os valores monetários usam centavos. */
globalThis.PaymentConfig = Object.freeze({
  commissionBps: 500,
  defaultMethodFeeBps: 0,
  maxInstallments: 24,
  maxAttachmentBytes: 800 * 1024,
  // Tarifas ilustrativas da beta, em pontos-base e centavos.
  tariffs: Object.freeze({
    pix: Object.freeze({ label: "Pix", bps: 50, fixedCents: 0 }),
    boleto: Object.freeze({ label: "Boleto bancário", bps: 0, fixedCents: 200 }),
    debit: Object.freeze({ label: "Cartão de débito", bps: 150, fixedCents: 0 }),
    credit: Object.freeze({
      label: "Cartão de crédito", bps: 350, extraInstallmentBps: 50,
      fixedCents: 0, maxCardInstallments: 12,
    }),
  }),
});

/* O servidor local lê a mesma configuração usada pelo navegador. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = globalThis.PaymentConfig;
}
