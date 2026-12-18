"use strict";

/* Rascunhos locais por conversa e perfil. Não alteram versões assinadas. */
(function initializeContractDraftCache(root) {
  function key(caseId, role) {
    return `bate-volta-contract-autosave-v1:${encodeURIComponent(caseId)}:${role}`;
  }

  function read(caseId, role, version, instanceId) {
    try {
      const item = JSON.parse(root.localStorage.getItem(key(caseId, role)) || "null");
      return item && item.version === version && item.instanceId === (instanceId || null)
        ? item : null;
    }
    catch {
      return null;
    }
  }

  function write(caseId, role, version, instanceId, data, manuallyEdited) {
    try {
      root.localStorage.setItem(key(caseId, role), JSON.stringify({
        version,
        instanceId: instanceId || null,
        data,
        manuallyEdited,
      }));
      return true;
    }
    catch {
      return false;
    }
  }

  function clear(caseId, role) {
    try {
      root.localStorage.removeItem(key(caseId, role));
    }
    catch {
      // O contrato salvo continua disponível se o cache estiver bloqueado.
    }
  }

  const api = { read, write, clear };
  root.ContractDraftCache = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
