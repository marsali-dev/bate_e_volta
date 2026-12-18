"use strict";

/* Máquina de estados da demonstração. Nenhuma ação movimenta dinheiro real. */
(function initializePaymentSimulation() {
  const calc = window.PaymentCalculations;
  const plans = window.PaymentPlans;
  const history = window.PaymentHistory;

  function create(contract) {
    const plan = plans.normalize(contract.data.terms?.paymentPlan);
    const schedule = plans.schedule(plan, contract.data.valueCents, contract.data.deadline);
    const initial = schedule.some((item) => item.trigger === "initial");
    const state = {
      feeBps: contract.feeBps ?? window.PaymentConfig.commissionBps,
      methodFeeBps: plan.methodFeeBps,
      methodFeeFixedCents: plan.methodFeeFixedCents || 0,
      method: plan.method,
      cardInstallments: plan.cardInstallments,
      methodFeePayer: plan.methodFeePayer,
      today: calc.localDate(),
      service: initial ? "awaiting" : "ready",
      cancelled: false,
      dispute: null,
      items: schedule.map((item) => ({
        ...item, paid: 0, refunded: 0, released: 0, approved: false,
      })),
      history: [],
    };
    log(state, "Contrato assinado. Calendário criado para simulação.");
    return state;
  }

  function log(state, message) {
    history.add(state, message);
  }

  function allowedPayment(state, item) {
    if (state.cancelled || state.dispute || state.service === "completed") return false;
    if (item.trigger === "delivery" && !["approved", "completed"].includes(state.service)) return false;
    if (item.trigger === "milestone" && !item.approved) return false;
    return item.paid - item.refunded < item.amount;
  }

  function apply(original, action, options = {}) {
    const state = JSON.parse(JSON.stringify(original));
    const item = state.items.find((row) => row.id === Number(options.id));
    const require = (condition, message) => {
      if (!condition) throw new Error(message);
    };
    const active = !state.cancelled && !state.dispute && state.service !== "completed";

    switch (action) {
      case "pay":
        require(item && allowedPayment(state, item), "Esta parcela ainda não pode ser paga.");
        item.paid += item.amount - (item.paid - item.refunded);
        if (state.service === "awaiting" &&
          state.items.filter((row) => row.trigger === "initial")
            .every((row) => row.paid - row.refunded === row.amount)) {
          state.service = "ready";
        }
        log(state, item.label + " · pagamento confirmado na simulação.");
        break;
      case "start":
        require(active && state.service === "ready", "O serviço ainda não pode iniciar.");
        state.service = "executing";
        log(state, "Início do serviço simulado.");
        break;
      case "deliver":
        require(active && state.service === "executing", "Inicie o serviço antes de apresentar a entrega.");
        require(state.items.filter((row) => row.trigger === "milestone").every((row) => row.approved),
          "Aprove as etapas antes de apresentar a entrega final.");
        state.service = "delivered";
        log(state, "Entrega apresentada para aprovação.");
        break;
      case "approve":
        require(active && state.service === "delivered", "Não há entrega aguardando aprovação.");
        state.service = "approved";
        log(state, "Entrega aprovada na simulação.");
        break;
      case "stage":
        require(active && state.service === "executing" && item &&
          item.trigger === "milestone" && !item.approved, "Etapa indisponível para aprovação.");
        item.approved = true;
        log(state, item.label + " · etapa aprovada.");
        break;
      case "revision":
        require(active && state.service === "delivered", "Apresente uma entrega antes de solicitar ajustes.");
        state.service = "executing";
        log(state, "Ajustes solicitados. Serviço voltou à execução.");
        break;
      case "release":
        require(!state.cancelled && !state.dispute && item && item.paid > item.refunded &&
          item.released < item.paid - item.refunded, "Não há saldo confirmado disponível para repasse.");
        item.released = item.paid - item.refunded;
        log(state, item.label + " · repasse simulado à prestadora.");
        break;
      case "delay":
        require(active && item && item.paid - item.refunded < item.amount, "Escolha uma parcela ainda não paga.");
        state.today = [state.today, calc.addDays(item.date, 1)].sort().pop();
        log(state, item.label + " · atraso simulado em " + calc.dateLabel(state.today) + ".");
        break;
      case "dispute":
        require(active, "Não é possível abrir contestação neste estado.");
        state.dispute = { reason: options.reason || "Contestação demonstrativa" };
        log(state, "Contestação aberta · " + state.dispute.reason + ".");
        break;
      case "resolve":
        require(state.dispute, "Não há contestação aberta.");
        state.dispute = null;
        log(state, "Contestação encerrada na simulação.");
        break;
      case "cancel":
        require(!state.cancelled && state.service !== "completed", "Contrato indisponível para cancelamento.");
        state.cancelled = true;
        state.dispute = null;
        log(state, "Contrato cancelado na simulação. Valores pagos permanecem no histórico.");
        break;
      case "refund": {
        const amount = Number(options.amount);
        require(item && Number.isSafeInteger(amount) && amount > 0 &&
          amount <= item.paid - item.refunded, "Informe um valor até o saldo pago da parcela.");
        item.refunded += amount;
        item.released = Math.min(item.released, item.paid - item.refunded);
        if (state.service === "completed") state.service = "approved";
        if (item.trigger === "initial" && state.service === "ready") state.service = "awaiting";
        log(state, item.label + " · devolução simulada de " + calc.money(amount) + ".");
        break;
      }
      case "complete":
        require(active && state.service === "approved" &&
          state.items.every((row) => row.released === row.amount),
        "Aprove a entrega e conclua todos os repasses antes de finalizar.");
        state.service = "completed";
        log(state, "Serviço concluído · avaliação disponível.");
        break;
      case "evaluate":
        require(!state.cancelled && !state.dispute && state.service === "completed",
          "Conclua o serviço antes de avaliar.");
        require(Number.isInteger(options.rating) && options.rating >= 1 && options.rating <= 5,
          "Escolha uma avaliação de 1 a 5.");
        state.rating = options.rating;
        log(state, "Avaliação demonstrativa registrada · " + options.rating + "/5.");
        break;
      default:
        throw new Error("Ação desconhecida.");
    }
    return state;
  }

  window.PaymentSimulation = { create, apply, allowedPayment, log };
})();
