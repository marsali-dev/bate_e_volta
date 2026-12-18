"use strict";

/* Interface das regras de segurança, compartilhada pelos dois bate-papos. */
(function initializeChatSafetyUi(root) {
  const prompted = new Set();
  let dialog;
  let current;
  let refreshTimer;

  function createDialog() {
    if (dialog) return dialog;
    dialog = document.createElement("dialog");
    dialog.className = "chat-safety-dialog";
    dialog.setAttribute("aria-labelledby", "chat-safety-title");
    dialog.setAttribute("aria-describedby", "chat-safety-description");
    dialog.innerHTML = `
      <div class="chat-safety-dialog-content">
        <div class="chat-safety-dialog-heading">
          <span class="safety-warning-icon">${root.ChatSafetyFeedback.warningIcon()}</span>
          <div>
            <span class="eyebrow">SEGURANÇA DO BATE-PAPO</span>
            <h2 id="chat-safety-title">Proteja seus contatos</h2>
          </div>
        </div>
        <div id="chat-safety-description">
          <p>Converse pelo <strong class="chat-safety-brand">Bate <span>e</span> Volta</strong>
            até a confirmação do pagamento integral do contrato.</p>
          <p>Até lá, não compartilhe telefone, WhatsApp, e-mail, redes sociais ou endereço pessoal.
            As tentativas serão bloqueadas.</p>
        </div>
        <label class="chat-safety-acknowledgment">
          <input type="checkbox" data-safety-ack>
          <span>Entendi a regra de compartilhamento de contatos.</span>
        </label>
        <div class="chat-safety-dialog-actions">
          <button class="btn btn-primary" type="button" data-safety-agree disabled>Entrar no bate-papo</button>
        </div>
        <p data-safety-error role="alert"></p>
      </div>`;
    document.body.append(dialog);
    const acknowledgment = dialog.querySelector("[data-safety-ack]");
    const agree = dialog.querySelector("[data-safety-agree]");
    acknowledgment.addEventListener("change", () => {
      agree.disabled = !acknowledgment.checked;
    });
    // O aceite é obrigatório para continuar neste bate-papo.
    dialog.addEventListener("cancel", (event) => event.preventDefault());
    agree.addEventListener("click", () => {
      if (!current || !acknowledgment.checked) return;
      try {
        const state = ChatSafety.read();
        state.agreements[current.id] ||= {};
        state.agreements[current.id][current.role] = new Date().toISOString();
        ChatSafety.write(state);
        dialog.close();
        update(current.record, current.role);
      }
      catch {
        dialog.querySelector("[data-safety-error]").textContent =
          "Não foi possível salvar o aceite neste navegador.";
      }
    });
    return dialog;
  }

  function open() {
    const modal = createDialog();
    modal.querySelector("[data-safety-error]").textContent = "";
    if (!modal.open) {
      modal.querySelector("[data-safety-ack]").checked = false;
      modal.querySelector("[data-safety-agree]").disabled = true;
      modal.showModal();
    }
  }

  function formatBan(ban) {
    if (ban.permanent) return "Seu acesso ao bate-papo foi suspenso permanentemente.";
    return "Seu acesso ao bate-papo está suspenso até " +
      new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" })
        .format(new Date(ban.until)) + ".";
  }

  function inspect(record, role) {
    const state = ChatSafety.read();
    const agreements = state.agreements[record.id] || {};
    const ban = state.bans[ChatSafety.companyKey(record, role)];
    return {
      own: Boolean(agreements[role]),
      both: Boolean(agreements.publicador && agreements.proponente),
      ban: ChatSafety.activeBan(ban) ? ban : null,
    };
  }

  function toolsFor(form) {
    let banner = form.previousElementSibling;
    if (banner?.classList.contains("chat-safety-tools")) return banner;
    banner = document.createElement("div");
    banner.className = "chat-safety-tools";
    banner.innerHTML = `
      <p data-safety-status role="status"></p>
      <a class="chat-safety-profile" data-safety-profile>Trocar perfil (beta)</a>`;
    form.before(banner);
    const feedback = document.createElement("p");
    feedback.className = "chat-safety-feedback";
    feedback.dataset.safetyFeedback = "";
    feedback.setAttribute("role", "alert");
    form.prepend(feedback);
    form.elements.message.addEventListener("input", () => {
      if (feedback.textContent) root.ChatSafetyFeedback.render(feedback, "", false);
    });
    return banner;
  }

  function update(record, role) {
    const form = document.querySelector("[data-chat-form]");
    if (!form || !record) return;
    const banner = toolsFor(form);
    const changed = current?.id !== record.id || current?.role !== role;
    current = { id: record.id, role, record };
    if (changed) form.querySelector("[data-safety-feedback]").textContent = "";
    window.clearTimeout(refreshTimer);
    const status = banner.querySelector("[data-safety-status]");
    const profile = banner.querySelector("[data-safety-profile]");
    const otherRole = role === "publicador" ? "proponente" : "publicador";
    profile.href = root.BateVoltaData.pageUrl("conversas.html", { id: record.id, perfil: otherRole });

    let state;
    try {
      state = inspect(record, role);
    }
    catch {
      status.textContent = "Não foi possível verificar as regras de segurança neste navegador.";
      form.elements.message.disabled = true;
      form.querySelector('[type="submit"]').disabled = true;
      banner.hidden = false;
      status.hidden = false;
      profile.hidden = true;
      return;
    }
    const available = state.both && !state.ban;
    form.elements.message.disabled = !available;
    form.querySelector('[type="submit"]').disabled = !available;
    profile.hidden = !state.own || state.both || Boolean(state.ban);
    status.hidden = available || (!state.own && !state.ban);
    status.textContent = state.ban
      ? formatBan(state.ban)
      : !state.own
        ? ""
        : "Aguardando o aceite da outra empresa.";
    banner.hidden = status.hidden && profile.hidden;
    if (state.ban?.until && !state.ban.permanent) {
      refreshTimer = window.setTimeout(() => update(record, role),
        Math.min(60000, Math.max(1000, state.ban.until - Date.now())));
    }
    const key = record.id + ":" + role;
    if (!state.own && !state.ban && !prompted.has(key)) {
      prompted.add(key);
      open();
    }
  }

  /* Verifica novamente no envio, inclusive após alterações em outra aba. */
  function check(record, role, text) {
    try {
      const state = ChatSafety.read();
      const key = ChatSafety.companyKey(record, role);
      const ban = state.bans[key];
      if (ChatSafety.activeBan(ban)) return { allowed: false, message: formatBan(ban) };
      const agreements = state.agreements[record.id] || {};
      if (!agreements.publicador || !agreements.proponente) {
        return { allowed: false, message: "As duas empresas precisam aceitar as regras de segurança." };
      }
      const contract = root.ContractStore?.get(record.id);
      const payment = ChatSafety.contractPayment(record.id, contract);
      if (ChatSafety.canShareContacts(contract, payment)) return { allowed: true };
      if (!ChatSafety.containsContact(text)) return { allowed: true };

      const entry = ChatSafety.registerViolation(ban);
      state.bans[key] = entry;
      ChatSafety.write(state);
      const warning = "Contatos só podem ser compartilhados após o pagamento integral do contrato.";
      const message = entry.count === 1
        ? warning
        : entry.count === 2
          ? warning + " Uma nova tentativa suspenderá seu acesso por 3 horas."
          : warning + " " + formatBan(entry);
      return { allowed: false, message, violation: true };
    }
    catch {
      return { allowed: false, message: "Não foi possível verificar a segurança. Tente novamente." };
    }
  }

  function feedback(message, violation = false) {
    const element = document.querySelector("[data-safety-feedback]");
    if (element) window.ChatSafetyFeedback.render(element, message, violation);
  }

  root.ChatSafetyUi = { update, check, feedback };
})(globalThis);
