"use strict";

/* Converte condições comerciais em parcelas demonstrativas imutáveis. */
(function initializePaymentPlans() {
  const calc = window.PaymentCalculations;
  const tariffs = window.PaymentTariffs;
  const labels = {
    advance: "Integral antecipado",
    delivery: "Após a entrega",
    entry: "Entrada e saldo na entrega",
    stages: "Por etapas",
    installments: "Parcelamento simulado",
    monthly: "Recorrência mensal",
    commercial: "Prazo comercial",
  };

  function defaults() {
    return {
      mode: "delivery",
      firstDate: calc.localDate(),
      count: 4,
      entryPercent: 30,
      termDays: 30,
      ...tariffs.quote("pix"),
      methodFeePayer: "supplier",
      milestones: [
        { label: "Etapa 1", date: "", percent: 25 },
        { label: "Etapa 2", date: "", percent: 25 },
        { label: "Etapa 3", date: "", percent: 25 },
        { label: "Etapa 4", date: "", percent: 25 },
      ],
    };
  }

  function normalize(plan) {
    // Contratos anteriores conservam a tarifa registrada na assinatura.
    const legacy = plan && !plan.method && Number.isInteger(plan.methodFeeBps);
    return { ...defaults(), ...(plan || {}), ...(legacy ? { method: "legacy" } : {}) };
  }

  function validate(plan, total, deadline) {
    if (!labels[plan.mode] || !Number.isSafeInteger(total) || total <= 0) {
      return "Informe o valor do serviço e a modalidade de pagamento.";
    }
    if (!deadline) return "Informe o prazo de entrega do serviço.";
    if (!plan.firstDate && ["advance", "entry", "installments", "monthly", "commercial"].includes(plan.mode)) {
      return "Informe a data de referência do pagamento.";
    }
    if (["installments", "monthly"].includes(plan.mode) &&
      (!Number.isInteger(plan.count) || plan.count < 2 || plan.count > 24 || total < plan.count)) {
      return "Escolha entre 2 e 24 pagamentos com valor de pelo menos um centavo.";
    }
    if (plan.mode === "entry" &&
      (!Number.isInteger(plan.entryPercent) || plan.entryPercent < 1 || plan.entryPercent > 99)) {
      return "A entrada deve estar entre 1% e 99%.";
    }
    if (plan.mode === "entry") {
      const entry = percentageOfTotal(total, plan.entryPercent);
      if (entry <= 0 || entry >= total) return "O valor deve comportar entrada e saldo de pelo menos um centavo.";
    }
    if (plan.mode === "commercial" && ![30, 60, 90].includes(plan.termDays)) {
      return "Escolha um prazo comercial de 30, 60 ou 90 dias.";
    }
    if (plan.mode === "stages") {
      const rows = plan.milestones || [];
      if (rows.length < 2 || rows.length > 12 ||
        rows.some((row) => !row.label.trim() || !row.date || !validStagePercent(row.percent)) ||
        rows.reduce((sum, row) => sum + Math.round(row.percent * 100), 0) !== 10000) {
        return "Informe nome, data e percentual de cada etapa. A soma deve ser 100%.";
      }
      if (stageAmounts(total, rows.map((row) => row.percent)).some((amount) => amount < 1)) {
        return "Cada etapa deve ter valor de pelo menos um centavo.";
      }
    }
    if (!(tariffs.table[plan.method] || plan.method === "legacy") ||
      (plan.method === "credit" && (!Number.isInteger(plan.cardInstallments) ||
        plan.cardInstallments < 1 || plan.cardInstallments > tariffs.table.credit.maxCardInstallments)) ||
      !Number.isInteger(plan.methodFeeFixedCents ?? 0) || (plan.methodFeeFixedCents ?? 0) < 0 ||
      !Number.isInteger(plan.methodFeeBps) || plan.methodFeeBps < 0 || plan.methodFeeBps > 10000 ||
      !["supplier", "client"].includes(plan.methodFeePayer)) {
      return "Confira o meio de pagamento e quem assume a tarifa.";
    }
    if (plan.methodFeePayer === "supplier" &&
      plan.methodFeeBps + window.PaymentConfig.commissionBps > 10000) {
      return "A tarifa e a comissão não podem superar o valor do serviço.";
    }
    if (plan.method !== "legacy" && plan.methodFeePayer === "supplier" && plan.methodFeeFixedCents) {
      const amounts = chargeAmounts(plan, total);
      if (amounts.some((amount) => amount - calc.percentage(amount, window.PaymentConfig.commissionBps)
        < plan.methodFeeFixedCents)) {
        return "Cada cobrança precisa cobrir a comissão e a tarifa fixa do meio escolhido.";
      }
    }
    return "";
  }

  /* Valores por cobrança do contrato, independentes das parcelas do cartão. */
  function chargeAmounts(plan, total) {
    if (!Number.isSafeInteger(total) || total <= 0) return [];
    if (plan.mode === "stages") {
      const weights = (plan.milestones || []).map((row) => row.percent);
      if (!weights.every(validStagePercent) ||
        weights.reduce((sum, value) => sum + Math.round(value * 100), 0) !== 10000) return [];
      return stageAmounts(total, weights);
    }
    if (plan.mode === "entry") {
      const entry = percentageOfTotal(total, Math.max(0, Math.min(100, plan.entryPercent || 0)));
      return [entry, total - entry];
    }
    if (["installments", "monthly"].includes(plan.mode)) {
      if (!Number.isInteger(plan.count) || plan.count < 2 || plan.count > 24) return [];
      return calc.splitEqual(total, plan.count);
    }
    return [total];
  }

  function schedule(plan, total, deadline) {
    const error = validate(plan, total, deadline);
    if (error) throw new Error(error);
    let rows;
    switch (plan.mode) {
      case "advance":
        rows = [{ label: "Pagamento antecipado", date: plan.firstDate, trigger: "initial", amount: total }];
        break;
      case "delivery":
        rows = [{ label: "Entrega aprovada", date: deadline, trigger: "delivery", amount: total }];
        break;
      case "entry": {
        const entry = percentageOfTotal(total, plan.entryPercent);
        rows = [
          { label: "Entrada", date: plan.firstDate, trigger: "initial", amount: entry },
          { label: "Saldo na entrega", date: deadline, trigger: "delivery", amount: total - entry },
        ];
        break;
      }
      case "stages": {
        const amounts = stageAmounts(total, plan.milestones.map((row) => row.percent));
        rows = plan.milestones.map((row, index) => ({
          label: row.label, date: row.date, trigger: "milestone", amount: amounts[index],
        }));
        break;
      }
      case "installments":
      case "monthly": {
        const amounts = calc.splitEqual(total, plan.count);
        rows = amounts.map((amount, index) => ({
          label: (plan.mode === "monthly" ? "Mensalidade " : "Parcela ") + (index + 1),
          date: calc.addMonths(plan.firstDate, index),
          trigger: index === 0 && plan.mode === "installments" ? "initial" : "date",
          amount,
        }));
        break;
      }
      default:
        rows = [{
          label: "Prazo comercial de " + plan.termDays + " dias",
          date: calc.addDays(plan.firstDate, plan.termDays),
          trigger: "date",
          amount: total,
        }];
    }
    return rows.map((row, index) => ({ ...row, id: index + 1 }));
  }

  function percentageOfTotal(total, percent) {
    return calc.percentage(total, percent * 100);
  }

  function validStagePercent(value) {
    return Number.isFinite(value) && value > 0 && value <= 100 &&
      Math.abs(value * 100 - Math.round(value * 100)) < 0.000001;
  }

  /* Arredonda o acumulado em centavos para que as etapas fechem no total. */
  function stageAmounts(total, weights) {
    let cumulative = 0;
    let allocated = 0;
    return weights.map((weight) => {
      cumulative += Math.round(weight * 100);
      const target = calc.ratio(total, cumulative, 10000);
      const amount = target - allocated;
      allocated = target;
      return amount;
    });
  }

  function summary(plan) {
    const label = labels[plan.mode] || "Condições comerciais";
    if (plan.mode === "entry") return label + " · " + plan.entryPercent + "% de entrada.";
    if (["installments", "monthly"].includes(plan.mode)) return label + " · " + plan.count + " pagamentos.";
    if (plan.mode === "commercial") return label + " · " + plan.termDays + " dias.";
    if (plan.mode === "stages") return label + " · " + plan.milestones.length + " etapas.";
    return label + ".";
  }

  window.PaymentPlans = {
    labels, defaults, normalize, validate, schedule, summary, stageAmounts, chargeAmounts,
  };
})();
