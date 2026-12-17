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
      `Contratante: ${data.clientName} | CNPJ: ${data.clientCnpj || "[informar]"}`,
      `Prestadora: ${data.supplierName} | CNPJ: ${data.supplierCnpj || "[informar]"}`,
      "Representante da contratante: " + (data.terms?.clientRepresentative || "[informar]"),
      "Representante da prestadora: " + (data.terms?.supplierRepresentative || "[informar]"),
      `Tipo de serviço: ${models[data.model].label}`,
    ].join("\n");
  }

  function buildClauses(data, feeBps) {
    const plan = data.terms?.paymentPlan;
    const calendar = plan && !window.PaymentPlans.validate(plan, data.valueCents, data.deadline)
      ? window.PaymentPlans.schedule(plan, data.valueCents, data.deadline)
        .map((row) => row.label + " · " + window.PaymentCalculations.money(row.amount)
          + " · " + formatDate(row.date)).join("\n")
      : "[Definir calendário de pagamentos.]";
    const commission = feeBps / 100;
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
      plan?.methodFeeBps
        ? "Tarifa simulada de " + (plan.methodFeeBps / 100) + "% assumida pela "
          + (plan.methodFeePayer === "supplier" ? "prestadora." : "contratante.")
        : "Sem tarifa adicional de meio de pagamento nesta simulação.",
      "",
      "4. Aceite das entregas",
      data.terms?.approvalCriteria || "A contratante vai conferir as entregas pelos critérios combinados e informar à prestadora se houver ajustes.",
      "",
      "5. Alterações",
      "Mudanças no serviço, no valor ou no prazo devem ser registradas e aprovadas pelas duas empresas.",
      "",
      "6. Cancelamento",
      data.terms?.cancellationTerms || "[Informar as condições de cancelamento.]",
    ].join("\n");
  }

  function buildDraft(data, clauses, feeBps = window.PaymentConfig.commissionBps) {
    return `${buildHeader(data)}\n\n${clauses || buildClauses(data, feeBps)}`;
  }

  window.ContractTemplates = { models, formatMoney, buildDraft };
})();
