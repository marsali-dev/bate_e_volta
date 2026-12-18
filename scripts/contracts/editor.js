"use strict";

/* Coordena o formulário, a revisão e a confirmação da minuta. */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("[data-contract-form]");
  const errorBox = document.querySelector("[data-contract-error]");
  const params = new URLSearchParams(location.search);
  const caseId = params.get("id");
  const role = params.get("perfil") === "proponente" ? "proponente" : "publicador";
  const record = window.BateVoltaData.getCase(caseId);
  const store = window.ContractStore;
  const draftCache = window.ContractDraftCache;
  const templates = window.ContractTemplates;

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  if (!record?.offer) {
    showError("Este bate-papo não tem uma proposta disponível para contrato.");
    return;
  }

  let saved = store.get(caseId);
  const requestedRevision = Number(params.get("revisao"));
  if (requestedRevision > 0 && !saved) {
    showError("Esta versão do contrato não foi encontrada.");
    return;
  }
  const currentRevision = saved?.revision || (saved?.status === "draft" ? 0 : 1);
  const historical = requestedRevision > 0 && requestedRevision !== currentRevision;
  if (historical) {
    const revision = store.getRevision(saved, requestedRevision);
    if (!revision) {
      showError("Esta versão do contrato não foi encontrada.");
      return;
    }
    saved = { ...revision, status: "historical" };
  }
  let config = { aiEnabled: false, feeBps: store.defaultFeeBps };
  const configReady = window.ContractAssistant.getConfig().then((settings) => {
    config = settings;
    return settings;
  });
  let manuallyEdited = Boolean(saved?.data?.text);
  let generating = false;
  let autosaveTimer;
  let dirty = false;
  let useExtras = !saved || Boolean(saved.data?.terms?.extras);
  let previewFrame = 0;
  let previewCanSign = false;
  let previewSignatures = {};

  const back = document.querySelector("[data-contract-back]");
  back.href = params.get("origem") === "publicacoes"
    ? `minhas-publicacoes.html?aba=chat&conversa=${encodeURIComponent(caseId)}`
    : `conversas.html?id=${encodeURIComponent(caseId)}&perfil=${role}`;

  /* No fluxo novo, a empresa que publicou prepara a primeira minuta. */
  if (!saved && role === "proponente") {
    showError("Aguardando a empresa que publicou enviar o contrato para leitura.");
    return;
  }

  if (saved?.status === "draft" && saved.authorRole !== role) {
    showError("A outra empresa ainda está preparando o contrato.");
    return;
  }

  const field = (name) => form.elements.namedItem(name);
  const planEditor = window.PaymentPlanEditor.create(form);
  const status = form.querySelector("[data-contract-status]");
  const note = form.querySelector("[data-assistant-note]");
  const aiButton = form.querySelector("[data-ai-draft]");
  const generationUi = window.ContractGenerationUi.create(
    document.querySelector("[data-generation-dialog]"),
    aiButton,
  );
  const submitButton = form.querySelector("[data-submit-contract]");
  const draftButton = form.querySelector("[data-save-draft]");
  const acceptButton = form.querySelector("[data-accept-contract]");
  const deleteButton = form.querySelector("[data-delete-contract]");
  const consent = field("consent");
  const signerName = field("signerName");
  const signerTitle = field("signerTitle");
  const signerAuthority = field("signerAuthority");
  const review = window.ContractReview.create(form, sendReview);
  const canvas = form.querySelector(".signature-canvas");
  const pad = window.ContractSignatures.createPad(
    canvas,
    form.querySelector("[data-clear-signature]"),
  );
  const clientName = record.company;
  const supplierName = record.offer.supplier;

  /* Atualiza a prévia sem modificar o texto de uma versão já assinada. */
  function scheduleSignaturePreview() {
    if (previewFrame) return;
    previewFrame = window.requestAnimationFrame(() => {
      previewFrame = 0;
      const draft = previewCanSign ? {
        role,
        name: signerName.value.trim(),
        title: signerTitle.value.trim(),
        strokes: pad.getStrokes(),
      } : null;
      window.ContractSignaturePreview.render(
        form.querySelector("[data-signature-preview]"),
        { publicador: field("clientName").value, proponente: field("supplierName").value },
        previewSignatures,
        draft,
      );
    });
  }

  form.querySelector("[data-client-name]").value = clientName;
  signerName.value = saved?.signatures?.[role]?.name || "";
  signerTitle.value = saved?.signatures?.[role]?.title || "";

  /* Formata o identificador enquanto a pessoa digita ou cola. */
  function formatCnpj(value) {
    const raw = value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 14);
    return raw.slice(0, 2)
      + (raw.length > 2 ? "." + raw.slice(2, 5) : "")
      + (raw.length > 5 ? "." + raw.slice(5, 8) : "")
      + (raw.length > 8 ? "/" + raw.slice(8, 12) : "")
      + (raw.length > 12 ? "-" + raw.slice(12, 14) : "");
  }

  function today() {
    const date = new Date();
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 10);
  }

  /* Salva somente o rascunho desta conversa, sem tocar nas versões enviadas. */
  function flushAutosave() {
    window.clearTimeout(autosaveTimer);
    if (!dirty || historical || saved?.status === "closed" || isRecipient()) return;
    const ok = draftCache.write(
      caseId, role, saved?.version || 0, saved?.instanceId, readData(), manuallyEdited,
    );
    const indicator = form.querySelector("[data-autosave-status]");
    indicator.textContent = ok
      ? "Rascunho salvo neste navegador."
      : "Não foi possível salvar automaticamente neste navegador.";
    if (ok) dirty = false;
  }

  function scheduleAutosave() {
    if (historical || saved?.status === "closed" || isRecipient()) return;
    dirty = true;
    window.clearTimeout(autosaveTimer);
    autosaveTimer = window.setTimeout(flushAutosave, 500);
  }

  function clearAutosave() {
    window.clearTimeout(autosaveTimer);
    dirty = false;
    draftCache.clear(caseId, role);
  }

  window.addEventListener("pagehide", flushAutosave);

  function readData() {
    return {
      clientName: field("clientName").value.trim(),
      supplierName: field("supplierName").value.trim(),
      clientCnpj: field("clientCnpj").value.trim(),
      supplierCnpj: field("supplierCnpj").value.trim(),
      model: field("model").value || "consultoria",
      deadline: field("deadline").value,
      valueCents: Math.round(Number(field("amount").value || 0) * 100),
      scope: field("scope").value.trim(),
      payment: field("payment").value.trim(),
      text: field("text").value.trim(),
      terms: {
        // Preserva o formato das versões antigas, que tinham estes campos.
        ...(saved?.data?.terms && "clientRepresentative" in saved.data.terms ? {
          clientRepresentative: saved.data.terms.clientRepresentative,
          supplierRepresentative: saved.data.terms.supplierRepresentative,
        } : {}),
        approvalCriteria: field("approvalCriteria").value.trim(),
        cancellationTerms: field("cancellationTerms").value.trim(),
        paymentPlan: planEditor.read(),
        ...(useExtras ? { extras: readExtras() } : {}),
      },
    };
  }

  /* As opções adicionais ficam separadas dos dados comerciais obrigatórios. */
  function readExtras() {
    return {
      clientAddress: field("clientAddress").value.trim(),
      supplierAddress: field("supplierAddress").value.trim(),
      confidentiality: field("confidentiality").checked,
      liability: field("liability").checked,
      latePayment: field("latePayment").checked,
      intellectualProperty: field("intellectualProperty").value,
      ipDetails: field("ipDetails").value.trim(),
      forum: field("forum").value.trim(),
    };
  }

  function fillExtras(extras = {}) {
    field("clientAddress").value = extras.clientAddress || record.address || "";
    field("supplierAddress").value = extras.supplierAddress || record.offer.address || "";
    for (const name of ["confidentiality", "liability", "latePayment"]) {
      field(name).checked = Boolean(extras[name]);
    }
    field("intellectualProperty").value = extras.intellectualProperty || "";
    field("ipDetails").value = extras.ipDetails || "";
    field("forum").value = extras.forum || "";
    updateExtraVisibility();
  }

  function updateExtraVisibility() {
    form.querySelector("[data-ip-details]").hidden = !field("intellectualProperty").value;
  }

  function fillForm(data) {
    field("clientName").value = data.clientName || clientName;
    field("supplierName").value = data.supplierName || supplierName;
    field("clientCnpj").value = formatCnpj(data.clientCnpj || record.cnpj || "");
    field("supplierCnpj").value = formatCnpj(data.supplierCnpj || record.offer.cnpj || "");
    field("model").value = templates.models[data.model] ? data.model : "consultoria";
    field("deadline").value = data.deadline || "";
    field("amount").value = data.valueCents ? (data.valueCents / 100).toFixed(2) : "";
    field("scope").value = data.scope || "";
    field("payment").value = data.payment || "";
    field("text").value = data.text || "";
    for (const name of ["approvalCriteria", "cancellationTerms"]) {
      field(name).value = data.terms?.[name] || "";
    }
    planEditor.fill(data.terms?.paymentPlan);
    fillExtras(data.terms?.extras);
  }

  function feeRate() {
    return saved?.feeBps ?? config.feeBps;
  }

  function otherRole(value) {
    return value === "publicador" ? "proponente" : "publicador";
  }

  /* A prestadora recebe o valor do serviço menos a comissão. */
  function isRecipient() {
    return saved?.status === "pending" && saved.authorRole !== role;
  }

  function needsFeeUpdate() {
    return saved?.status === "pending" && saved.feePolicy !== "supplier-deducted";
  }

  function usesLegacyFee() {
    return Boolean(saved && saved.feePolicy !== "supplier-deducted" &&
      (historical || saved.status === "closed" || isRecipient()));
  }

  function updateSummary() {
    const value = Math.max(0, readData().valueCents);
    planEditor.preview(value, field("deadline").value);
    const plan = planEditor.read();
    const normalizedPlan = window.PaymentPlans.normalize(plan);
    const amounts = window.PaymentPlans.chargeAmounts(plan, value);
    const totals = window.PaymentSummary.estimate(value, amounts, feeRate(), plan);
    const fee = store.calculateFee(value, feeRate());
    form.querySelector("[data-summary-value]").textContent = templates.formatMoney(value);
    form.querySelector("[data-summary-method]").textContent =
      window.PaymentTariffs.label(normalizedPlan);
    form.querySelector("[data-summary-tariff]").textContent =
      "Tarifa simulada do gateway · "
      + window.PaymentTariffs.description(normalizedPlan, window.PaymentCalculations.money) + ".";
    form.querySelector("[data-summary-method-fee]").textContent = amounts.length
      ? templates.formatMoney(totals.plannedMethod) : "A definir";
    form.querySelector("[data-summary-payer]").textContent =
      plan.methodFeePayer === "supplier" ? "Prestadora" : "Contratante";
    form.querySelector("[data-summary-client-total]").textContent = amounts.length
      ? templates.formatMoney(totals.clientTotal) : "A definir";
    form.querySelector("[data-summary-fee]").textContent = templates.formatMoney(fee);
    const legacy = usesLegacyFee();
    form.querySelector("[data-summary-total]").textContent =
      legacy ? templates.formatMoney(value + fee)
        : amounts.length ? templates.formatMoney(totals.plannedNet) : "A definir";
    form.querySelector("[data-net-label]").textContent =
      legacy ? "Total pela regra anterior" : "Líquido da prestadora";
    const percent = (feeRate() / 100).toLocaleString("pt-BR");
    form.querySelector("[data-fee-label]").textContent = `Comissão Bate e Volta (${percent}%)`;
  }

  function generateLocal() {
    field("text").value = templates.buildDraft(readData(), undefined, feeRate());
    manuallyEdited = false;
    consent.checked = false;
    note.textContent = "Minuta gerada pelo modelo local. Revise e ajuste o texto antes de enviar.";
  }

  function matchesSaved() {
    if (!saved) return false;
    const data = readData();
    // Versões antigas não tinham os novos campos comerciais.
    if (!saved.data.terms) delete data.terms;
    return JSON.stringify(data) === JSON.stringify(saved.data);
  }

  function updateActions() {
    const closed = saved?.status === "closed" || historical;
    const pending = saved?.status === "pending";
    const recipient = isRecipient();
    const readOnly = closed || recipient;
    const unchanged = matchesSaved();
    const canAccept = recipient && !saved.changeRequest && !needsFeeUpdate() &&
      !saved.signatures?.[role] && unchanged;
    form.classList.toggle("is-reviewing", Boolean(readOnly));
    const documentFields = [
      "clientName", "supplierName",
      "approvalCriteria", "cancellationTerms",
      "clientCnpj", "supplierCnpj", "model", "deadline",
      "amount", "scope", "payment", "text",
    ];
    form.querySelectorAll(documentFields.map((name) => `[name="${name}"]`).join(",")).forEach((input) => {
      if (input.type === "radio" || input.type === "date" || input.type === "number") {
        input.disabled = readOnly;
      }
      else input.readOnly = readOnly;
    });
    form.querySelectorAll("[data-contract-extra]").forEach((input) => {
      if (input.type === "checkbox" || input.tagName === "SELECT") input.disabled = readOnly;
      else input.readOnly = readOnly;
    });
    form.querySelector("[data-extras-section]").hidden = readOnly && !useExtras;
    planEditor.setReadOnly(readOnly);
    const financeLink = form.querySelector("[data-finance-link]");
    financeLink.hidden = saved?.status !== "closed" || historical;
    if (!financeLink.hidden) {
      financeLink.href = window.BateVoltaData.pageUrl("pagamentos.html", {
        id: caseId, perfil: role,
      });
    }
    // O PDF permanece disponível também para leitura e versões assinadas.
    note.hidden = readOnly;
    review.setEnabled(
      readOnly,
      recipient && !saved.changeRequest,
      recipient ? saved.changeRequest : null,
    );
    document.querySelector("[data-contract-intro]").textContent = recipient
      ? "Leia o contrato, marque os trechos que precisam de ajuste ou assine a versão recebida."
      : "Escolha um modelo, ajuste os detalhes e envie o contrato para a outra empresa revisar.";
    form.querySelector("[data-document-help]").textContent = readOnly
      ? "Documento para leitura. O texto desta versão não pode ser alterado aqui."
      : "Leia e altere o texto antes de enviar. Confira se ele corresponde aos termos acima.";
    const requestNote = form.querySelector("[data-request-note]");
    const request = !readOnly && pending ? saved.changeRequest : null;
    requestNote.hidden = !request;
    if (request) {
      form.querySelector("[data-request-quote]").textContent = request.quote;
      form.querySelector("[data-request-comment]").textContent =
        `${request.reason} · ${request.comment}`;
      const preview = form.querySelector("[data-request-preview]");
      preview.hidden = !request.ranges?.length;
      if (!preview.hidden) {
        review.renderHighlighted(
          form.querySelector("[data-request-document]"),
          saved.data.text,
          request.ranges,
        );
      }
    }
    draftButton.hidden = Boolean(pending || closed);
    submitButton.hidden = readOnly;
    submitButton.disabled = generating || Boolean(pending && unchanged &&
      !needsFeeUpdate() && !saved.changeRequest);
    submitButton.textContent = pending ? "Assinar nova versão" : "Assinar e enviar";
    acceptButton.hidden = !canAccept;
    const canSign = !readOnly || canAccept;
    previewCanSign = canSign;
    previewSignatures = unchanged ? (saved?.signatures || {}) : {};
    scheduleSignaturePreview();
    form.querySelector("[data-contract-consent]").hidden = !canSign;
    form.querySelector("[data-signature-controls]").hidden = !canSign;
    form.querySelector(".contract-signature-link").hidden = !canSign;
    const canDelete = Boolean(saved && !historical && saved.authorRole === role);
    deleteButton.hidden = !canDelete;
    form.querySelector("[data-delete-note]").hidden = !canDelete;
    form.querySelector("[data-consent-label]").textContent = canAccept
      ? "Confirmo a leitura e a assinatura desta versão."
      : "Confirmo a leitura desta versão.";
    aiButton.hidden = readOnly;
    form.querySelector(".contract-generation-actions").hidden = readOnly;
    aiButton.disabled = generating;
    status.textContent = historical
      ? `Versão ${requestedRevision} arquivada, disponível para leitura.`
      : closed ? "Contrato assinado pelas duas empresas. Pagamentos e execução são acompanhados separadamente."
      : recipient && needsFeeUpdate() ? "Peça à outra empresa uma versão com a regra atual de comissão antes de assinar."
      : recipient && saved.changeRequest ? "Revisão enviada. Aguarde uma nova versão da outra empresa."
      : recipient ? "Leia a versão recebida e assine ou solicite uma revisão."
      : pending && saved.changeRequest ? "A outra empresa solicitou uma revisão. Confira o bate-papo."
      : pending
        ? "Aguardando a assinatura da outra empresa. Alterações criam uma nova versão."
        : saved?.status === "draft"
          ? "Rascunho salvo neste navegador."
          : "Prepare o contrato e envie para revisão.";
  }

  function validate() {
    if (!isRecipient() && useExtras && field("intellectualProperty").value
      && !field("ipDetails").value.trim()) {
      form.querySelector(".contract-extras").open = true;
      showError("Descreva as condições de uso ou cessão das entregas nas cláusulas opcionais.");
      field("ipDetails").focus();
      return false;
    }
    if (!isRecipient() && !historical) {
      const planError = window.PaymentPlans.validate(
        planEditor.read(), readData().valueCents, field("deadline").value,
      );
      if (planError) {
        showError(planError);
        return false;
      }
    }
    // O CNPJ da prestadora vem da proposta, quando disponível.
    for (const name of ["clientCnpj"]) {
      const input = field(name);
      const valid = /^[A-Z0-9]{12}\d{2}$/.test(input.value.replace(/[^A-Z0-9]/g, ""));
      input.setCustomValidity(valid ? "" : "Informe um CNPJ com 14 caracteres válidos.");
    }
    return form.reportValidity();
  }

  function confirmConsent() {
    consent.setCustomValidity(consent.checked ? "" : "Confirme a leitura desta versão.");
    return consent.reportValidity();
  }

  function showSignatureError(message) {
    const box = form.querySelector("[data-signature-error]");
    box.textContent = message;
    box.hidden = false;
    box.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  async function collectSignature() {
    const name = signerName.value.trim();
    if (name.length < 2) throw new Error("Informe o nome de quem assina.");
    if (!signerAuthority.checked) throw new Error("Confirme sua autorização para assinar pela empresa.");
    const strokes = pad.getStrokes();
    if (!strokes.length) throw new Error("Desenhe sua assinatura no espaço indicado.");
    return {
      name,
      title: signerTitle.value.trim(),
      authorityConfirmed: true,
      signedAt: new Date().toISOString(),
      strokes,
    };
  }

  function renderSignatures() {
    const list = form.querySelector("[data-signature-list]");
    list.replaceChildren();
    Object.entries(saved?.signatures || {}).forEach(([signerRole, signature]) => {
      const row = document.createElement("p");
      const party = signerRole === "publicador" ? "Contratante" : "Prestadora";
      row.textContent = `${party} · ${signature.name}`
        + (signature.title ? ` · ${signature.title}` : "") + " · assinatura registrada";
      list.append(row);
    });
  }

  /* Publica um cartão vinculado à versão assinada na conversa. */
  function notifyOtherParty(contract) {
    const recipientRole = role === "publicador" ? "proponente" : "publicador";
    const eventId = `contract-${caseId}-${contract.version}`;
    const senderName = role === "publicador" ? clientName : supplierName;
    const message = contract.status === "closed"
      ? "As duas empresas assinaram o contrato. Acompanhe as etapas no painel financeiro."
      : "Um contrato foi enviado para leitura e assinatura.";
    try {
      const chatKey = "bate-volta-conversations-v1";
      const chats = JSON.parse(localStorage.getItem(chatKey) || "{}");
      chats[caseId] ||= { caseId, messages: [] };
      if (Array.isArray(chats[caseId].messages)) {
        chats[caseId].messages.push({
          id: eventId,
          senderRole: "system",
          senderName: "Bate e Volta",
          text: message,
          contract: { revision: contract.revision || 1 },
          sentAt: new Date().toISOString(),
          readBy: [role],
        });
        localStorage.setItem(chatKey, JSON.stringify(chats));
      }
      localStorage.setItem("bate-volta-chat-event-v1", JSON.stringify({
        id: eventId,
        type: "contract",
        caseId,
        caseTitle: record.title,
        senderName,
        recipientRole,
        message,
      }));
    }
    catch {
      // A minuta permanece salva mesmo quando o aviso entre abas falha.
    }
  }

  /* A revisão é uma mensagem vinculada à versão, sem editar o documento. */
  function sendReview(reviewData) {
    if (!isRecipient()) throw new Error("Esta versão não está disponível para revisão.");
    const latest = store.get(caseId);
    if (!latest || latest.version !== saved.version || latest.instanceId !== saved.instanceId) {
      throw new Error("O contrato mudou. Reabra a versão atual antes de enviar.");
    }
    const id = globalThis.crypto?.randomUUID?.() || `review-${Date.now()}-${Math.random()}`;
    const senderName = role === "publicador" ? clientName : supplierName;
    const recipientRole = otherRole(role);
    const annotation = { ...reviewData, revision: saved.revision };
    const chatKey = "bate-volta-conversations-v1";
    const chats = JSON.parse(localStorage.getItem(chatKey) || "{}");
    chats[caseId] ||= { caseId, messages: [] };
    chats[caseId].messages.push({
      id,
      senderRole: role,
      senderName,
      text: reviewData.comment,
      annotation,
      sentAt: new Date().toISOString(),
      readBy: [role],
    });
    localStorage.setItem(chatKey, JSON.stringify(chats));
    saved = store.save(caseId, {
      ...saved,
      changeRequest: { ...annotation, senderRole: role, sentAt: new Date().toISOString() },
    }, saved.version, saved.instanceId);
    try {
      localStorage.setItem("bate-volta-chat-event-v1", JSON.stringify({
        id,
        type: "contract-contest",
        caseId,
        caseTitle: record.title,
        senderName,
        recipientRole,
        message: "A outra empresa solicitou uma revisão do contrato.",
      }));
    }
    catch {
      // A mensagem permanece no histórico se o aviso entre abas falhar.
    }
    location.href = back.href;
  }

  function persist(statusValue, signature = null) {
    const archived = saved && saved.status !== "draft" ? store.archiveRevision(saved) : saved;
    const previousRevision = archived?.revision || 0;
    let contract = {
      data: readData(),
      status: statusValue,
      authorRole: role,
      feeBps: feeRate(),
      feePayerRole: "proponente",
      feePolicy: "supplier-deducted",
      updatedAt: new Date().toISOString(),
      revisions: archived?.revisions || [],
    };
    if (statusValue === "pending") {
      contract.revision = previousRevision + 1;
      contract.signatures = { [role]: signature };
      contract = store.archiveRevision(contract);
    }
    try {
      saved = store.save(caseId, contract, saved?.version || 0, saved?.instanceId);
      clearAutosave();
      errorBox.hidden = true;
      if (statusValue !== "draft") notifyOtherParty(saved);
      status.textContent = statusValue === "draft"
        ? "Rascunho salvo neste navegador."
        : "Minuta enviada para revisão.";
      return true;
    }
    catch (error) {
      showError(error.message || "Não foi possível salvar a minuta neste navegador.");
      return false;
    }
  }

  field("deadline").min = today();
  const cached = !historical && saved?.status !== "closed" && !isRecipient()
    ? draftCache.read(caseId, role, saved?.version || 0, saved?.instanceId)
    : null;
  if (cached?.data?.terms?.extras) useExtras = true;
  fillForm(cached?.data || saved?.data || {
    model: "consultoria",
    scope: record.offer.proposal || "",
    terms: {
      approvalCriteria: window.ContractTerms.defaults.approval,
      cancellationTerms: window.ContractTerms.defaults.cancellation,
    },
  });
  if (cached) {
    manuallyEdited = cached.manuallyEdited;
    form.querySelector("[data-autosave-status]").textContent = "Rascunho recuperado deste navegador.";
  }
  else if (!saved) generateLocal();
  else note.textContent = "Confira se o texto corresponde aos termos informados.";

  form.querySelectorAll('[name="clientCnpj"], [name="supplierCnpj"]').forEach((input) => {
    input.addEventListener("input", () => {
      input.value = formatCnpj(input.value);
      input.setCustomValidity("");
    });
  });

  form.addEventListener("input", (event) => {
    if (event.target.closest("[data-contest]")) return;
    if (event.target === consent) {
      consent.setCustomValidity("");
      return;
    }
    consent.checked = false;
    consent.setCustomValidity("");
    if (event.target.closest("[data-signature-controls]")) {
      form.querySelector("[data-signature-error]").hidden = true;
      scheduleSignaturePreview();
      return;
    }
    if (event.target.closest("[data-contract-extra]")) {
      useExtras = true;
      updateExtraVisibility();
    }
    if (event.target === field("text")) manuallyEdited = true;
    else if (!manuallyEdited) generateLocal();
    else note.textContent = "Os termos podem ter mudado. Confira o texto ou gere uma nova minuta.";
    updateSummary();
    updateActions();
    scheduleAutosave();
  });

  canvas.addEventListener("signaturechange", () => {
    consent.checked = false;
    consent.setCustomValidity("");
    form.querySelector("[data-signature-error]").hidden = true;
    scheduleSignaturePreview();
  });

  form.querySelector("[data-download-pdf]").addEventListener("click", () => {
    const matching = matchesSaved();
    const value = Math.max(0, readData().valueCents);
    const fee = store.calculateFee(value, feeRate());
    const legacy = usesLegacyFee();
    const summary = [
      "RESUMO FINANCEIRO",
      `Valor do serviço: ${templates.formatMoney(value)}`,
      `Comissão da plataforma: ${templates.formatMoney(fee)}`,
      legacy
        ? `Total pela regra anterior: ${templates.formatMoney(value + fee)}`
      : `Valor após a comissão: ${templates.formatMoney(value - fee)}`,
    ].join("\n");
    const draftSignature = previewCanSign && (signerName.value.trim() || pad.getStrokes().length)
      ? { role, name: signerName.value.trim(), title: signerTitle.value.trim(), strokes: pad.getStrokes() }
      : null;
    const signatures = matching ? { ...saved.signatures } : {};
    if (draftSignature && (draftSignature.strokes.length
      || draftSignature.name !== signatures[role]?.name
      || draftSignature.title !== (signatures[role]?.title || ""))) {
      delete signatures[role];
    }
    window.ContractPdf.download(
      `${field("text").value}\n\n${summary}`,
      signatures,
      matching ? saved.revision : null,
      draftSignature && !signatures[role] ? draftSignature : null,
    );
  });

  aiButton.addEventListener("click", async () => {
    if (generating) return;
    if (manuallyEdited && !window.confirm("Trocar o texto atual por um novo contrato?")) return;
    const data = readData();
    const snapshot = JSON.stringify(data);
    const controller = new AbortController();
    generating = true;
    generationUi.start(() => controller.abort());
    updateActions();
    try {
      // Permite que o diálogo apareça antes de iniciar o trabalho.
      await new Promise((resolve) => window.requestAnimationFrame(() => {
        window.requestAnimationFrame(resolve);
      }));
      generationUi.setMessage("O assistente local está preparando as cláusulas.");
      const draft = await window.ContractAssistant.generateDraft(data, controller.signal, feeRate());
      if (JSON.stringify(readData()) !== snapshot) {
        note.textContent = "Os termos mudaram durante a geração. Gere novamente se desejar.";
        return;
      }
      field("text").value = draft;
      manuallyEdited = false;
      consent.checked = false;
      note.textContent = "Contrato de exemplo criado. Confira o texto antes de enviar.";
      scheduleAutosave();
    }
    catch (error) {
      if (controller.signal.aborted) {
        note.textContent = "Geração cancelada.";
      }
      else if (JSON.stringify(readData()) === snapshot) {
        generateLocal();
        note.textContent = "Não foi possível usar a IA. O contrato foi criado com o modelo padrão.";
        scheduleAutosave();
      }
      else {
        note.textContent = error.message;
      }
    }
    finally {
      generating = false;
      generationUi.finish();
      updateSummary();
      updateActions();
    }
  });

  draftButton.addEventListener("click", async () => {
    await configReady;
    if (persist("draft")) updateActions();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    await configReady;
    if (isRecipient() || !validate() || !confirmConsent() || generating ||
      saved?.status === "closed" || historical) return;
    try {
      const signature = await collectSignature();
      if (persist("pending", signature)) location.href = back.href;
    }
    catch (error) {
      showSignatureError(error.message);
    }
  });

  acceptButton.addEventListener("click", async () => {
    if (!isRecipient() || saved.changeRequest || needsFeeUpdate() || !matchesSaved() ||
      saved.signatures?.[role] || !validate() || !confirmConsent()) return;
    try {
      const signature = await collectSignature();
      const signatures = { ...saved.signatures, [role]: signature };
      const complete = Boolean(signatures.publicador && signatures.proponente);
      const updated = store.archiveRevision({
        ...saved,
        signatures,
        feePayerRole: "proponente",
        status: complete ? "closed" : "pending",
        confirmedBy: role,
        confirmedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      saved = store.save(caseId, updated, saved.version, saved.instanceId);
      notifyOtherParty(saved);
      location.href = back.href;
    }
    catch (error) {
      showSignatureError(error.message);
    }
  });

  deleteButton.addEventListener("click", () => {
    if (!saved || historical) return;
    const confirmed = window.confirm(
      "Apagar este contrato de teste? As versões, assinaturas e cartões serão removidos deste bate-papo.",
    );
    if (!confirmed) return;
    try {
      store.removeForTest(caseId, saved.version, saved.instanceId);
      clearAutosave();
      location.href = back.href;
    }
    catch (error) {
      showError(error.message);
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === store.key && (store.get(caseId)?.version || 0) !== (saved?.version || 0)) {
      showError("O contrato mudou em outra aba. Recarregue a página para ver a versão atual.");
    }
  });

  form.hidden = false;
  renderSignatures();
  updateSummary();
  updateActions();
  configReady.then((settings) => {
    config = settings;
    note.textContent += " A geração nesta beta usa um modelo local, sem envio de dados.";
    updateSummary();
    updateActions();
  });
});
