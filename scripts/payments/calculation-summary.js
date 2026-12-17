"use strict";

/* Distribui os centavos da comissão pelos pagamentos, preservando o total. */
(function initializePaymentSummary() {
  const calc = window.PaymentCalculations;

  function itemFees(state, index, amount) {
    const items = state.items;
    const size = items[index].amount;
    const total = items.reduce((sum, item) => sum + item.amount, 0);
    const before = items.slice(0, index).reduce((sum, item) => sum + item.amount, 0);
    const commissionBefore = calc.percentage(before, state.feeBps);
    const commissionAfter = calc.percentage(before + size, state.feeBps);
    const fullCommission = commissionAfter - commissionBefore;
    const commission = calc.ratio(fullCommission, amount, size);
    let fullMethod;

    if (state.methodFeePayer === "supplier") {
      const totalCommission = calc.percentage(total, state.feeBps);
      const remaining = total - totalCommission;
      const totalMethod = Math.min(calc.percentage(total, state.methodFeeBps), remaining);
      const methodBefore = calc.ratio(totalMethod, before - commissionBefore, remaining);
      const methodAfter = calc.ratio(totalMethod, before + size - commissionAfter, remaining);
      fullMethod = methodAfter - methodBefore;
      const combined = calc.ratio(fullCommission + fullMethod, amount, size);
      return { commission, method: combined - commission };
    }

    fullMethod = calc.percentage(before + size, state.methodFeeBps)
      - calc.percentage(before, state.methodFeeBps);
    return { commission, method: calc.ratio(fullMethod, amount, size) };
  }

  function summarize(state) {
    let paid = 0;
    let refunded = 0;
    let commission = 0;
    let methodFee = 0;
    let released = 0;
    state.items.forEach((item, index) => {
      const balance = item.paid - item.refunded;
      paid += item.paid;
      refunded += item.refunded;
      const fees = itemFees(state, index, balance);
      commission += fees.commission;
      methodFee += fees.method;
      const releasedFees = itemFees(state, index, item.released);
      released += item.released - releasedFees.commission
        - (state.methodFeePayer === "supplier" ? releasedFees.method : 0);
    });
    const balance = paid - refunded;
    const total = state.items.reduce((sum, item) => sum + item.amount, 0);
    const plannedCommission = calc.percentage(total, state.feeBps);
    const rawMethod = calc.percentage(total, state.methodFeeBps);
    const plannedMethod = state.methodFeePayer === "supplier"
      ? Math.min(rawMethod, total - plannedCommission) : rawMethod;
    const net = balance - commission - (state.methodFeePayer === "supplier" ? methodFee : 0);
    return {
      total, paid, refunded, balance, commission, methodFee, net, released,
      pending: state.cancelled ? 0 : total - balance,
      held: net - released,
      plannedCommission,
      plannedNet: total - plannedCommission - (state.methodFeePayer === "supplier" ? plannedMethod : 0),
      plannedMethod,
    };
  }

  function paymentBreakdown(state, index) {
    const item = state.items[index];
    const { commission, method } = itemFees(state, index, item.amount);
    return {
      commission,
      method,
      net: item.amount - commission - (state.methodFeePayer === "supplier" ? method : 0),
    };
  }

  window.PaymentSummary = { summarize, paymentBreakdown };
})();
