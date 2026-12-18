"use strict";

const CHAT_STORE = "bate-volta-conversations-v1";
const CHAT_EVENT_STORE = "bate-volta-chat-event-v1";
const CHAT_CHANNEL_NAME = "bate-volta-live-chat";

let conversations = readConversations();
let activeConversationId = "";
let lastThreadKey = "";
let threadAnimations = [];
let activeRole = new URLSearchParams(location.search).get("perfil") === "proponente"
  ? "proponente"
  : "publicador";
let chatChannel = null;
let notificationStack = null;
const handledEvents = new Set();
const reportedUnreadCounts = new Map();

try {
  if ("BroadcastChannel" in window) {
    chatChannel = new BroadcastChannel(CHAT_CHANNEL_NAME);
    chatChannel.addEventListener("message", (event) => {
      receiveChatEvent(event.data);
    });
  }
}
catch {
  chatChannel = null;
}

function readConversations() {
  try {
    const saved = JSON.parse(localStorage.getItem(CHAT_STORE) || "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved)
      ? saved
      : {};
  }
  catch {
    return {};
  }
}

function saveConversations() {
  try {
    localStorage.setItem(CHAT_STORE, JSON.stringify(conversations));
  }
  catch {
    showNotification(
      "Não foi possível salvar o bate-papo",
      "O armazenamento do navegador está indisponível.",
    );
  }
}

function currentPageRole() {
  const page = document.body.dataset.page;
  if (page === "mine") return "publicador";
  if (page === "market") return "proponente";
  if (page === "chat") return activeRole;
  try {
    return sessionStorage.getItem("bate-volta-profile") || "";
  }
  catch {
    return "";
  }
}

function getCaseList() {
  return window.BateVoltaData?.getChatRecords() || [];
}

function ensureConversation(record) {
  if (!record?.offer) return null;

  const existing = conversations[record.id];
  if (existing?.messages?.length) return existing;

  const supplier = record.offer.supplier || "Empresa que ofereceu o serviço";
  const service = record.offer.service
    ? " o serviço de " + record.offer.service
    : " uma proposta de serviço";
  const proposal = record.offer.proposal ||
    "A empresa apresentou uma proposta de serviço.";
  const sentAt = record.offer.sentAt || new Date().toISOString();

  conversations[record.id] = {
    caseId: record.id,
    messages: [
      {
        id: "system-" + record.id,
        senderRole: "system",
        senderName: "Bate e Volta",
        text: supplier + " apresentou" + service + " para ajudar " +
          "a resolver este desafio.",
        sentAt,
        readBy: ["publicador", "proponente"],
      },
      {
        id: "proposal-" + record.id,
        senderRole: "proponente",
        senderName: supplier,
        text: proposal,
        sentAt,
        // Uma conversa criada para um serviço já concluído não gera aviso antigo.
        readBy: record.status === "resolved" ? ["publicador", "proponente"] : ["proponente"],
      },
    ],
  };

  saveConversations();
  return conversations[record.id];
}

function getUnreadCount(conversation, role) {
  return (conversation?.messages || []).filter((message) =>
    message.senderRole !== "system" &&
    message.senderRole !== role &&
    !(message.readBy || []).includes(role),
  ).length;
}

function getPeer(record) {
  return activeRole === "publicador"
    ? {
      cnpj: record.offer.cnpj,
      name: record.offer.supplier || "Empresa proponente",
      logo: record.offer.logo || "",
    }
    : {
      cnpj: record.cnpj,
      name: record.company || "Empresa que publicou",
      logo: record.logo || "",
    };
}

function renderInbox(records) {
  const host = document.querySelector("[data-chat-list]");
  if (!host) return;

  // Atualizações da lista não devem tirar a pessoa da posição de leitura.
  const previousScrollTop = host.scrollTop;
  host.replaceChildren();

  if (!records.length) {
    const empty = document.createElement("p");
    empty.className = "chat-list-empty";
    empty.textContent = "Os bate-papos de propostas aparecerão aqui.";
    host.append(empty);
    return;
  }

  records.forEach((record) => {
    const conversation = ensureConversation(record);
    const peer = getPeer(record);
    const button = document.createElement("button");
    button.className = "chat-list-item";
    button.type = "button";
    button.dataset.chatCase = record.id;
    button.setAttribute(
      "aria-current",
      String(record.id === activeConversationId),
    );

    const avatar = document.createElement("span");
    avatar.className = "company-logo chat-list-avatar";
    if (peer.logo) {
      const image = document.createElement("img");
      image.src = peer.logo;
      image.alt = "Logo de " + peer.name;
      avatar.append(image);
    }
    else {
      avatar.textContent = peer.name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0] || "")
        .join("")
        .toUpperCase();
    }

    const copy = document.createElement("span");
    copy.className = "chat-list-copy";

    const name = document.createElement("strong");
    name.textContent = peer.name;

    const preview = document.createElement("small");
    const lastMessage = [...conversation.messages]
      .reverse()
      .find((message) => message.contract || message.senderRole !== "system");
    preview.textContent = lastMessage?.text || record.title;

    copy.append(name, preview);
    button.append(avatar, copy);

    const unread = getUnreadCount(conversation, activeRole);
    if (unread) {
      const badge = document.createElement("span");
      badge.className = "chat-unread-count";
      badge.textContent = String(unread);
      badge.setAttribute("aria-label", unread + " mensagens não lidas");
      button.append(badge);
    }

    // O atalho sobre o avatar abre o perfil sem selecionar outra conversa.
    const row = document.createElement("div");
    row.className = "chat-profile-row";
    const profileLink = document.createElement("a");
    profileLink.className = "chat-profile-avatar-link";
    profileLink.href = window.ProfileLinks.url(peer.name, peer.cnpj);
    profileLink.setAttribute("aria-label", "Ver perfil de " + peer.name);
    row.append(button, profileLink);
    host.append(row);
  });
  host.scrollTop = previousScrollTop;
}

function formatMessageTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "agora";
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function appendMessage(host, message, role = activeRole) {
  const article = document.createElement("article");
  article.className = "chat-message";

  if (message.senderRole === "system") {
    article.classList.add("is-system");
  }
  else if (message.senderRole === role) {
    article.classList.add("is-self");
  }

  const meta = document.createElement("div");
  meta.className = "chat-message-meta";

  const sender = document.createElement("strong");
  sender.textContent = message.senderName || "Empresa";

  const time = document.createElement("time");
  time.dateTime = message.sentAt || "";
  time.textContent = formatMessageTime(message.sentAt);
  meta.append(sender, time);

  /* A observação fica ligada ao trecho e à versão recebida. */
  if (message.annotation && window.BateVoltaData?.pageUrl) {
    article.classList.add("has-contract");
    const card = document.createElement("div");
    card.className = "chat-contract-card chat-review-card";
    const title = document.createElement("strong");
    title.textContent = `Revisão solicitada · Versão ${message.annotation.revision}`;
    const reason = document.createElement("p");
    reason.textContent = `Motivo: ${message.annotation.reason}`;
    const quote = document.createElement("blockquote");
    const highlight = document.createElement("mark");
    highlight.className = "contract-highlight";
    highlight.textContent = message.annotation.quote || "";
    quote.append(highlight);
    const comment = document.createElement("p");
    comment.textContent = message.annotation.comment;
    const link = document.createElement("a");
    link.className = "btn btn-secondary";
    link.href = window.BateVoltaData.pageUrl("contrato.html", {
      id: activeConversationId,
      perfil: role,
      revisao: message.annotation.revision,
      origem: document.body.dataset.page === "mine" ? "publicacoes" : "conversas",
    });
    link.textContent = "Ver versão do contrato";
    card.append(title, reason, quote, comment, link);
    article.append(meta, card);
    host.append(article);
    return;
  }

  if (message.contract && window.BateVoltaData?.pageUrl) {
    article.classList.add("has-contract");
    const card = document.createElement("div");
    card.className = "chat-contract-card";
    const title = document.createElement("strong");
    title.textContent = `Contrato de serviço · Versão ${message.contract.revision}`;
    const description = document.createElement("p");
    description.textContent = message.text;
    const link = document.createElement("a");
    link.className = "btn btn-secondary";
    link.href = window.BateVoltaData.pageUrl("contrato.html", {
      id: activeConversationId,
      perfil: role,
      revisao: message.contract.revision,
      origem: document.body.dataset.page === "mine" ? "publicacoes" : "conversas",
    });
    const contract = window.ContractStore?.get(activeConversationId);
    const current = (contract?.revision || 1) === message.contract.revision;
    link.textContent = !current
      ? "Ler versão arquivada"
      : contract?.signatures?.[role] || contract?.status === "closed"
        ? "Ler contrato"
        : "Ler e assinar contrato";
    card.append(title, description, link);
    if (current && contract?.status === "closed") {
      const finance = document.createElement("a");
      finance.className = "btn btn-secondary";
      finance.href = window.BateVoltaData.pageUrl("pagamentos.html", {
        id: activeConversationId,
        perfil: role,
      });
      finance.textContent = "Painel financeiro beta";
      card.append(finance);
    }
    article.append(meta, card);
    host.append(article);
    return;
  }

  const bubble = document.createElement("div");
  bubble.className = "chat-bubble";
  bubble.textContent = message.text || "";

  article.append(meta, bubble);
  host.append(article);
}

