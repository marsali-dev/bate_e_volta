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
  const review = window.ContractReview.create(form, sendReview);
  const canvas = form.querySelector(".signature-canvas");
  const pad = window.ContractSignatures.createPad(
    canvas,
    form.querySelector("[data-clear-signature]"),
  );
  const clientName = record.company;
  const supplierName = record.offer.supplier;

  form.querySelector("[data-client-name]").value = clientName;
  form.querySelector("[data-supplier-name]").value = supplierName;
  signerName.value = saved?.signatures?.[role]?.name || "";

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
        clientRepresentative: field("clientRepresentative").value.trim(),
        supplierRepresentative: field("supplierRepresentative").value.trim(),
        approvalCriteria: field("approvalCriteria").value.trim(),
        cancellationTerms: field("cancellationTerms").value.trim(),
        paymentPlan: planEditor.read(),
      },
    };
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
    for (const name of [
      "clientRepresentative", "supplierRepresentative", "approvalCriteria", "cancellationTerms",
    ]) {
      field(name).value = data.terms?.[name] || "";
    }
    planEditor.fill(data.terms?.paymentPlan);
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
    const fee = store.calculateFee(value, feeRate());
    form.querySelector("[data-summary-value]").textContent = templates.formatMoney(value);
    form.querySelector("[data-summary-fee]").textContent = templates.formatMoney(fee);
    const legacy = usesLegacyFee();
    form.querySelector("[data-summary-total]").textContent =
      templates.formatMoney(legacy ? value + fee : value - fee);
    form.querySelector("[data-net-label]").textContent =
      legacy ? "Total pela regra anterior" : "Valor recebido pelo serviço";
    form.querySelector("[data-fee-payer]").textContent = legacy
      ? "Esta versão usa a regra anterior de comissão."
      : `A comissão é descontada do pagamento a ${supplierName}.`;
    form.querySelector("[data-fee-explanation]").textContent = legacy
      ? "A regra anterior acrescenta a comissão ao valor de quem aceita."
      : "A empresa que contrata paga o serviço. A empresa que presta o serviço recebe o valor após o desconto da comissão.";
    const percent = (feeRate() / 100).toLocaleString("pt-BR");
    form.querySelector("[data-fee-label]").textContent = `Comissão da plataforma (${percent}%)`;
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
      "clientName", "supplierName", "clientRepresentative", "supplierRepresentative",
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
    planEditor.setReadOnly(readOnly);
    const financeLink = form.querySelector("[data-finance-link]");
    financeLink.hidden = saved?.status !== "closed" || historical;
    if (!financeLink.hidden) {
      financeLink.href = window.BateVoltaData.pageUrl("pagamentos.html", {
        id: caseId, perfil: role,
      });
    }
    form.querySelector(".contract-draft-actions").hidden = readOnly;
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
    form.querySelector("[data-contract-consent]").hidden = !canSign;
    form.querySelector("[data-signature-controls]").hidden = !canSign;
    form.querySelector(".contract-signature-link").hidden = !canSign;
    const canDelete = Boolean(saved && !historical && saved.authorRole === role);
    deleteButton.hidden = !canDelete;
    form.querySelector("[data-delete-note]").hidden = !canDelete;
    form.querySelector("[data-consent-label]").textContent = canAccept
      ? "Confirmo a leitura e a assinatura desta versão."
      : "Confirmo a leitura desta versão.";
    form.querySelector("[data-local-draft]").hidden = readOnly;
    aiButton.hidden = readOnly;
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
    if (!isRecipient() && !historical) {
      const planError = window.PaymentPlans.validate(
        planEditor.read(), readData().valueCents, field("deadline").value,
      );
      if (planError) {
        showError(planError);
        return false;
      }
    }
    for (const name of ["clientCnpj", "supplierCnpj"]) {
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
    const signature = { name, signedAt: new Date().toISOString() };
    if (field("signatureMode").value === "pdf") {
      signature.pdf = await window.ContractSignatures.readSignedPdf(field("signedPdf").files[0]);
    }
    else {
      signature.strokes = pad.getStrokes();
      if (!signature.strokes.length) throw new Error("Desenhe sua assinatura no espaço indicado.");
    }
    return signature;
  }

  function renderSignatures() {
    const list = form.querySelector("[data-signature-list]");
    list.replaceChildren();
    Object.entries(saved?.signatures || {}).forEach(([signerRole, signature]) => {
      const row = document.createElement("p");
      const party = signerRole === "publicador" ? "Contratante" : "Prestadora";
      row.textContent = `${party} · ${signature.name} · assinatura registrada`;
      list.append(row);
      if (signature.pdf?.dataUrl?.startsWith("data:application/pdf;base64,")) {
        const link = document.createElement("a");
        link.href = signature.pdf.dataUrl;
        link.download = signature.pdf.name || "contrato-assinado.pdf";
        link.textContent = "Baixar PDF anexado";
        list.append(link);
      }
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
  fillForm(saved?.data || {
    model: "consultoria",
    scope: record.offer.proposal || "",
  });
  if (!saved) generateLocal();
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
      const draw = field("signatureMode").value === "draw";
      form.querySelector("[data-draw-signature]").hidden = !draw;
      form.querySelector("[data-upload-signature]").hidden = draw;
      return;
    }
    if (event.target === field("text")) manuallyEdited = true;
    else if (!manuallyEdited) generateLocal();
    else note.textContent = "Os termos podem ter mudado. Confira o texto ou gere uma nova minuta.";
    updateSummary();
    updateActions();
  });

  canvas.addEventListener("signaturechange", () => {
    consent.checked = false;
    consent.setCustomValidity("");
    form.querySelector("[data-signature-error]").hidden = true;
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
    window.ContractPdf.download(
      `${field("text").value}\n\n${summary}`,
      matching ? saved.signatures : {},
      matching ? saved.revision : null,
    );
  });

  form.querySelector("[data-local-draft]").addEventListener("click", () => {
    if (manuallyEdited && !window.confirm("Trocar o texto atual pelo modelo padrão?")) return;
    generateLocal();
    updateSummary();
    updateActions();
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
    }
    catch (error) {
      if (controller.signal.aborted) {
        note.textContent = "Geração cancelada.";
      }
      else if (JSON.stringify(readData()) === snapshot) {
        generateLocal();
        note.textContent = "Não foi possível usar a IA. O contrato foi criado com o modelo padrão.";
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
