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
    dialog.innerHTML = `
      <div class="chat-safety-dialog-content">
        <span class="eyebrow">SEGURANÇA DO BATE-PAPO</span>
        <h2 id="chat-safety-title">Antes de conversar</h2>
        <p>Para proteger as pessoas envolvidas, mantenha a conversa no Bate e Volta.</p>
        <p>Até as duas empresas assinarem o contrato, não compartilhe telefone, WhatsApp,
          e-mail, redes sociais, links de contato ou endereço pessoal.</p>
        <p>As tentativas serão bloqueadas.</p>
        <div class="chat-safety-dialog-actions">
          <button class="btn btn-primary" type="button" data-safety-agree>Concordar e continuar</button>
        </div>
        <p data-safety-error role="alert"></p>
      </div>`;
    document.body.append(dialog);
    // O aceite é obrigatório para continuar neste bate-papo.
    dialog.addEventListener("cancel", (event) => event.preventDefault());
    dialog.querySelector("[data-safety-agree]").addEventListener("click", () => {
      if (!current) return;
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
    if (!modal.open) modal.showModal();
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

  function bannerFor(form) {
    let banner = form.previousElementSibling;
    if (banner?.classList.contains("chat-safety-banner")) return banner;
    banner = document.createElement("div");
    banner.className = "chat-safety-banner";
    banner.innerHTML = `
      <p data-safety-status role="status"></p>
      <button class="btn btn-secondary" type="button" data-safety-open>Ver regras de segurança</button>
      <button class="btn btn-secondary" type="button" data-safety-sound>Testar som</button>
      <span data-safety-sound-status role="status"></span>
      <a class="chat-safety-profile" data-safety-profile>Trocar perfil (beta)</a>`;
    form.before(banner);
    banner.querySelector("[data-safety-open]").addEventListener("click", open);
    banner.querySelector("[data-safety-sound]").addEventListener("click", async () => {
      const played = await root.ChatAudio?.play("error");
      banner.querySelector("[data-safety-sound-status]").textContent = played
        ? "Som de teste reproduzido."
        : "Não foi possível reproduzir o som. Confira o áudio do navegador.";
    });
    const feedback = document.createElement("p");
    feedback.className = "chat-safety-feedback";
    feedback.dataset.safetyFeedback = "";
    feedback.setAttribute("role", "alert");
    form.prepend(feedback);
    return banner;
  }

  function update(record, role) {
    const form = document.querySelector("[data-chat-form]");
    if (!form || !record) return;
    const banner = bannerFor(form);
    const changed = current?.id !== record.id || current?.role !== role;
    current = { id: record.id, role, record };
    if (changed) form.querySelector("[data-safety-feedback]").textContent = "";
    window.clearTimeout(refreshTimer);
    const status = banner.querySelector("[data-safety-status]");
    const rules = banner.querySelector("[data-safety-open]");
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
      rules.hidden = false;
      profile.hidden = true;
      return;
    }
    const available = state.both && !state.ban;
    form.elements.message.disabled = !available;
    form.querySelector('[type="submit"]').disabled = !available;
    rules.hidden = state.own;
    profile.hidden = !state.own || state.both || Boolean(state.ban);
    status.textContent = state.ban
      ? formatBan(state.ban)
      : !state.own
        ? "Leia e aceite as regras de segurança para conversar."
        : !state.both
          ? "Regras aceitas. Aguardando o aceite da outra empresa."
          : ChatSafety.isSigned(root.ContractStore?.get(record.id))
            ? "Contrato assinado. As duas empresas podem compartilhar contatos."
            : "Segurança ativa. Contatos só podem ser compartilhados após a assinatura do contrato.";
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
      if (ChatSafety.isSigned(root.ContractStore?.get(record.id))) return { allowed: true };
      if (!ChatSafety.containsContact(text)) return { allowed: true };

      const entry = ChatSafety.registerViolation(ban);
      state.bans[key] = entry;
      ChatSafety.write(state);
      const message = entry.count === 1
        ? "Informações pessoais não podem ser compartilhadas antes de assinar o contrato."
        : entry.count === 2
          ? "Informações pessoais não podem ser compartilhadas antes de assinar o contrato. Uma nova tentativa suspenderá seu acesso por 3 horas."
          : "Informações pessoais não podem ser compartilhadas antes de assinar o contrato. " + formatBan(entry);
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
