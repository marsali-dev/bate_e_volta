"use strict";

/* Reúne apenas os registros relacionados à empresa conectada. */
(function initializeCompanyCenterData(root) {
  function sameCompany(account, name, cnpj) {
    if (!account?.name || !name) return false;
    const a = String(account.cnpj || "").replace(/\D/g, "");
    const b = String(cnpj || "").replace(/\D/g, "");
    if (a.length === 14 && b.length === 14) return a === b;
    return root.ProfileCore.normalize(account.name) === root.ProfileCore.normalize(name);
  }

  function unread(chat, role) {
    return (chat?.messages || []).filter(message =>
      message.senderRole !== "system" && message.senderRole !== role &&
      !(message.readBy || []).includes(role)
    ).length;
  }

  /* A chave financeira inclui a instância e a versão assinada do contrato. */
  function paymentKey(id, contract) {
    return id + ":" + contract.instanceId + ":" + contract.revision;
  }

  function build(input) {
    const { account, publications, contracts, chats, payments, profile } = input;
    const result = {
      own: [], sent: [], conversations: [], contracts: [], opportunities: [],
      unread: 0, received: 0, pendingSignatures: 0, executing: 0,
      receivable: 0, payable: 0, paid: 0, released: 0,
    };
    if (!account) return result;

    publications.forEach(publication => {
      const own = sameCompany(account, publication.company, publication.cnpj);
      const offers = root.ProposalStore.list(publication);
      if (own) {
        result.own.push(publication);
        result.received += offers.length;
      }
      offers.forEach(offer => {
        const supplier = sameCompany(account, offer.supplier, offer.cnpj);
        if (!own && !supplier) return;
        const role = own ? "publicador" : "proponente";
        const id = root.ProposalStore.conversationId(publication.id, offer.id);
        const unreadCount = unread(chats[id], role);
        const conversation = { id, role, publication, offer, unread: unreadCount };
        result.conversations.push(conversation);
        result.unread += unreadCount;
        if (!own) result.sent.push(conversation);

        const contract = contracts[id];
        if (!contract || (contract.status === "draft" && contract.authorRole !== role)) return;
        let state = null;
        let totals = null;
        if (contract.status === "closed" && contract.feePolicy === "supplier-deducted") {
          try {
            state = payments[paymentKey(id, contract)]?.state || input.createPayment(contract);
            totals = input.summarize(state);
          }
          catch {
            // Contratos antigos podem precisar de uma nova versão para a simulação.
            state = null;
          }
        }
        result.contracts.push({ ...conversation, contract, state, totals });
        if (contract.status === "pending" && !contract.changeRequest && !contract.signatures?.[role]) {
          result.pendingSignatures++;
        }
        if (!state || state.cancelled) return;
        if (["executing", "delivered", "approved"].includes(state.service)) result.executing++;
        if (role === "publicador") {
          result.payable += Math.max(0, totals.pending);
          result.paid += Math.max(0, totals.paidByClient - totals.refundedToClient);
        } else {
          result.receivable += Math.max(0, totals.plannedNet - totals.released);
          result.released += Math.max(0, totals.released);
        }
      });
    });

    result.opportunities = root.ProfileRecommendations.recommend(publications, profile)
      .filter(({ record }) => !sameCompany(account, record.company, record.cnpj)
        && root.ProposalStore.canAdd(record, account.cnpj));
    return result;
  }

  const api = { sameCompany, unread, paymentKey, build };
  root.CompanyCenterData = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