function markConversationRead(conversation, role = activeRole) {
  if (document.visibilityState !== "visible") return;
  if (document.body.dataset.page === "mine" &&
    document.querySelector("[data-mine-chat-panel]")?.hidden) return;

  let changed = false;
  conversation.messages.forEach((message) => {
    if (message.senderRole === "system" ||
      message.senderRole === role) return;

    message.readBy ||= [];
    if (!message.readBy.includes(role)) {
      message.readBy.push(role);
      changed = true;
    }
  });

  if (changed) saveConversations();
}

/* Anima apenas a troca de bate-papo, sem repetir ao receber mensagens. */
function animateThreadChange(host, key) {
  if (key === lastThreadKey) return;
  lastThreadKey = key;
  threadAnimations.forEach((animation) => animation.cancel());
  threadAnimations = [];
  if (!key || !host?.animate ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const options = { duration: 180, easing: "cubic-bezier(.2,.7,.3,1)" };
  threadAnimations.push(host.animate([
    { opacity: 0.82 },
    { opacity: 1 },
  ], options));
  const heading = host.closest(".chat-active")?.querySelector(".chat-thread-heading");
  if (heading) {
    threadAnimations.push(heading.animate([
      { opacity: 0.85, transform: "translateY(3px)" },
      { opacity: 1, transform: "translateY(0)" },
    ], options));
  }
}

function renderActiveConversation(records, scrollToLatest = false) {
  const emptyState = document.querySelector("[data-chat-empty]");
  const activeView = document.querySelector("[data-chat-active]");
  const record = records.find((item) => item.id === activeConversationId);

  if (!record?.offer) {
    animateThreadChange(null, "");
    activeConversationId = "";
    emptyState.querySelector("h2").textContent = records.length
      ? "Escolha um bate-papo"
      : "Nenhum bate-papo ainda";
    emptyState.querySelector("p").textContent = records.length
      ? "Selecione uma proposta na lista para abrir o bate-papo."
      : "Quando houver uma proposta de serviço, o bate-papo correspondente aparecerá aqui.";
    emptyState.hidden = false;
    activeView.hidden = true;
    return;
  }

  const conversation = ensureConversation(record);
  markConversationRead(conversation);

  emptyState.hidden = true;
  activeView.hidden = false;
  document.querySelector("[data-chat-title]").textContent = record.title;
  const subtitle = document.querySelector("[data-chat-subtitle]");
  subtitle.innerHTML = window.ProfileLinks.link(record.company, record.cnpj) + " · " +
    window.ProfileLinks.link(record.offer.supplier, record.offer.cnpj);
  document.querySelector("[data-chat-role-label]").textContent =
    activeRole === "publicador"
      ? "Respondendo como " + record.company
      : "Respondendo como " + record.offer.supplier;

  // O contrato pertence à proposta desta conversa e mantém o perfil selecionado.
  const contractLink = document.querySelector("[data-contract-link]");
  const contractStatus = document.querySelector("[data-contract-status]");
  if (contractLink && window.ContractStore) {
    contractLink.href = window.BateVoltaData.pageUrl("contrato.html", {
      id: record.id,
      perfil: activeRole,
      origem: document.body.dataset.page === "mine" ? "publicacoes" : "conversas",
    });
    const contract = window.ContractStore.get(record.id);
    const waitingForPublisher = !contract && activeRole === "proponente";
    contractLink.hidden = waitingForPublisher;
    if (waitingForPublisher) contractLink.removeAttribute("href");
    const contractLabel = contractLink.querySelector("[data-contract-label]");
    contractLabel.textContent = contract
      ? "Abrir contrato"
      : "Formar contrato e fechar negócio";
    contractStatus.textContent = contract
      ? window.ContractStore.statusLabel(contract)
      : waitingForPublisher
        ? "Aguardando a outra empresa preparar o contrato."
        : "Prepare o contrato e envie para a outra empresa revisar.";
  }

  const host = document.querySelector("[data-chat-messages]");
  // Só acompanha novas mensagens se a pessoa já estava perto do fim.
  const sameThread = lastThreadKey === activeRole + ":" + record.id;
  const previousScrollTop = host.scrollTop;
  const wasAtBottom = host.scrollHeight - host.clientHeight - previousScrollTop < 48;
  host.replaceChildren();
  conversation.messages.forEach((message) => appendMessage(host, message));
  host.scrollTop = scrollToLatest || !sameThread || wasAtBottom
    ? host.scrollHeight
    : previousScrollTop;
  animateThreadChange(host, activeRole + ":" + record.id);
  window.ChatSafetyUi?.update(record, activeRole);
}

function renderChatPage(options = {}) {
  const root = document.querySelector("[data-chat-page]");
  if (!root) return;

  const records = getCaseList()
    .filter((record) => record.offer)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  records.forEach(ensureConversation);
  renderActiveConversation(records, options.scrollToLatest === true);
  renderInbox(records);
}

function sendMessage(form, caseId, role) {
  const input = form.elements.message;
  const text = input.value.trim();
  const record = window.BateVoltaData.getCase(caseId);
  if (!text || !record?.offer) return;

  // A mensagem bloqueada nunca é adicionada ao histórico da conversa.
  const safety = window.ChatSafetyUi?.check(record, role, text);
  if (!safety?.allowed) {
    window.ChatSafetyUi?.update(record, role);
    window.ChatSafetyUi?.feedback(
      safety?.message || "Não foi possível verificar a mensagem.",
      Boolean(safety?.violation),
    );
    return;
  }
  window.ChatSafetyUi.feedback("");

  const senderName = role === "publicador"
    ? record.company
    : record.offer.supplier;
  const message = {
    id: "message-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
    senderRole: role,
    senderName,
    text,
    sentAt: new Date().toISOString(),
    readBy: [role],
  };
  const conversation = ensureConversation(record);
  conversation.messages.push(message);
  saveConversations();
  form.reset();
  renderChatPage({ scrollToLatest: true });

  sendChatEvent({
    id: message.id,
    type: "message",
    caseId: record.id,
    caseTitle: record.title,
    senderRole: role,
    recipientRole: role === "publicador" ? "proponente" : "publicador",
    senderName,
  });
}

function setActiveRole(role) {
  activeRole = role === "proponente" ? "proponente" : "publicador";
  const picker = document.querySelector("[data-chat-profile]");
  if (picker) picker.value = activeRole;
  try {
    sessionStorage.setItem("bate-volta-profile", activeRole);
  }
  catch {}
  const url = new URL(location.href);
  url.searchParams.set("perfil", activeRole);
  if (activeConversationId) {
    url.searchParams.set("id", activeConversationId);
  }
  history.replaceState({}, "", url);
  notifyUnreadOnLoad();
  renderChatPage();
}

/* O toque é solicitado automaticamente a cada nova notificação. */
function playNotificationSound() {
  window.ChatAudio?.play("message");
}

function ensureNotificationStack() {
  if (notificationStack?.isConnected) return notificationStack;

  notificationStack = document.createElement("div");
  notificationStack.className = "chat-notification-stack";
  notificationStack.setAttribute("aria-live", "polite");
  notificationStack.setAttribute("aria-relevant", "additions");
  document.body.append(notificationStack);
  return notificationStack;
}

function removeNotification(notification) {
  if (notification.classList.contains("is-leaving")) return;
  notification.classList.add("is-leaving");
  setTimeout(() => notification.remove(), 150);
}

function showNotification(title, message, caseId = "", role = "publicador") {
  const card = document.createElement("article");
  card.className = "chat-notification";
  card.setAttribute("role", "status");

  // O sino identifica visualmente avisos do bate-papo.
  const bell = document.createElement("span");
  bell.className = "chat-notification-bell";
  bell.setAttribute("aria-hidden", "true");
  bell.innerHTML = `
    <svg viewBox="0 0 24 24" focusable="false">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z"/>
      <path d="M10 20a2.2 2.2 0 0 0 4 0"/>
    </svg>
  `;
  card.append(bell);

  const copy = document.createElement("div");
  copy.className = "chat-notification-copy";

  const heading = document.createElement("strong");
  heading.textContent = title;
  const body = document.createElement("p");
  body.textContent = message;
  copy.append(heading, body);
  card.append(copy);

  const actions = document.createElement("div");
  actions.className = "chat-notification-actions";
  card.append(actions);

  if (caseId && window.BateVoltaData?.pageUrl) {
    const link = document.createElement("a");
    link.className = "chat-notification-link";
    if (role === "publicador") {
      link.href = window.BateVoltaData.pageUrl("minhas-publicacoes.html", {
        aba: "chat",
        conversa: caseId,
      });
    }
    else {
      link.href = window.BateVoltaData.pageUrl("conversas.html", {
        id: caseId,
        perfil: role,
      });
    }
    link.textContent = "Abrir bate-papo";
    actions.append(link);
  }

  const close = document.createElement("button");
  close.className = "chat-notification-close";
  close.type = "button";
  close.setAttribute("aria-label", "Fechar notificação");
  close.textContent = "×";
  close.addEventListener("click", () => removeNotification(card));
  card.append(close);

  const stack = ensureNotificationStack();
  stack.prepend(card);
  // O aviso permanece até a pessoa fechar ou abrir a conversa.
  playNotificationSound();
  return card;
}

function receiveChatEvent(event) {
  if (!event?.id || handledEvents.has(event.id)) return;
  if (event.recipientRole !== currentPageRole()) return;

  handledEvents.add(event.id);
  conversations = readConversations();
  const conversation = conversations[event.caseId];
  if (conversation) {
    reportedUnreadCounts.set(
      event.recipientRole + ":" + event.caseId,
      getUnreadCount(conversation, event.recipientRole),
    );
  }

  const isProposal = event.type === "proposal";
  const isContract = event.type === "contract";
  const isReview = event.type === "contract-contest";
  const title = isReview
    ? "Revisão do contrato solicitada"
    : isContract
    ? "Atualização do contrato"
    : isProposal ? "Nova proposta de serviço" : "Nova mensagem no bate-papo";
  const message = isContract || isReview
    ? event.message
    : isProposal
      ? event.senderName + " enviou uma proposta para ajudar a resolver " +
        "o desafio da sua empresa."
      : event.senderName + " enviou uma mensagem no bate-papo sobre “" +
        event.caseTitle + "”.";

  showNotification(title, message, event.caseId, event.recipientRole);
  renderChatPage();
}

/* O histórico também avisa a outra aba se o evento ao vivo não chegar. */
function notifyStoredMessages(event) {
  let previous;
  let latest;
  try {
    previous = JSON.parse(event.oldValue || "{}");
    latest = JSON.parse(event.newValue || "{}");
  }
  catch {
    return;
  }

  const role = currentPageRole();
  if (!role) return;
  Object.entries(latest).forEach(([caseId, conversation]) => {
    const previousIds = new Set((previous[caseId]?.messages || []).map((item) => item.id));
    const record = window.BateVoltaData?.getCase(caseId);
    if (!record) return;
    (conversation.messages || []).forEach((message) => {
      if (previousIds.has(message.id) || message.senderRole === "system" ||
        message.senderRole === role || message.contract || message.annotation ||
        message.id?.startsWith("proposal-")) return;
      receiveChatEvent({
        id: message.id,
        type: "message",
        caseId,
        caseTitle: record.title,
        recipientRole: role,
        senderName: message.senderName || "Outra empresa",
      });
    });
  });
}

function sendChatEvent(event) {
  if (chatChannel) {
    chatChannel.postMessage(event);
  }

  try {
    localStorage.setItem(CHAT_EVENT_STORE, JSON.stringify(event));
  }
  catch {
    // A conversa continua salva; apenas a notificação entre abas falhou.
  }
}

function detectNewProposals(event) {
  if (currentPageRole() !== "publicador") return;

  let previous = [];
  let latest = [];
  try {
    previous = JSON.parse(event.oldValue || "[]");
    latest = JSON.parse(event.newValue || "[]");
  }
  catch {
    return;
  }
  if (!Array.isArray(previous)) previous = [];
  if (!Array.isArray(latest)) return;

  const previousIds = new Set(ProposalStore.conversations(previous).map((record) => record.id));
  ProposalStore.conversations(latest).forEach((record) => {
    if (previousIds.has(record.id)) return;
    if (record.status === "resolved") return;
    if (!event.oldValue && record.offer.id === "legacy") return;

    const currentRecord = window.BateVoltaData.getCase(record.id) || record;
    ensureConversation(currentRecord);
    const eventId = "proposal-" + record.id + "-" +
      (record.offer.sentAt || record.offer.cnpj || "new");

    receiveChatEvent({
      id: eventId,
      type: "proposal",
      caseId: record.id,
      caseTitle: record.title,
      senderRole: "proponente",
      recipientRole: "publicador",
      senderName: record.offer.supplier || "Uma empresa",
    });
  });
}

function initChatPage() {
  const root = document.querySelector("[data-chat-page]");
  if (!root) return;

  const params = new URLSearchParams(location.search);
  const embedded = document.body.dataset.page === "mine";
  activeConversationId = params.get("id") || params.get("conversa") || "";
  const rolePicker = document.querySelector("[data-chat-profile]");
  if (rolePicker) {
    rolePicker.value = activeRole;
    rolePicker.addEventListener("change", () => {
      setActiveRole(rolePicker.value);
    });
  }

  document.querySelector("[data-chat-list]").addEventListener("click", (event) => {
    const button = event.target.closest("[data-chat-case]");
    if (!button) return;
    activeConversationId = button.dataset.chatCase;
    const url = new URL(location.href);
    url.searchParams.set("id", activeConversationId);
    url.searchParams.set("perfil", activeRole);
    history.replaceState({}, "", url);
    renderChatPage();
  });

  document.querySelector("[data-chat-form]").addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(event.currentTarget, activeConversationId, activeRole);
  });

  if (embedded) renderChatPage();
  else setActiveRole(activeRole);
}

