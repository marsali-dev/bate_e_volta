"use strict";

/* A simulação é separada da versão assinada do contrato. */
(function initializePaymentStore() {
  const key = "bate-volta-payments-beta-v1";
  const documentsKey = "bate-volta-payment-documents-beta-v1";

  function read(storageKey) {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    }
    catch {
      return {};
    }
  }

  function get(id) {
    return read(key)[id] || null;
  }

  /* A versão evita sobrescrever ações feitas em outra aba. */
  function save(id, state, expectedVersion) {
    const all = read(key);
    const version = all[id]?.version || 0;
    if (version !== expectedVersion) {
      throw new Error("A simulação mudou em outra aba. Recarregue o painel.");
    }
    all[id] = { state, version: version + 1 };
    localStorage.setItem(key, JSON.stringify(all));
    return all[id];
  }

  function documents(id) {
    return read(documentsKey)[id] || [];
  }

  async function attach(id, category, file) {
    const allowed = ["application/pdf", "image/png", "image/jpeg"];
    if (!file || !allowed.includes(file.type) || file.size > window.PaymentConfig.maxAttachmentBytes) {
      throw new Error("Escolha um PDF, PNG ou JPEG de até 800 KB.");
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
      reader.readAsDataURL(file);
    });
    const all = read(documentsKey);
    const list = all[id] || [];
    if (list.length >= 4) throw new Error("O limite é de quatro anexos por simulação.");
    list.push({ category, name: file.name, dataUrl, at: new Date().toISOString() });
    all[id] = list;
    localStorage.setItem(documentsKey, JSON.stringify(all));
  }

  window.PaymentStore = { key, documentsKey, get, save, documents, attach };
})();
