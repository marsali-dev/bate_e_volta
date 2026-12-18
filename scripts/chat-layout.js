"use strict";

/* Alterna a área de leitura sem alterar mensagens ou regras de segurança. */
document.addEventListener("DOMContentLoaded", () => {
  const workspace = document.querySelector("[data-chat-layout]");
  const controls = document.querySelector(".chat-layout-controls");
  if (!workspace || !controls) return;

  const buttons = [...controls.querySelectorAll("[data-chat-layout-option]")];
  const narrowScreen = window.matchMedia("(max-width: 760px)");

  function setLayout(layout) {
    if (layout === "focus" && workspace.querySelector("[data-chat-active]")?.hidden) {
      const firstConversation = workspace.querySelector("[data-chat-case]");
      if (!firstConversation) return;
      firstConversation.click();
    }

    const messages = workspace.querySelector("[data-chat-messages]");
    const wasAtEnd = messages &&
      messages.scrollHeight - messages.clientHeight - messages.scrollTop < 48;

    workspace.dataset.chatLayout = layout;
    buttons.forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.chatLayoutOption === layout));
    });

    // Mantém a última mensagem visível quando a área muda de tamanho.
    if (wasAtEnd) {
      requestAnimationFrame(() => { messages.scrollTop = messages.scrollHeight; });
    }
  }

  controls.addEventListener("click", event => {
    const button = event.target.closest("[data-chat-layout-option]");
    if (!button) return;
    setLayout(button.dataset.chatLayoutOption);
  });

  workspace.addEventListener("click", event => {
    if (!narrowScreen.matches || !event.target.closest("[data-chat-case]")) return;
    setLayout("focus");
    controls.querySelector('[data-chat-layout-option="focus"]')?.focus({ preventScroll: true });
    controls.scrollIntoView({ block: "start", behavior: "instant" });
  });
});