document.addEventListener("batevolta:select-chat", (event) => {
  activeConversationId = event.detail?.caseId || "";
  renderChatPage();
});

document.addEventListener("batevolta:chat-view-opened", renderChatPage);

function notifyUnreadOnLoad() {
  const role = currentPageRole();
  if (!role) return;

  getCaseList()
    .filter((record) => record.offer)
    .forEach((record) => {
      const conversation = ensureConversation(record);
      const unread = getUnreadCount(conversation, role);
      const key = role + ":" + record.id;
      if (!unread) {
        reportedUnreadCounts.delete(key);
        return;
      }
      if ((reportedUnreadCounts.get(key) || 0) >= unread) return;
      reportedUnreadCounts.set(key, unread);

      const peerName = role === "publicador"
        ? record.offer.supplier
        : record.company;
      showNotification(
        unread === 1 ? "Você tem uma mensagem nova" : "Você tem mensagens novas",
        peerName + " enviou " + (unread === 1 ? "uma mensagem" : unread + " mensagens") +
          " sobre “" + record.title + "”.",
        record.id,
        role,
      );
    });
}

window.addEventListener("storage", (event) => {
  if (event.key === window.ChatSafety?.storageKey) {
    renderChatPage();
  }
  if (event.key === window.ContractStore?.key) {
    renderChatPage();
  }
  if (event.key === CHAT_STORE) {
    conversations = readConversations();
    notifyStoredMessages(event);
    renderChatPage();
  }

  if (event.key === CHAT_EVENT_STORE && event.newValue) {
    try {
      receiveChatEvent(JSON.parse(event.newValue));
    }
    catch {
      // Ignora avisos incompletos vindos de outra aba.
    }
  }

  if (event.key === window.BateVoltaData?.caseStoreKey) {
    detectNewProposals(event);
  }
});

document.addEventListener("DOMContentLoaded", () => {
  notifyUnreadOnLoad();
  initChatPage();
}, { once: true });

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  renderChatPage();
  notifyUnreadOnLoad();
});
