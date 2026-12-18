"use strict";

/* Modelos iniciais. Cada texto pode ser alterado no editor da minuta. */
(function initializeContractTemplates() {
  const models = {
    consultoria: {
      label: "Consultoria",
      delivery: "A prestadora entregará os relatórios e as orientações descritos neste contrato.",
    },
    tecnologia: {
      label: "Tecnologia",
      delivery: "A prestadora entregará as funcionalidades e a documentação descritas neste contrato.",
    },
    logistica: {
      label: "Logística",
      delivery: "A prestadora realizará as atividades de transporte ou operação descritas neste contrato.",
    },
    manutencao: {
      label: "Manutenção",
      delivery: "A prestadora executará a manutenção e registrará os serviços realizados.",
    },
    marketing: {
      label: "Marketing",
      delivery: "A prestadora entregará as peças e realizará as atividades de comunicação descritas neste contrato.",
    },
    outros: {
      label: "Outros serviços",
      delivery: "A prestadora fará as entregas combinadas neste contrato.",
    },
  };

  function formatMoney(cents) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(cents / 100);
  }

  function formatDate(value) {
    if (!value) return "[informar prazo]";
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
  }

  /* Monta o cabeçalho com os dados informados pelas empresas. */
  function buildHeader(data) {
    return [
      "CONTRATO DE PRESTAÇÃO DE SERVIÇOS",
      "",
      `Contratante: ${data.clientName} | CNPJ: ${data.clientCnpj || "[informar]"}`
        + (data.terms?.extras?.clientAddress ? ` | Sede: ${data.terms.extras.clientAddress}` : ""),
      `Prestadora: ${data.supplierName}` + (data.supplierCnpj ? ` | CNPJ: ${data.supplierCnpj}` : "")
        + (data.terms?.extras?.supplierAddress ? ` | Sede: ${data.terms.extras.supplierAddress}` : ""),
      "Os representantes serão identificados nas assinaturas de cada empresa.",
      `Tipo de serviço: ${models[data.model].label}`,
    ].join("\n");
  }

  function buildClauses(data, feeBps) {
    const plan = data.terms?.paymentPlan && window.PaymentPlans.normalize(data.terms.paymentPlan);
    const calendar = plan && !window.PaymentPlans.validate(plan, data.valueCents, data.deadline)
      ? window.PaymentPlans.schedule(plan, data.valueCents, data.deadline)
        .map((row) => row.label + " · " + window.PaymentCalculations.money(row.amount)
          + " · " + formatDate(row.date)).join("\n")
      : "[Definir calendário de pagamentos.]";
    const commission = feeBps / 100;
    const amounts = plan ? window.PaymentPlans.chargeAmounts(plan, data.valueCents) : [];
    const totals = amounts.length
      ? window.PaymentSummary.estimate(data.valueCents, amounts, feeBps, plan) : null;
    return [
      "1. Objeto e entregas",
      data.scope || "[Descrever o serviço e as entregas acordadas.]",
      models[data.model].delivery,
      "",
      "2. Prazo",
      `A entrega está prevista para ${formatDate(data.deadline)}. Alterações de prazo devem ser acordadas pelas partes.`,
      "",
      "3. Valor e pagamento",
      data.valueCents
        ? `O valor do serviço é ${formatMoney(data.valueCents)}.`
        : "O valor do serviço é [informar valor].",
      data.payment || "[Informar as condições de pagamento.]",
      plan ? window.PaymentPlans.summary(plan) : "",
      calendar,
      "Comissão demonstrativa de " + commission + "% descontada da prestadora em cada pagamento.",
      plan ? "Meio de pagamento: " + window.PaymentTariffs.label(plan) + "." : "",
      plan ? "Tarifa simulada do gateway: " + window.PaymentTariffs.description(plan, window.PaymentCalculations.money)
        + ", assumida pela " + (plan.methodFeePayer === "supplier" ? "prestadora." : "contratante.") : "",
      totals ? "Tarifa total prevista: " + window.PaymentCalculations.money(totals.plannedMethod) + "." : "",
      totals ? "Total da contratante: " + window.PaymentCalculations.money(totals.clientTotal) + "." : "",
      totals ? "Líquido da prestadora: " + window.PaymentCalculations.money(totals.plannedNet) + "." : "",
      "",
      "4. Aceite das entregas",
      data.terms?.approvalCriteria || "A contratante vai conferir as entregas pelos critérios combinados e informar à prestadora se houver ajustes.",
      "",
      "5. Alterações",
      "Mudanças no serviço, no valor ou no prazo devem ser registradas e aprovadas pelas duas empresas.",
      "",
      "6. Cancelamento",
      data.terms?.cancellationTerms || "[Informar as condições de cancelamento.]",
      ...(window.ContractTerms.clauses(data.terms?.extras).length ? [
        "", "7. Condições adicionais", ...window.ContractTerms.clauses(data.terms?.extras),
      ] : []),
    ].join("\n");
  }

  function buildDraft(data, clauses, feeBps = window.PaymentConfig.commissionBps) {
    return `${buildHeader(data)}\n\n${clauses || buildClauses(data, feeBps)}`;
  }

  window.ContractTemplates = { models, formatMoney, buildDraft };
})();
