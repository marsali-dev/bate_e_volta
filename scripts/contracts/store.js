"use strict";

/* Armazena minutas do protótipo e controla a revisão por versão. */
(function initializeContractStore() {
  const key = "bate-volta-contracts-v1";
  const defaultFeeBps = window.PaymentConfig.commissionBps;

  function readAll() {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "{}");
      return saved && typeof saved === "object" && !Array.isArray(saved)
        ? saved
        : {};
    }
    catch {
      return {};
    }
  }

  function get(caseId) {
    return readAll()[caseId] || null;
  }

  function save(caseId, contract, expectedVersion, expectedInstance) {
    const all = readAll();
    const version = all[caseId]?.version || 0;
    if (version !== expectedVersion ||
      (expectedInstance && all[caseId]?.instanceId !== expectedInstance)) {
      throw new Error("O contrato mudou em outra aba. Reabra a minuta antes de continuar.");
    }
    const instanceId = all[caseId]?.instanceId
      || globalThis.crypto?.randomUUID?.()
      || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    all[caseId] = { ...contract, instanceId, version: version + 1 };
    localStorage.setItem(key, JSON.stringify(all));
    return all[caseId];
  }

  /* Exclusão de teste limitada ao contrato desta conversa. */
  function removeForTest(caseId, expectedVersion, expectedInstance) {
    const all = readAll();
    const contract = all[caseId];
    if (!contract || contract.version !== expectedVersion ||
      (expectedInstance && contract.instanceId !== expectedInstance)) {
      throw new Error("O contrato mudou em outra aba. Reabra antes de apagar.");
    }
    delete all[caseId];
    localStorage.setItem(key, JSON.stringify(all));

    try {
      const chatKey = "bate-volta-conversations-v1";
      const chats = JSON.parse(localStorage.getItem(chatKey) || "{}");
      if (Array.isArray(chats[caseId]?.messages)) {
        chats[caseId].messages = chats[caseId].messages.filter(
          (message) => !message.contract && !message.annotation,
        );
        localStorage.setItem(chatKey, JSON.stringify(chats));
      }
    }
    catch {
      // O contrato já foi removido mesmo se o histórico estiver indisponível.
    }
  }

  function statusLabel(contract) {
    if (contract.status === "closed") return "Contrato assinado · Acompanhe a execução";
    if (contract.status === "draft") return "Minuta em preparação";
    return "Aguardando assinatura da outra empresa";
  }

  /* Guarda uma cópia de cada versão enviada para a conversa. */
  function archiveRevision(contract) {
    if (!contract || contract.status === "draft") return contract;
    const revision = contract.revision || 1;
    const snapshot = {
      revision,
      data: contract.data,
      feeBps: contract.feeBps,
      feePayerRole: contract.feePayerRole,
      feePolicy: contract.feePolicy,
      changeRequest: contract.changeRequest,
      authorRole: contract.authorRole,
      signatures: contract.signatures || {},
      status: contract.status,
      updatedAt: contract.updatedAt,
    };
    const revisions = (contract.revisions || [])
      .filter((item) => item.revision !== revision);
    return { ...contract, revision, revisions: [...revisions, snapshot] };
  }

  function getRevision(contract, revision) {
    if (!contract) return null;
    const current = contract.revision || (contract.status === "draft" ? 0 : 1);
    if (revision === current) return contract;
    return (contract.revisions || []).find((item) => item.revision === revision) || null;
  }

  /* Valores em centavos e taxa em pontos base evitam somas de moeda em decimal. */
  function calculateFee(valueCents, feeBps) {
    return Math.round(valueCents * feeBps / 10000);
  }

  window.ContractStore = {
    key,
    defaultFeeBps,
    get,
    list: readAll,
    save,
    removeForTest,
    statusLabel,
    calculateFee,
    archiveRevision,
    getRevision,
  };
})();
