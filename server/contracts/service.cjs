"use strict";

/* O servidor local serve arquivos. Nenhum contrato sai para um provedor externo. */
const config = require("../../scripts/payments/config.js");

function createContractService(sendJson) {
  async function generateDraft(request, response) {
    return sendJson(response, 410, {
      error: "Geração externa desativada. Use os modelos locais da beta.",
    });
  }

  return {
    feeBps: config.commissionBps,
    aiEnabled: false,
    generateDraft,
  };
}

module.exports = { createContractService };
