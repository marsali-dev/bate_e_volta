"use strict";

/* O estado exibido combina o contrato, a entrega e a parcela simulada. */
(function initializePaymentStatus() {
  function label(state, item) {
    if (state.dispute) return "Em contestação";
    if (!item.paid && state.cancelled) return "Cancelado";
    if (item.refunded === item.paid && item.paid) return "Devolvido";
    if (item.released === item.amount) return "Repasse simulado";
    if (item.paid > item.refunded && item.paid - item.refunded < item.amount) return "Pagamento parcial";
    if (item.paid > item.refunded) return "Pagamento confirmado";
    if (item.date < state.today) return "Pagamento atrasado";
    if (item.trigger === "delivery" && state.service !== "approved") return "Aguardando entrega";
    if (item.trigger === "milestone" && !item.approved) return "Aguardando aprovação";
    return "Aguardando pagamento";
  }

  function serviceLabel(state) {
    if (state.dispute) return "Em contestação";
    if (state.cancelled) return "Cancelado";
    return {
      awaiting: "Aguardando pagamento inicial",
      ready: "Aguardando início",
      executing: "Serviço em execução",
      delivered: "Aguardando aprovação",
      approved: "Entrega aprovada",
      completed: "Concluído",
    }[state.service] || "Aguardando início";
  }

  window.PaymentStatus = { label, serviceLabel };
})();
