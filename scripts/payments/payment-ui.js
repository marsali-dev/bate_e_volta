"use strict";

/* Interface do painel. As regras de negócio permanecem nos módulos de simulação. */
document.addEventListener("DOMContentLoaded", () => {
  const find = (selector) => document.querySelector(selector);
  const params = new URLSearchParams(location.search);
  const calc = window.PaymentCalculations;
  const plans = window.PaymentPlans;
  const simulation = window.PaymentSimulation;
  const store = window.PaymentStore;
  const summary = window.PaymentSummary;
  const status = window.PaymentStatus;
  const caseId = params.get("id");
  const demo = params.get("demo") === "1" && !caseId;
  const errorBox = find("[data-payment-error]");
  const feedback = find("[data-action-feedback]");
  let contract;
  let storageId;
  let saved;

  function error(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  function demoContract() {
    return {
      feeBps: window.PaymentConfig.commissionBps,
      feePolicy: "supplier-deducted",
      data: {
        clientName: "Horizonte Comércio",
        supplierName: "Atlas Logística",
        valueCents: 2000000,
        deadline: calc.addDays(calc.localDate(), 14),
        terms: { paymentPlan: { ...plans.defaults(), mode: "entry", entryPercent: 30 } },
      },
    };
  }

  function showList() {
    find("[data-payment-list]").hidden = false;
    const list = find("[data-contract-list]");
    const contracts = Object.entries(window.ContractStore.list())
      .filter(([, item]) => item.status === "closed");
    if (!contracts.length) {
      const empty = document.createElement("p");
      empty.textContent = "Ainda não há contratos assinados neste navegador.";
      list.append(empty);
    }
    contracts.forEach(([id, item]) => {
      const link = document.createElement("a");
      link.className = "payment-contract-link";
      link.href = "pagamentos.html?id=" + encodeURIComponent(id);
      link.textContent = item.data.clientName + " · " + item.data.supplierName;
      list.append(link);
    });
  }

  if (!demo && !caseId) {
    showList();
    return;
  }
  contract = demo ? demoContract() : window.ContractStore.get(caseId);
  if (!contract || (!demo && contract.status !== "closed")) {
    error("Abra um contrato assinado pelas duas empresas para acessar a simulação.");
    showList();
    return;
  }
  if (contract.feePolicy !== "supplier-deducted") {
    error("Este contrato usa uma regra anterior de comissão. Crie uma nova versão para simular a regra atual.");
    showList();
    return;
  }

  storageId = demo ? "demo-entry-v1" : caseId + ":" + contract.instanceId + ":" + contract.revision;
  try {
    saved = store.get(storageId) || store.save(storageId, simulation.create(contract), 0);
  }
  catch (failure) {
    error(failure.message || "Não foi possível iniciar a simulação.");
    return;
  }

  find("[data-payment-workspace]").hidden = false;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /* As ações são validadas pelo mesmo motor usado para atualizar a tela. */
  function act(action, options = {}) {
    try {
      const next = simulation.apply(saved.state, action, options);
      saved = store.save(storageId, next, saved.version);
      errorBox.hidden = true;
      feedback.textContent = "Simulação atualizada.";
      render();
    }
    catch (failure) {
      error(failure.message || "Não foi possível salvar a simulação.");
    }
  }

  function actionButton(label, action, options = {}) {
    const button = element("button", "btn btn-secondary payment-action", label);
    button.type = "button";
    try {
      simulation.apply(saved.state, action, options);
    }
    catch {
      button.disabled = true;
    }
    button.addEventListener("click", () => {
      const values = typeof options === "function" ? options() : options;
      act(action, values);
    });
    return button;
  }

  function renderMetrics() {
    const totals = summary.summarize(saved.state);
    const metrics = find("[data-payment-metrics]");
    metrics.replaceChildren();
    [
      ["Valor contratado", totals.total],
      ["Pago pela contratante na simulação", totals.paidByClient],
      ["Saldo pendente", totals.pending],
      ["Comissão prevista", totals.plannedCommission],
      ["Valor previsto após a comissão", totals.plannedNet],
      ["Valor repassado na simulação", totals.released],
    ].forEach(([label, value]) => {
      const card = element("div", "payment-metric");
      card.append(element("span", "", label), element("strong", "", calc.money(value)));
      metrics.append(card);
    });
    find("[data-fee-detail]").textContent =
      "Comissão Bate e Volta na simulação: " + calc.money(totals.commission)
      + " · Tarifa prevista do gateway: " + calc.money(totals.plannedMethod)
      + " (" + (saved.state.methodFeePayer === "supplier" ? "prestadora" : "contratante") + ")"
      + " · Total previsto para a empresa que contrata: "
      + calc.money(totals.total + (saved.state.methodFeePayer === "client" ? totals.plannedMethod : 0))
      + " · Tarifa do gateway acumulada: " + calc.money(totals.methodFee)
      + " · Devolvido: " + calc.money(totals.refundedToClient)
      + " · Valor aguardando repasse: " + calc.money(totals.held) + ".";
    find("[data-service-status]").textContent = status.serviceLabel(saved.state);
    find("[data-plan-description]").textContent =
      plans.summary(plans.normalize(contract.data.terms?.paymentPlan))
      + " · Data simulada: " + calc.dateLabel(saved.state.today) + ".";
  }

  function renderItems() {
    const host = find("[data-payment-items]");
    host.replaceChildren();
    saved.state.items.forEach((item, index) => {
      const row = element("article", "payment-item");
      const heading = element("div", "payment-item-heading");
      const title = element("div", "");
      title.append(
        element("h3", "", item.label),
        element("p", "", "Vencimento · " + calc.dateLabel(item.date)),
      );
      heading.append(title, element("span", "payment-status", status.label(saved.state, item)));
      const fees = summary.paymentBreakdown(saved.state, index);
      row.append(
        heading,
        element("p", "", "Valor " + calc.money(item.amount)
          + " · Comissão " + calc.money(fees.commission)
          + " · Tarifa " + calc.money(fees.method)
          + " · Líquido previsto " + calc.money(fees.net)),
      );
      const controls = element("div", "payment-actions");
      const options = { id: item.id };
      controls.append(
        actionButton("Simular pagamento", "pay", options),
        actionButton("Simular repasse", "release", options),
        actionButton("Simular atraso", "delay", options),
      );
      if (item.trigger === "milestone") {
        controls.append(actionButton("Aprovar etapa", "stage", options));
      }
      if (item.paid > item.refunded) {
        const refund = element("div", "payment-refund");
        const label = element("label", "", "Devolução (R$)");
        const input = document.createElement("input");
        input.type = "number";
        input.min = "0.01";
        input.max = ((item.paid - item.refunded) / 100).toFixed(2);
        input.step = "0.01";
        input.value = input.max;
        label.append(input);
        const button = element("button", "btn btn-secondary", "Simular devolução");
        button.type = "button";
        button.addEventListener("click", () => {
          if (!input.reportValidity()) return;
          act("refund", { id: item.id, amount: Math.round(Number(input.value) * 100) });
        });
        refund.append(label, button);
        controls.append(refund);
      }
      row.append(controls);
      host.append(row);
    });
  }

  function renderActions() {
    const host = find("[data-service-actions]");
    host.replaceChildren();
    [
      ["Iniciar serviço", "start"],
      ["Apresentar entrega", "deliver"],
      ["Aprovar entrega", "approve"],
      ["Solicitar ajustes", "revision"],
      ["Abrir contestação", "dispute", () => ({ reason: find("[data-dispute-reason]").value.trim() })],
      ["Encerrar contestação", "resolve"],
      ["Simular cancelamento", "cancel"],
      ["Concluir serviço", "complete"],
      ["Registrar avaliação", "evaluate", () => ({ rating: Number(find("[data-rating]").value) })],
    ].forEach(([label, action, options]) => {
      const button = actionButton(label, action, options);
      if (action === "evaluate" && saved.state.service === "completed" && !saved.state.rating) {
        button.disabled = false;
      }
      host.append(button);
    });
  }

  function renderDocuments() {
    const host = find("[data-document-list]");
    host.replaceChildren();
    store.documents(storageId).forEach((file) => {
      const row = element("p", "payment-document");
      const link = element("a", "", file.name);
      link.href = file.dataUrl;
      link.download = file.name;
      row.append(document.createTextNode(file.category + " · "), link);
      host.append(row);
    });
  }

  function render() {
    const data = contract.data;
    find("[data-payment-title]").textContent = demo ? "Exemplo · R$ 20.000" : "Contrato de serviço";
    find("[data-payment-parties]").textContent = data.clientName + " · " + data.supplierName;
    renderMetrics();
    renderItems();
    renderActions();
    renderDocuments();
    window.PaymentHistory.render(find("[data-payment-history]"), saved.state.history);
  }

  find("[data-document-form]").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const category = find("[data-document-category]").value;
      await store.attach(storageId, category, find("[data-document-file]").files[0]);
      event.target.reset();
      actDocument(category);
    }
    catch (failure) {
      error(failure.message || "Não foi possível anexar o arquivo.");
    }
  });

  function actDocument(category) {
    try {
      const next = JSON.parse(JSON.stringify(saved.state));
      simulation.log(next, "Documento demonstrativo anexado · " + category + ".");
      saved = store.save(storageId, next, saved.version);
      feedback.textContent = "Documento local anexado.";
      render();
    }
    catch (failure) {
      renderDocuments();
      error(failure.message);
    }
  }

  window.addEventListener("storage", (event) => {
    if (event.key === store.key || event.key === store.documentsKey) {
      saved = store.get(storageId) || saved;
      render();
    }
  });
  render();
});
