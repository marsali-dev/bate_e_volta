"use strict";

/* Calcula comissões e tarifas em centavos para cada cobrança do contrato. */
(function initializePaymentSummary() {
  const calc = window.PaymentCalculations;

  function plannedFees(state, index) {
    const item = state.items[index];
    const before = state.items.slice(0, index).reduce((sum, row) => sum + row.amount, 0);
    const commissionBefore = calc.percentage(before, state.feeBps);
    const commissionAfter = calc.percentage(before + item.amount, state.feeBps);
    const commission = commissionAfter - commissionBefore;
    // Distribui o total proporcionalmente para preservar centavos em contratos antigos.
    if (state.methodFeePayer === "supplier" && !state.methodFeeFixedCents) {
      const total = state.items.reduce((sum, row) => sum + row.amount, 0);
      const remaining = total - calc.percentage(total, state.feeBps);
      const methodTotal = Math.min(calc.percentage(total, state.methodFeeBps), remaining);
      const start = calc.ratio(methodTotal, before - commissionBefore, remaining);
      const end = calc.ratio(methodTotal, before + item.amount - commissionAfter, remaining);
      return { commission, method: end - start };
    }
    const rawMethod = calc.percentage(before + item.amount, state.methodFeeBps)
      - calc.percentage(before, state.methodFeeBps) + (state.methodFeeFixedCents || 0);
    const method = state.methodFeePayer === "supplier"
      ? Math.min(rawMethod, item.amount - commission) : rawMethod;
    return { commission, method };
  }

  /* Devoluções simuladas reduzem as taxas proporcionalmente à cobrança. */
  function itemFees(state, index, amount) {
    const size = state.items[index].amount;
    if (!size) return { commission: 0, method: 0 };
    const full = plannedFees(state, index);
    const commission = calc.ratio(full.commission, amount, size);
    if (state.methodFeePayer === "supplier") {
      const combined = calc.ratio(full.commission + full.method, amount, size);
      return { commission, method: combined - commission };
    }
    return { commission, method: calc.ratio(full.method, amount, size) };
  }

  function summarize(state) {
    let paid = 0;
    let refunded = 0;
    let commission = 0;
    let methodFee = 0;
    let released = 0;
    let plannedCommission = 0;
    let plannedMethod = 0;
    let paidMethod = 0;
    state.items.forEach((item, index) => {
      const planned = plannedFees(state, index);
      plannedCommission += planned.commission;
      plannedMethod += planned.method;
      const balance = item.paid - item.refunded;
      paid += item.paid;
      refunded += item.refunded;
      const fees = itemFees(state, index, balance);
      paidMethod += itemFees(state, index, item.paid).method;
      commission += fees.commission;
      methodFee += fees.method;
      const releasedFees = itemFees(state, index, item.released);
      released += item.released - releasedFees.commission
        - (state.methodFeePayer === "supplier" ? releasedFees.method : 0);
    });
    const balance = paid - refunded;
    const total = state.items.reduce((sum, item) => sum + item.amount, 0);
    const net = balance - commission - (state.methodFeePayer === "supplier" ? methodFee : 0);
    const plannedNet = total - plannedCommission
      - (state.methodFeePayer === "supplier" ? plannedMethod : 0);
    const clientTotal = total + (state.methodFeePayer === "client" ? plannedMethod : 0);
    const paidByClient = paid + (state.methodFeePayer === "client" ? paidMethod : 0);
    const refundedToClient = refunded + (state.methodFeePayer === "client" ? paidMethod - methodFee : 0);
    return {
      total, paid, refunded, balance, commission, methodFee, net, released,
      pending: state.cancelled ? 0 : clientTotal - (paidByClient - refundedToClient),
      held: net - released,
      plannedCommission, plannedMethod, plannedNet, clientTotal, paidByClient, refundedToClient,
    };
  }

  function paymentBreakdown(state, index) {
    const item = state.items[index];
    const { commission, method } = plannedFees(state, index);
    return {
      commission, method,
      net: item.amount - commission - (state.methodFeePayer === "supplier" ? method : 0),
    };
  }

  /* A prévia usa as mesmas regras do painel financeiro. */
  function estimate(total, amounts, feeBps, plan) {
    return summarize({
      feeBps,
      methodFeeBps: plan.methodFeeBps,
      methodFeeFixedCents: plan.methodFeeFixedCents || 0,
      methodFeePayer: plan.methodFeePayer,
      items: amounts.map((amount) => ({ amount, paid: 0, refunded: 0, released: 0 })),
    });
  }

  window.PaymentSummary = { summarize, paymentBreakdown, estimate };
})();
