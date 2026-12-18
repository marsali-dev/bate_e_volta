"use strict";

/* Consulta a tabela da beta e produz a tarifa registrada no contrato. */
(function initializePaymentTariffs(root) {
  const table = root.PaymentConfig.tariffs;

  function quote(method, installments = 1) {
    const rule = table[method];
    if (!rule) throw new Error("Método de pagamento inválido.");
    const count = method === "credit" ? installments : 1;
    if (!Number.isInteger(count) || count < 1 || count > (rule.maxCardInstallments || 1)) {
      throw new Error("Quantidade de parcelas do cartão inválida.");
    }
    return {
      method,
      cardInstallments: count,
      methodFeeBps: rule.bps + (count - 1) * (rule.extraInstallmentBps || 0),
      methodFeeFixedCents: rule.fixedCents,
    };
  }

  function label(plan) {
    if (plan.method === "legacy") return "Tarifa da versão anterior";
    const name = table[plan.method]?.label || "Método não informado";
    return plan.method === "credit" ? `${name} · ${plan.cardInstallments}x` : name;
  }

  function description(plan, money) {
    const percent = (plan.methodFeeBps / 100).toLocaleString("pt-BR");
    const parts = [];
    if (plan.methodFeeBps) parts.push(percent + "%");
    if (plan.methodFeeFixedCents) parts.push(money(plan.methodFeeFixedCents) + " por cobrança");
    return parts.join(" + ") || "Sem tarifa";
  }

  root.PaymentTariffs = { table, quote, label, description };
})(globalThis);
